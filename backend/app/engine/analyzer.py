"""Combine the three layers into one verdict with explanations."""

from __future__ import annotations

import re
import time
from dataclasses import dataclass

from ..config import Settings
from .catalog import (
    ADVICE,
    CATEGORIES,
    COMMON_ADVICE,
    HELPLINES,
    PRIVACY_NOTE,
    SUSPICIOUS_ADVICE,
    VERDICTS,
)
from .classifier import LEGIT, get_classifier
from .language import LANGUAGE_LABELS, detect_language
from .llm import LlmOpinion, ask_llm, llm_status
from .rules import LINK_TEXT, RuleResult, run_rules, safe_signal_weight

ENGINE_VERSION = "1.0.0"

SAFE_BELOW = 35
HIGH_RISK_FROM = 65

ML_WEIGHT = 0.9  # how far the ML layer alone can push the score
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
    ml_scam: float


def _noisy_or(weights: list[float]) -> float:
    product = 1.0
    for w in weights:
        product *= 1.0 - max(0.0, min(0.99, w))
    return 1.0 - product


def score(probabilities: dict[str, float], rules: RuleResult) -> Score:
    """Blend the ML probabilities with the rule hits into a 0-1 risk."""
    ml_scam = 1.0 - probabilities.get(LEGIT, 0.0)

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
    ml_term = ml_scam * ML_WEIGHT if has_ask else (ml_scam**2) * ML_WEIGHT
    risk = 1.0 - (1.0 - ml_term) * (1.0 - rule_score)
    if max(ask_weights, default=0.0) < STRONG_RULE:
        risk *= 1.0 - safety

    if any(hit.rule.id == "otp_request" for hit in rules.hits):
        risk = max(risk, 0.8)
    if LINK_FLOOR_KINDS & set(link_weights):
        risk = max(risk, 0.68)
    if has_ask and len(rules.hits) + len(link_weights) >= 3:
        risk = max(risk, 0.7)

    # Category: ML probability plus the weight of rules that point at it.
    votes = {c: p for c, p in probabilities.items() if c != LEGIT}
    for hit in rules.hits:
        if hit.rule.category:
            votes[hit.rule.category] = votes.get(hit.rule.category, 0.0) + hit.weight
    if link_weights:
        votes["malicious_link"] = votes.get("malicious_link", 0.0) + 0.6 * max(link_weights.values())
    category = max(votes, key=votes.get) if votes else "account_block"
    if risk * 100 < SAFE_BELOW:
        category = LEGIT

    return Score(risk=risk, rule_score=rule_score, safety=safety, category=category, ml_scam=ml_scam)


def verdict_for(risk_pct: int) -> str:
    if risk_pct >= HIGH_RISK_FROM:
        return "HIGH RISK SCAM"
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
    if verdict == "HIGH RISK SCAM":
        keys.append("emergency")
    return [HELPLINES[k] | {"id": k} for k in keys]


def _reasons(rules: RuleResult, probabilities: dict[str, float], final: Score, verdict: str) -> list[dict]:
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

    if final.ml_scam >= 0.5 and verdict != "SAFE":
        top = max((c for c in probabilities if c != LEGIT), key=probabilities.get)
        name = CATEGORIES[top]
        pct = round(final.ml_scam * 100)
        reasons.append(
            {
                "id": "ml_pattern",
                "source": "ml",
                "severity": _severity(final.ml_scam * 0.8),
                "weight": round(final.ml_scam, 2),
                "title": {"en": "Wording matches known scam messages", "bn": "শব্দচয়ন পরিচিত প্রতারণার মেসেজের সাথে মেলে"},
                "explanation": {
                    "en": f'The trained model gives this message a {pct}% scam score. Its wording is closest to "{name["en"]}" scams.',
                    "bn": f'প্রশিক্ষিত মডেল এই মেসেজকে {pct}% প্রতারণা স্কোর দিয়েছে। এর ভাষা "{name["bn"]}" প্রতারণার সাথে সবচেয়ে বেশি মেলে।',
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


def analyze(text: str, settings: Settings, use_llm: bool = True) -> dict:
    started = time.perf_counter()
    language = detect_language(text)
    prediction = get_classifier().predict(text)
    rules = run_rules(text)
    final = score(prediction.probabilities, rules)

    opinion: LlmOpinion | None = ask_llm(settings, text) if use_llm else None
    risk = final.risk
    category = final.category
    if opinion is not None:
        risk = 0.7 * risk + 0.3 * (opinion.risk / 100)
        if risk * 100 >= SAFE_BELOW and category == LEGIT:
            category = opinion.category if opinion.category != LEGIT else prediction.top_scam_category
        elif risk * 100 < SAFE_BELOW:
            category = LEGIT

    risk_pct = int(round(max(0.0, min(1.0, risk)) * 100))
    verdict = verdict_for(risk_pct)
    if verdict == "SAFE":
        category = LEGIT

    advice = {"en": [], "bn": []}
    if verdict != "SAFE":
        for lang in ("en", "bn"):
            advice[lang] = ADVICE[category][lang] + COMMON_ADVICE[lang]
            if verdict == "SUSPICIOUS":
                advice[lang] = [SUSPICIOUS_ADVICE[lang]] + advice[lang]
    else:
        advice = {lang: list(ADVICE[LEGIT][lang]) for lang in ("en", "bn")}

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
        "category": {"id": category, **CATEGORIES[category]},
        "language": {"id": language, **LANGUAGE_LABELS[language]},
        "reasons": _reasons(rules, prediction.probabilities, final, verdict),
        "highlights": _highlights(rules) if verdict != "SAFE" else [],
        "advice": advice,
        "helplines": _helplines(text, verdict),
        "layers": {
            "ml": {
                "scam_probability": round(prediction.scam_probability, 4),
                "top_category": prediction.top_category,
                "probabilities": {
                    k: round(v, 4) for k, v in sorted(prediction.probabilities.items(), key=lambda kv: -kv[1])
                },
            },
            "rules": {
                "score": round(final.rule_score, 4),
                "fired": [h.rule.id for h in rules.hits] + [f"link_{f.kind}" for f in rules.link_findings],
                "safety_signals": rules.safe_signals,
            },
            "llm": llm_block,
        },
        "privacy": PRIVACY_NOTE,
        "engine_version": ENGINE_VERSION,
        "processing_ms": round((time.perf_counter() - started) * 1000, 1),
    }
