"""Score the engine on the separate held-out set in data/holdout_sms.csv.

The held-out messages were written by hand, apart from the training
templates, and are never used for training or for tuning rules. They include
hard genuine messages (bank OTPs, real Cash In alerts, delivery notices,
personal chat that mentions OTPs or money) and scams with new wording, some of
types the training data does not have (fake police cases, job deposits).

Usage:
    python evaluate.py
"""

from __future__ import annotations

import csv
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT / "backend"))

from app.config import Settings  # noqa: E402
from app.engine.analyzer import SAFE_BELOW, analyze  # noqa: E402

HOLDOUT_PATH = ROOT / "data" / "holdout_sms.csv"
OUT_PATH = ROOT / "backend" / "models" / "holdout_metrics.json"


def scores(truth: list[int], predicted: list[int]) -> dict:
    tp = sum(1 for t, p in zip(truth, predicted) if t and p)
    tn = sum(1 for t, p in zip(truth, predicted) if not t and not p)
    fp = sum(1 for t, p in zip(truth, predicted) if not t and p)
    fn = sum(1 for t, p in zip(truth, predicted) if t and not p)
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return {
        "accuracy": round((tp + tn) / len(truth), 4),
        "precision": round(precision, 4),
        "recall": round(recall, 4),
        "f1": round(f1, 4),
        "confusion_matrix": {"labels": ["legit", "scam"], "matrix": [[tn, fp], [fn, tp]]},
    }


def main() -> None:
    with HOLDOUT_PATH.open(encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    settings = Settings()  # LLM layer off: this measures layers 1 and 2 only

    truth, ml_flag, hybrid_flag = [], [], []
    by_language: dict[str, list[int]] = {}
    category_right = category_total = 0
    mistakes = []
    for row in rows:
        result = analyze(row["text"], settings, use_llm=False)
        is_scam = int(row["label"] == "scam")
        ml = int(result["layers"]["ml"]["scam_probability"] >= 0.5)
        hybrid = int(result["risk_score"] >= SAFE_BELOW)
        truth.append(is_scam)
        ml_flag.append(ml)
        hybrid_flag.append(hybrid)
        by_language.setdefault(row["language"], []).append(int(hybrid == is_scam))
        if is_scam and row["category"]:
            category_total += 1
            category_right += int(result["category"]["id"] == row["category"])
        if hybrid != is_scam:
            mistakes.append({
                "text": row["text"],
                "expected": row["label"],
                "got": result["verdict"],
                "risk_score": result["risk_score"],
                "note": row["note"],
            })

    report = {
        "rows": len(rows),
        "by_label": dict(Counter(r["label"] for r in rows)),
        "by_language": dict(Counter(r["language"] for r in rows)),
        "ml_only": scores(truth, ml_flag) | {"note": "flagged when the model's scam probability is 0.5 or more"},
        "hybrid": scores(truth, hybrid_flag) | {"note": "flagged when the verdict is Suspicious or High Risk"},
        "hybrid_accuracy_by_language": {k: round(sum(v) / len(v), 4) for k, v in sorted(by_language.items())},
        "hybrid_category_accuracy": round(category_right / category_total, 4) if category_total else None,
        "mistakes": mistakes,
    }
    OUT_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    for name in ("ml_only", "hybrid"):
        s = report[name]
        print(f"{name:<8} accuracy {s['accuracy']:.4f}  precision {s['precision']:.4f}  "
              f"recall {s['recall']:.4f}  F1 {s['f1']:.4f}  matrix {s['confusion_matrix']['matrix']}")
    print("by language:", report["hybrid_accuracy_by_language"])
    print("scam type right:", report["hybrid_category_accuracy"])
    print(f"\n{len(mistakes)} mistakes:")
    for m in mistakes:
        print(f"  [{m['expected']} -> {m['got']} {m['risk_score']}%] {m['text'][:90]}")


if __name__ == "__main__":
    main()
