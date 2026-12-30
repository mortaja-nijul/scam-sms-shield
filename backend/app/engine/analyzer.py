"""Combine the three layers into one verdict with explanations."""

from __future__ import annotations

import re
import time
from dataclasses import dataclass

from ..core.config import Settings
from .catalog import (
    ADVICE,
    CATEGORIES,
    COMMON_ADVICE,
    DISCLAIMER,
    HELPLINES,
    PRIVACY_NOTE,
    SUSPICIOUS_ADVICE,
    VERDICTS,
)
from .classifier import LEGIT, Prediction, get_classifier
from .language import LANGUAGE_LABELS, detect_language
from .llm import LlmOpinion, ask_llm, llm_status
from .rules import LINK_TEXT, RuleResult, run_rules, safe_signal_weight

ENGINE_VERSION = "2.0.0"

SAFE_BELOW = 35
SCAM_FROM = 65
UNCLEAR = "unclear"

ML_WEIGHT = 0.9  # how far the ML layer alone can push the score
SUSPICIOUS_SHARE = 0.4  # how much of P(suspicious) counts toward the risk
SUSPICIOUS_FLOOR = 0.40  # a message the model is sure is suspicious starts here
SUSPICIOUS_SURE = 0.6
SUSPICIOUS_CAP = 0.62  # and stays below Scam unless the rules find a strong ask
STRONG_RULE = 0.55  # asks this strong are not softened by safety signals
HOOK_ONLY_FACTOR = 0.4  # weight kept by hook rules when nothing is asked
LINK_FLOOR_KINDS = {"apk", "lookalike", "ip"}
WEAK_LINK_KINDS = {"unknown", "insecure"}

SAFE_TEXT = {
    "never_share_warning": (
        'Contains a "never share this code" warning',
        '"কোড কাউকে দেবেন না" সতর্কবার্তা আছে',
        "Genuine OTP messages from bKash, Nagad and banks warn you not to share the code. Scam messages ask you to share it.",
        "বিকাশ, নগদ ও ব্যাংকের আসল ওটিপি মেসেজে কোড শেয়ার না করার সতর্কতা থাকে। প্রতারকরা উল্টো কোড চায়।",
    ),
    "transaction_receipt": (
        "Has a transaction ID like a real receipt",
        "আসল রসিদের মতো ট্রানজেকশন আইডি আছে",
        "Real transaction alerts include a TrxID you can look up in your app's statement.",
        "আসল লেনদেনের মেসেজে TrxID থাকে, যা অ্যাপের স্টেটমেন্টে মিলিয়ে দেখা যায়।",
    ),
    "balance_line": (
        "Shows your balance like a normal alert",
        "সাধারণ এলার্টের মতো ব্যালেন্স দেখানো আছে",
        "Automatic alerts show your new balance. Still compare it with the balance in your app.",
        "স্বয়ংক্রিয় এলার্টে নতুন ব্যালেন্স থাকে। তবুও অ্যাপের ব্যালেন্সের সাথে মিলিয়ে নিন।",
    ),
    "official_link": (
        "Links only to an official website",
        "শুধু অফিসিয়াল ওয়েবসাইটের লিংক আছে",
        "The link points to a known official domain.",
        "লিংকটি একটি পরিচিত অফিসিয়াল ডোমেইনের।",
    ),
}


@dataclass
class Score:
    risk: float
    rule_score: float
    safety: float
    category: str
    ml_signal: float
    strongest_ask: float
    risky_links: bool


def _noisy_or(weights: list[float]) -> float:
    product = 1.0
    for w in weights:
        product *= 1.0 - max(0.0, min(0.99, w))
    return 1.0 - product


def score(prediction: Prediction, rules: RuleResult) -> Score:
    """Blend the ML probabilities with the rule hits into a 0-1 risk."""
    # A message the model calls suspicious counts for part of the way.
    ml_signal = prediction.scam_probability + SUSPICIOUS_SHARE * prediction.suspicious_probability

    link_weights: dict[str, float] = {}
    for finding in rules.link_findings:
        link_weights[finding.kind] = LINK_TEXT[finding.kind][4]
    # A plain link to an unknown site, or one without https, is a weak sign on
    # its own (courier and shop messages carry tracking links). The other link
    # findings are a tap the scam wants from you, so they count as an ask.
    ask_links = [w for kind, w in link_weights.items() if kind not in WEAK_LINK_KINDS]
    weak_links = [w for kind, w in link_weights.items() if kind in WEAK_LINK_KINDS]
    ask_weights = [h.weight for h in rules.hits if h.rule.kind == "ask"] + ask_links
    hook_weights = [h.weight for h in rules.hits if h.rule.kind != "ask"] + weak_links
    has_ask = bool(ask_weights)

    # A story with nothing asked of you ("Congratulations on your result",
    # "the office is closed for a government holiday") is not a scam, so
    # hooks alone count for little.
    if not has_ask:
        hook_weights = [w * HOOK_ONLY_FACTOR for w in hook_weights]
    rule_score = _noisy_or(ask_weights + hook_weights)

    safety = sum(safe_signal_weight(name) for name in rules.safe_signals)
    if rules.official_links and not rules.link_findings:
        safety += 0.3
    safety = min(safety, 0.6)

    # Almost every scam asks for something. When nothing is asked, the ML
    # layer alone needs to be quite sure before it can raise the score, which
    # keeps ordinary chat from being flagged on vague wording.
    ml_term = ml_signal * ML_WEIGHT if has_ask else (ml_signal**2) * ML_WEIGHT
    risk = 1.0 - (1.0 - ml_term) * (1.0 - rule_score)
    if max(ask_weights, default=0.0) < STRONG_RULE:
        risk *= 1.0 - safety

    if any(hit.rule.id == "otp_request" for hit in rules.hits):
        risk = max(risk, 0.8)
    if LINK_FLOOR_KINDS & set(link_weights):
        risk = max(risk, 0.68)
    if has_ask and len(rules.hits) + len(link_weights) >= 3:
        risk = max(risk, 0.7)

    # The model's "suspicious" label means "take care", not "fraud": it lifts
    # a quiet message into the Suspicious band, and without a strong ask from
    # the rules it does not push the verdict all the way to Scam.
    if prediction.top_label == "suspicious":
        if safety < 0.3 and prediction.suspicious_probability >= SUSPICIOUS_SURE:
            risk = max(risk, SUSPICIOUS_FLOOR)
        if max(ask_weights, default=0.0) < STRONG_RULE and not ask_links:
            risk = min(risk, SUSPICIOUS_CAP)

    # Scam type: the type model, scaled by how sure the model is that this is
    # a scam, plus the weight of the rules that point at a type.
    votes = {t: p * prediction.scam_probability for t, p in prediction.scam_types.items()}
    for hit in rules.hits:
        if hit.rule.category:
            votes[hit.rule.category] = votes.get(hit.rule.category, 0.0) + hit.weight
    if link_weights:
        votes["malicious_link"] = votes.get("malicious_link", 0.0) + 0.6 * max(link_weights.values())
    best = max(votes, key=votes.get)
    # Nothing points at a type: say so instead of guessing.
    category = best if votes[best] >= 0.25 else UNCLEAR
    if risk * 100 < SAFE_BELOW:
        category = prediction.top_safe_label

    return Score(
        risk=risk,
        rule_score=rule_score,
        safety=safety,
        category=category,
        ml_signal=ml_signal,
        strongest_ask=max(ask_weights, default=0.0),
        risky_links=bool(ask_links),
    )


def verdict_for(risk_pct: int) -> str:
    if risk_pct >= SCAM_FROM:
        return "SCAM"
    if risk_pct >= SAFE_BELOW:
        return "SUSPICIOUS"
    return "SAFE"


def _severity(weight: float) -> str:
    if weight >= 0.65:
        return "high"
    if weight >= 0.4:
        return "medium"
    return "low"


BRAND_HELPLINE = (
    (re.compile(r"bkash|b-kash|bikash|বিকাশ", re.I), "bkash"),
    (re.compile(r"nagad|নগদ", re.I), "nagad"),
    (re.compile(r"rocket|dbbl|dutch[-\s]?bangla|রকেট", re.I), "rocket"),
)


def _helplines(text: str, verdict: str) -> list[dict]:
    keys = [key for pattern, key in BRAND_HELPLINE if pattern.search(text)]
    if not keys:
        keys = ["bkash", "nagad", "rocket"]
    keys.append("bangladesh_bank")
    if verdict == "SCAM":
        keys.append("emergency")
    return [HELPLINES[k] | {"id": k} for k in keys]


def _reasons(rules: RuleResult, prediction: Prediction, final: Score, verdict: str) -> list[dict]:
    reasons: list[dict] = []
    for hit in sorted(rules.hits, key=lambda h: -h.weight):
        r = hit.rule
        reasons.append(
            {
                "id": r.id,
                "source": "rules",
                "severity": _severity(hit.weight),
                "weight": round(hit.weight, 2),
                "title": {"en": r.title_en, "bn": r.title_bn},
                "explanation": {"en": r.why_en, "bn": r.why_bn},
                "evidence": [m.text for m in hit.matches],
            }
        )

    seen_kinds: set[str] = set()
    for finding in rules.link_findings:
        if finding.kind in seen_kinds:
            continue
        seen_kinds.add(finding.kind)
        title_en, title_bn, why_en, why_bn, weight = LINK_TEXT[finding.kind]
        reasons.append(
            {
                "id": f"link_{finding.kind}",
                "source": "rules",
                "severity": _severity(weight),
                "weight": weight,
                "title": {"en": title_en, "bn": title_bn},
                "explanation": {"en": why_en, "bn": why_bn},
                "evidence": [f.match.text for f in rules.link_findings if f.kind == finding.kind],
            }
        )

    p_scam = prediction.scam_probability
    if verdict != "SAFE" and (prediction.says_scam or p_scam >= 0.5):
        name = CATEGORIES[prediction.top_scam_type]
        pct = round(p_scam * 100)
        reasons.append(
            {
                "id": "ml_pattern",
                "source": "ml",
                "severity": _severity(p_scam * 0.8),
                "weight": round(p_scam, 2),
                "title": {"en": "Wording matches known scam messages", "bn": "শব্দচয়ন পরিচিত প্রতারণার মেসেজের সাথে মেলে"},
                "explanation": {
                    "en": f'The trained model gives this message a {pct}% chance of being a scam. Its wording is closest to "{name["en"]}" scams.',
                    "bn": f'প্রশিক্ষিত মডেল অনুযায়ী এটি প্রতারণা হওয়ার সম্ভাবনা {pct}%। এর ভাষা "{name["bn"]}" প্রতারণার সাথে সবচেয়ে বেশি মেলে।',
                },
                "evidence": [],
            }
        )
    elif verdict != "SAFE" and prediction.top_label == "suspicious":
        pct = round(prediction.suspicious_probability * 100)
        reasons.append(
            {
                "id": "ml_suspicious",
                "source": "ml",
                "severity": "low",
                "weight": round(prediction.suspicious_probability, 2),
                "title": {"en": "Reads like messages that need care", "bn": "সাবধান থাকার মতো মেসেজের সাথে মেলে"},
                "explanation": {
                    "en": f"The trained model puts this message with unsolicited offers and call-back requests ({pct}%). These are not always fraud, but they often lead to it.",
                    "bn": f"প্রশিক্ষিত মডেল এটিকে অযাচিত অফার ও কল-ব্যাক অনুরোধের দলে রেখেছে ({pct}%)। এগুলো সবসময় প্রতারণা নয়, তবে প্রায়ই প্রতারণার দিকে নিয়ে যায়।",
                },
                "evidence": [],
            }
        )

    if verdict == "SAFE" or not reasons:
        signals = list(rules.safe_signals)
        if rules.official_links and not rules.link_findings:
            signals.append("official_link")
        for name in signals:
            title_en, title_bn, why_en, why_bn = SAFE_TEXT[name]
            reasons.append(
                {
                    "id": f"safe_{name}",
                    "source": "rules",
                    "severity": "safe",
                    "weight": 0.0,
                    "title": {"en": title_en, "bn": title_bn},
                    "explanation": {"en": why_en, "bn": why_bn},
                    "evidence": [],
                }
            )
        if verdict == "SAFE" and not signals:
            reasons.append(
                {
                    "id": "safe_no_flags",
                    "source": "rules",
                    "severity": "safe",
                    "weight": 0.0,
                    "title": {"en": "No scam signs found", "bn": "প্রতারণার কোনো লক্ষণ পাওয়া যায়নি"},
                    "explanation": {
                        "en": "It does not ask for a PIN, OTP, fee or money back, and has no risky link.",
                        "bn": "এতে পিন, ওটিপি, ফি বা টাকা ফেরত চাওয়া হয়নি এবং কোনো ঝুঁকিপূর্ণ লিংক নেই।",
                    },
                    "evidence": [],
                }
            )
    return reasons


def _highlights(rules: RuleResult) -> list[dict]:
    spans: list[dict] = []
    for hit in rules.hits:
        for m in hit.matches:
            spans.append(
                {
                    "start": m.start,
                    "end": m.end,
                    "text": m.text,
                    "reason_id": hit.rule.id,
                    "severity": _severity(hit.weight),
                }
            )
    for finding in rules.link_findings:
        m = finding.match
        spans.append(
            {
                "start": m.start,
                "end": m.end,
                "text": m.text,
                "reason_id": f"link_{finding.kind}",
                "severity": _severity(LINK_TEXT[finding.kind][4]),
            }
        )
    # Personal numbers in scams are highlighted too, as low severity context.
    if rules.hits or rules.link_findings:
        for m in rules.personal_numbers:
            spans.append(
                {"start": m.start, "end": m.end, "text": m.text, "reason_id": "personal_number", "severity": "low"}
            )

    rank = {"high": 3, "medium": 2, "low": 1}
    spans.sort(key=lambda s: (s["start"], -rank[s["severity"]]))
    merged: list[dict] = []
    for span in spans:
        if merged and span["start"] < merged[-1]["end"]:
            last = merged[-1]
            if rank[span["severity"]] > rank[last["severity"]]:
                last["severity"], last["reason_id"] = span["severity"], span["reason_id"]
            if span["end"] > last["end"]:
                last["end"] = span["end"]
            continue
        merged.append(dict(span))
    return merged


CONFIDENCE_NOTES = {
    "high": {
        "en": "The model and the rules agree, and the score is well inside its band.",
        "bn": "মডেল ও নিয়ম দুটোই একমত, এবং স্কোর তার সীমার ভেতরে ভালোভাবে আছে।",
    },
    "medium": {
        "en": "Most signs point the same way, but not all of them.",
        "bn": "বেশিরভাগ লক্ষণ একই দিকে, তবে সবগুলো নয়।",
    },
    "low": {
        "en": "The evidence is not enough to be sure. The model and the rules disagree, or the score is close to the "
        "line. Check with the official helpline before you act.",
        "bn": "নিশ্চিত হওয়ার মতো যথেষ্ট প্রমাণ নেই। মডেল ও নিয়ম একমত নয়, অথবা স্কোর সীমার কাছাকাছি। কিছু করার আগে "
        "অফিসিয়াল হেল্পলাইনে যাচাই করুন।",
    },
}


def confidence_for(risk_pct: int, verdict: str, prediction: Prediction, final: Score, rules: RuleResult) -> str:
    """How far the two layers agree, and how far the score is from a band edge."""
    rules_say_scam = final.strongest_ask >= STRONG_RULE or final.risky_links
    rules_quiet = not rules.hits and not rules.link_findings
    margin = min(abs(risk_pct - SAFE_BELOW), abs(risk_pct - SCAM_FROM))
    if verdict == "SCAM":
        agree = prediction.says_scam and rules_say_scam
        disagree = not prediction.says_scam and not rules_say_scam
    elif verdict == "SAFE":
        agree = prediction.safe_probability >= 0.6 and rules_quiet
        disagree = prediction.says_scam or rules_say_scam
    else:
        agree = False
        disagree = prediction.says_scam != rules_say_scam
    if disagree or margin < 5:
        return "low"
    if agree and margin >= 10:
        return "high"
    return "medium"


def _links(rules: RuleResult) -> list[dict]:
    """Every link found in the text. None of them is ever opened."""
    out = [
        {"url": f.match.text, "host": f.host, "kind": f.kind, "official": False, "reason_id": f"link_{f.kind}"}
        for f in rules.link_findings
    ]
    out += [
        {"url": m.text, "host": "", "kind": "official", "official": True, "reason_id": None}
        for m in rules.official_links
    ]
    return out


def analyze(text: str, settings: Settings, use_llm: bool = True, language: str = "auto") -> dict:
    """Check one message. ``language`` may name the language instead of detecting it."""
    started = time.perf_counter()
    language = detect_language(text) if language == "auto" else language
    prediction = get_classifier().predict(text)
    rules = run_rules(text)
    final = score(prediction, rules)

    opinion: LlmOpinion | None = ask_llm(settings, text) if use_llm else None
    risk = final.risk
    category = final.category
    if opinion is not None:
        risk = 0.7 * risk + 0.3 * (opinion.risk / 100)
        if risk * 100 >= SAFE_BELOW and category in (LEGIT, "promotional"):
            category = opinion.category if opinion.category in CATEGORIES and opinion.category != LEGIT else UNCLEAR

    risk_pct = int(round(max(0.0, min(1.0, risk)) * 100))
    verdict = verdict_for(risk_pct)
    if verdict == "SAFE":
        category = prediction.top_safe_label
    elif category in (LEGIT, "promotional"):
        category = UNCLEAR
    confidence = confidence_for(risk_pct, verdict, prediction, final, rules)

    advice = {"en": [], "bn": []}
    if verdict != "SAFE":
        for lang in ("en", "bn"):
            advice[lang] = ADVICE[category][lang] + COMMON_ADVICE[lang]
            if verdict == "SUSPICIOUS":
                advice[lang] = [SUSPICIOUS_ADVICE[lang]] + advice[lang]
    else:
        advice = {lang: list(ADVICE[category][lang]) for lang in ("en", "bn")}

    status = llm_status(settings)
    llm_block = {
        "enabled": status["enabled"],
        "used": opinion is not None,
        "provider": status["provider"],
        "model": status["model"],
    }
    if opinion is not None:
        llm_block |= {
            "risk": opinion.risk,
            "category": opinion.category,
            "explanation": {"en": opinion.explanation_en, "bn": opinion.explanation_bn},
        }

    return {
        "verdict": verdict,
        "verdict_label": VERDICTS[verdict],
        "risk_score": risk_pct,
        "confidence": {"level": confidence, "note": CONFIDENCE_NOTES[confidence]},
        "category": {"id": category, **CATEGORIES[category]},
        "language": {"id": language, **LANGUAGE_LABELS[language]},
        "reasons": _reasons(rules, prediction, final, verdict),
        "highlights": _highlights(rules) if verdict != "SAFE" else [],
        "links": _links(rules),
        "advice": advice,
        "helplines": _helplines(text, verdict),
        "layers": {
            "ml": {
                "model": get_classifier().model_name,
                "scam_probability": round(prediction.scam_probability, 4),
                "scam_threshold": prediction.threshold,
                "label": prediction.top_label,
                "probabilities": {
                    k: round(v, 4) for k, v in sorted(prediction.probabilities.items(), key=lambda kv: -kv[1])
                },
                "scam_type": prediction.top_scam_type,
            },
            "rules": {
                "score": round(final.rule_score, 4),
                "fired": [h.rule.id for h in rules.hits] + [f"link_{f.kind}" for f in rules.link_findings],
                "safety_signals": rules.safe_signals,
            },
            "llm": llm_block,
        },
        "privacy": PRIVACY_NOTE,
        "disclaimer": DISCLAIMER,
        "engine_version": ENGINE_VERSION,
        "processing_ms": round((time.perf_counter() - started) * 1000, 1),
    }
