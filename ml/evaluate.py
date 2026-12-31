"""Score the engine on hand-written messages that are not in the training data.

There are two sets, both written by hand apart from the training templates:

* data/holdout_sms.csv (115 messages) is the development set. Its mistakes
  were read and used to improve the rules and the training templates, so its
  score after that work is optimistic.
* data/final_test_sms.csv (60 messages) was written after that work and is
  only scored, never used to change anything. Its score is the honest one.

Both hold hard genuine messages (bank OTPs, real Cash In alerts, delivery
notices, personal chat that mentions OTPs or money) and scams with new
wording, some of types the training data barely covers.

Usage:
    python ml/evaluate.py            # development set
    python ml/evaluate.py final      # final test set
    python ml/evaluate.py val        # validation split, to tune the engine
    python ml/evaluate.py test       # test split, once at the end
"""

from __future__ import annotations

import csv
import json
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.core.config import Settings  # noqa: E402
from app.engine.analyzer import SAFE_BELOW, analyze  # noqa: E402

SETS = {
    "holdout": (ROOT / "data" / "holdout_sms.csv", ROOT / "backend" / "models" / "holdout_metrics.json"),
    "final": (ROOT / "data" / "final_test_sms.csv", ROOT / "backend" / "models" / "final_test_metrics.json"),
    "val": (ROOT / "data" / "processed" / "val.csv", ROOT / "ml" / "reports" / "engine_val.json"),
    "test": (ROOT / "data" / "processed" / "test.csv", ROOT / "ml" / "reports" / "engine_test.json"),
}
# The verdict a careful person would give each label in the template splits.
EXPECTED_VERDICT = {"scam": "SCAM", "suspicious": "SUSPICIOUS", "promotional": "SAFE", "legitimate": "SAFE"}


def scores(truth: list[int], predicted: list[int]) -> dict:
    tp = sum(1 for t, p in zip(truth, predicted, strict=False) if t and p)
    tn = sum(1 for t, p in zip(truth, predicted, strict=False) if not t and not p)
    fp = sum(1 for t, p in zip(truth, predicted, strict=False) if not t and p)
    fn = sum(1 for t, p in zip(truth, predicted, strict=False) if t and not p)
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
    name = sys.argv[1] if len(sys.argv) > 1 else "holdout"
    if name not in SETS:
        raise SystemExit(f"Unknown set {name!r}. Use one of: {', '.join(SETS)}")
    data_path, out_path = SETS[name]
    with data_path.open(encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    settings = Settings()  # LLM layer off: this measures layers 1 and 2 only

    truth, ml_flag, hybrid_flag = [], [], []
    verdict_right = verdict_total = 0
    by_language: dict[str, list[int]] = {}
    category_right = category_total = 0
    mistakes = []
    for row in rows:
        result = analyze(row["text"], settings, use_llm=False)
        # Flagged means the engine says Suspicious or Scam. For the template
        # splits, a message counts as "should be flagged" when it is labelled
        # scam or suspicious.
        is_scam = int(row["label"] in ("scam", "suspicious"))
        ml = int(result["layers"]["ml"]["label"] in ("scam", "suspicious"))
        if name in ("val", "test"):
            verdict_total += 1
            verdict_right += int(result["verdict"] == EXPECTED_VERDICT[row["label"]])
        hybrid = int(result["risk_score"] >= SAFE_BELOW)
        truth.append(is_scam)
        ml_flag.append(ml)
        hybrid_flag.append(hybrid)
        by_language.setdefault(row["language"], []).append(int(hybrid == is_scam))
        if row["label"] == "scam" and row["category"]:
            category_total += 1
            category_right += int(result["category"]["id"] == row["category"])
        if hybrid != is_scam:
            mistakes.append(
                {
                    "text": row["text"],
                    "expected": row["label"],
                    "got": result["verdict"],
                    "risk_score": result["risk_score"],
                    "note": row.get("note", ""),
                }
            )

    report = {
        "set": name,
        "file": str(data_path.relative_to(ROOT)),
        "rows": len(rows),
        "by_label": dict(Counter(r["label"] for r in rows)),
        "by_language": dict(Counter(r["language"] for r in rows)),
        "ml_only": scores(truth, ml_flag) | {"note": "flagged when the model's label is suspicious or scam"},
        "hybrid": scores(truth, hybrid_flag) | {"note": "flagged when the verdict is Suspicious or Scam"},
        "verdict_accuracy": round(verdict_right / verdict_total, 4) if verdict_total else None,
        "hybrid_accuracy_by_language": {k: round(sum(v) / len(v), 4) for k, v in sorted(by_language.items())},
        "hybrid_category_accuracy": round(category_right / category_total, 4) if category_total else None,
        "mistakes": mistakes,
    }
    out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    for name in ("ml_only", "hybrid"):
        s = report[name]
        print(
            f"{name:<8} accuracy {s['accuracy']:.4f}  precision {s['precision']:.4f}  "
            f"recall {s['recall']:.4f}  F1 {s['f1']:.4f}  matrix {s['confusion_matrix']['matrix']}"
        )
    print("by language:", report["hybrid_accuracy_by_language"])
    print("scam type right:", report["hybrid_category_accuracy"])
    if report["verdict_accuracy"] is not None:
        print("exact verdict right (Safe, Suspicious or Scam):", report["verdict_accuracy"])
    print(f"\n{len(mistakes)} mistakes:")
    for m in mistakes:
        print(f"  [{m['expected']} -> {m['got']} {m['risk_score']}%] {m['text'][:90]}")


if __name__ == "__main__":
    main()
