"""Train, compare and pick the Scam SMS Shield models (version 2).

Two models are trained on the same features:

* Logistic Regression
* Linear SVM, with probabilities from sigmoid calibration

Both are tuned and compared on the validation split only. The winner is the
one with the best scam precision once its scam threshold is set to catch at
least 95% of scams on validation (ties go to the higher macro F1). The test
split is used once, after that choice, for the report.

A second, smaller model names the scam type. It is trained on the scam rows
of the training split.

Usage:
    python ml/split.py      # once, or after the dataset changes
    python ml/train.py
"""

from __future__ import annotations

import csv
import json
import sys
from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path

import joblib
import numpy as np
import sklearn
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import FeatureUnion, Pipeline
from sklearn.preprocessing import FunctionTransformer
from sklearn.svm import LinearSVC

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

import export_model  # noqa: E402
from app.engine.preprocess import normalize_all  # noqa: E402

DATA_DIR = ROOT / "data" / "processed"
FINAL_TEST_PATH = ROOT / "data" / "final_test_sms.csv"
MODEL_DIR = ROOT / "backend" / "models"
MODEL_PATH = MODEL_DIR / "sms_model_v2.joblib"
METRICS_PATH = MODEL_DIR / "metrics_v2.json"
REPORT_PATH = ROOT / "ml" / "reports" / "model_report.md"

LABELS = ["legitimate", "promotional", "suspicious", "scam"]
SCAM = "scam"
MIN_SCAM_RECALL = 0.95
SEED = 42
LR_GRID = [1.0, 4.0, 16.0]
SVM_GRID = [0.1, 0.3, 1.0]


@dataclass
class Split:
    texts: list[str]
    labels: np.ndarray
    categories: np.ndarray
    languages: np.ndarray
    groups: np.ndarray


def load(name: str) -> Split:
    with (DATA_DIR / f"{name}.csv").open(encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    return Split(
        texts=[r["text"] for r in rows],
        labels=np.array([r["label"] for r in rows]),
        categories=np.array([r["category"] for r in rows]),
        languages=np.array([r["language"] for r in rows]),
        groups=np.array([r["template_id"] for r in rows]),
    )


def features() -> Pipeline:
    union = FeatureUnion(
        [
            (
                "word",
                TfidfVectorizer(
                    analyzer="word", ngram_range=(1, 2), min_df=2, sublinear_tf=True, token_pattern=r"(?u)\b\w+\b"
                ),
            ),
            (
                "char",
                TfidfVectorizer(
                    analyzer="char_wb", ngram_range=(2, 5), min_df=2, sublinear_tf=True, max_features=60_000
                ),
            ),
        ]
    )
    return Pipeline([("clean", FunctionTransformer(normalize_all)), ("tfidf", union)])


def make_model(kind: str, strength: float, train: Split) -> Pipeline:
    if kind == "logistic_regression":
        # In scikit-learn 1.10 the regularization strength is set with alpha = 1 / C.
        clf = LogisticRegression(alpha=1 / strength, max_iter=5_000, class_weight="balanced")
    else:
        # Calibration folds are grouped by template too, so the probabilities
        # are fitted on phrasings the SVM did not train on.
        folds = list(
            StratifiedGroupKFold(n_splits=3, shuffle=True, random_state=SEED).split(
                train.texts, train.labels, train.groups
            )
        )
        clf = CalibratedClassifierCV(LinearSVC(C=strength, class_weight="balanced"), method="sigmoid", cv=folds)
    return Pipeline([("features", features()), ("clf", clf)])


def scam_column(model: Pipeline) -> int:
    return list(model.classes_).index(SCAM)


def pick_threshold(p_scam: np.ndarray, is_scam: np.ndarray) -> float:
    """Highest threshold that still catches MIN_SCAM_RECALL of the scams."""
    for t in np.round(np.arange(0.90, 0.04, -0.01), 2):
        if recall_score(is_scam, p_scam >= t, zero_division=0) >= MIN_SCAM_RECALL:
            return float(t)
    return 0.05


def binary_scores(truth: np.ndarray, flagged: np.ndarray) -> dict:
    return {
        "accuracy": round(accuracy_score(truth, flagged), 4),
        "precision": round(precision_score(truth, flagged, zero_division=0), 4),
        "recall": round(recall_score(truth, flagged, zero_division=0), 4),
        "f1": round(f1_score(truth, flagged, zero_division=0), 4),
        "confusion_matrix": {
            "labels": ["not scam", "scam"],
            "matrix": confusion_matrix(truth, flagged, labels=[False, True]).tolist(),
        },
    }


def label_predictions(model: Pipeline, texts: list[str], threshold: float) -> tuple[np.ndarray, np.ndarray]:
    """Labels with the scam threshold applied: scam wins whenever P(scam) passes it."""
    proba = model.predict_proba(texts)
    classes = np.array(model.classes_)
    predicted = classes[proba.argmax(axis=1)]
    p_scam = proba[:, scam_column(model)]
    predicted = np.where(p_scam >= threshold, SCAM, np.where(predicted == SCAM, "suspicious", predicted))
    return predicted, proba


def evaluate(model: Pipeline, split: Split, threshold: float) -> dict:
    predicted, proba = label_predictions(model, split.texts, threshold)
    p_scam = proba[:, scam_column(model)]
    is_scam = split.labels == SCAM
    classes = list(model.classes_)
    out = {
        "scam_vs_rest": binary_scores(is_scam, p_scam >= threshold),
        "scam_roc_auc": round(roc_auc_score(is_scam, p_scam), 4),
        "labels_macro_f1": round(f1_score(split.labels, predicted, average="macro"), 4),
        "labels_accuracy": round(accuracy_score(split.labels, predicted), 4),
        "labels_roc_auc_ovr": round(roc_auc_score(split.labels, proba, multi_class="ovr", labels=classes), 4),
    }
    return out


def per_language(model: Pipeline, split: Split, threshold: float) -> dict:
    _, proba = label_predictions(model, split.texts, threshold)
    flagged = proba[:, scam_column(model)] >= threshold
    is_scam = split.labels == SCAM
    out = {}
    for lang in sorted(set(split.languages)):
        mask = split.languages == lang
        out[lang] = {"messages": int(mask.sum())} | {
            k: v for k, v in binary_scores(is_scam[mask], flagged[mask]).items() if k != "confusion_matrix"
        }
    return out


def mistakes(model: Pipeline, split: Split, threshold: float, limit: int = 15) -> dict:
    predicted, proba = label_predictions(model, split.texts, threshold)
    p_scam = proba[:, scam_column(model)]
    rows = list(zip(split.texts, split.labels, predicted, p_scam, strict=True))
    false_pos = [r for r in rows if r[1] != SCAM and r[2] == SCAM]
    false_neg = [r for r in rows if r[1] == SCAM and r[2] != SCAM]

    def fmt(r):
        return {"text": r[0], "label": r[1], "predicted": r[2], "p_scam": round(float(r[3]), 3)}

    return {
        "false_positives": [fmt(r) for r in sorted(false_pos, key=lambda r: -r[3])[:limit]],
        "false_negatives": [fmt(r) for r in sorted(false_neg, key=lambda r: r[3])[:limit]],
        "false_positive_count": len(false_pos),
        "false_negative_count": len(false_neg),
    }


def final_test_set(model: Pipeline, threshold: float) -> dict:
    """The 60 hand-written messages both versions are scored on (scam or not)."""
    with FINAL_TEST_PATH.open(encoding="utf-8") as fh:
        rows = list(csv.DictReader(fh))
    texts = [r["text"] for r in rows]
    truth = np.array([r["label"] == "scam" for r in rows])
    predicted, _ = label_predictions(model, texts, threshold)
    # The app flags a message when it says Suspicious or Scam.
    flagged = np.isin(predicted, ["scam", "suspicious"])
    return {"messages": len(rows), "flagged_if_suspicious_or_scam": binary_scores(truth, flagged)}


def train_type_model(train: Split) -> Pipeline:
    mask = train.labels == SCAM
    model = Pipeline(
        [("features", features()), ("clf", LogisticRegression(alpha=0.25, max_iter=5_000, class_weight="balanced"))]
    )
    model.fit([t for t, m in zip(train.texts, mask, strict=True) if m], train.categories[mask])
    return model


def type_scores(model: Pipeline, split: Split) -> dict:
    mask = split.labels == SCAM
    texts = [t for t, m in zip(split.texts, mask, strict=True) if m]
    truth = split.categories[mask]
    predicted = model.predict(texts)
    report = classification_report(truth, predicted, output_dict=True, zero_division=0)
    return {
        "accuracy": round(accuracy_score(truth, predicted), 4),
        "macro_f1": round(f1_score(truth, predicted, average="macro"), 4),
        "per_type": {k: round(v["f1-score"], 4) for k, v in report.items() if k in set(truth)},
    }


def write_report(m: dict) -> str:
    def pct(x: float) -> str:
        return f"{100 * x:.1f}"

    lines = [
        "# Model report",
        "",
        f"Made by `python ml/train.py` on {m['trained_at'][:10]}. Training data is synthetic (see `data/DATASET.md`).",
        "",
        "## Model comparison on the validation split",
        "",
        "| Model | Setting | Scam threshold | Scam precision | Scam recall | Scam F1 | 4-label macro F1 | Scam ROC-AUC |",
        "| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |",
    ]
    for c in m["comparison"]:
        s = c["validation"]["scam_vs_rest"]
        lines.append(
            f"| {c['model']} | {c['setting']} | {c['threshold']:.2f} | {pct(s['precision'])} | {pct(s['recall'])} | "
            f"{pct(s['f1'])} | {pct(c['validation']['labels_macro_f1'])} | {c['validation']['scam_roc_auc']:.3f} |"
        )
    chosen = m["chosen"]
    t = m["test"]
    s = t["scam_vs_rest"]
    cm = s["confusion_matrix"]["matrix"]
    lines += [
        "",
        f"**Chosen:** {chosen['model']} ({chosen['setting']}), scam threshold {chosen['threshold']:.2f}. "
        "It has the best scam precision while catching at least 95% of scams on validation.",
        "",
        "## Test split (used once, after the choice)",
        "",
        "| Measure | Value |",
        "| --- | ---: |",
        f"| Scam accuracy | {pct(s['accuracy'])}% |",
        f"| Scam precision | {pct(s['precision'])}% |",
        f"| Scam recall | {pct(s['recall'])}% |",
        f"| Scam F1 | {pct(s['f1'])}% |",
        f"| Scam ROC-AUC | {t['scam_roc_auc']:.3f} |",
        f"| 4-label accuracy | {pct(t['labels_accuracy'])}% |",
        f"| 4-label macro F1 | {pct(t['labels_macro_f1'])}% |",
        f"| 4-label ROC-AUC (one vs rest) | {t['labels_roc_auc_ovr']:.3f} |",
        "",
        "Confusion matrix, scam against everything else:",
        "",
        "| | said not scam | said scam |",
        "| --- | ---: | ---: |",
        f"| not scam | {cm[0][0]} | {cm[0][1]} |",
        f"| scam | {cm[1][0]} | {cm[1][1]} |",
        "",
        "4-label confusion matrix (rows are the truth):",
        "",
        "| | " + " | ".join(m["test_label_confusion"]["labels"]) + " |",
        "| --- | " + " | ".join("---:" for _ in m["test_label_confusion"]["labels"]) + " |",
    ]
    for name, row in zip(m["test_label_confusion"]["labels"], m["test_label_confusion"]["matrix"], strict=True):
        lines.append(f"| {name} | " + " | ".join(str(v) for v in row) + " |")
    lines += [
        "",
        "### By language (scam against everything else)",
        "",
        "| Language | Messages | Accuracy | Precision | Recall | F1 |",
        "| --- | ---: | ---: | ---: | ---: | ---: |",
    ]
    for lang, v in m["test_by_language"].items():
        lines.append(
            f"| {lang} | {v['messages']} | {pct(v['accuracy'])} | {pct(v['precision'])} | {pct(v['recall'])} | {pct(v['f1'])} |"
        )
    err = m["test_mistakes"]
    lines += [
        "",
        f"### Mistakes on the test split: {err['false_positive_count']} false alarms, "
        f"{err['false_negative_count']} missed scams",
        "",
    ]
    for kind, title in (("false_positives", "False alarms"), ("false_negatives", "Missed scams")):
        lines.append(f"**{title}**" + (" (none)" if not err[kind] else ""))
        lines.append("")
        for e in err[kind]:
            lines.append(f"- `{e['label']}`, P(scam) {e['p_scam']:.2f}: {e['text']}")
        lines.append("")
    ft = m["final_test_set"]["flagged_if_suspicious_or_scam"]
    ty = m["scam_type_model"]["test"]
    lines += [
        "## Scam type model (test split, scam rows only)",
        "",
        f"Accuracy {pct(ty['accuracy'])}%, macro F1 {pct(ty['macro_f1'])}%.",
        "",
        "## Hand-written final test set (ML model alone)",
        "",
        f"{m['final_test_set']['messages']} messages written apart from the templates. A message counts as flagged "
        f"when the model says Suspicious or Scam: accuracy {pct(ft['accuracy'])}%, precision {pct(ft['precision'])}%, "
        f"recall {pct(ft['recall'])}%. The full engine, with the rules, is scored on this set by "
        "`python ml/evaluate.py final`.",
        "",
    ]
    return "\n".join(lines)


def main() -> None:
    train, val, test = load("train"), load("val"), load("test")
    print(f"train {len(train.texts)}, validation {len(val.texts)}, test {len(test.texts)}")

    comparison = []
    for kind, grid in (("logistic_regression", LR_GRID), ("linear_svm", SVM_GRID)):
        for strength in grid:
            model = make_model(kind, strength, train)
            model.fit(train.texts, train.labels)
            p_scam = model.predict_proba(val.texts)[:, scam_column(model)]
            threshold = pick_threshold(p_scam, val.labels == SCAM)
            scores = evaluate(model, val, threshold)
            setting = f"C={strength:g}"
            comparison.append(
                {"model": kind, "setting": setting, "strength": strength, "threshold": threshold, "validation": scores}
            )
            s = scores["scam_vs_rest"]
            print(
                f"{kind:20} {setting:6} threshold {threshold:.2f}  precision {s['precision']:.3f}  "
                f"recall {s['recall']:.3f}  macro F1 {scores['labels_macro_f1']:.3f}"
            )

    best = max(
        comparison,
        key=lambda c: (
            c["validation"]["scam_vs_rest"]["recall"] >= MIN_SCAM_RECALL,
            c["validation"]["scam_vs_rest"]["precision"],
            c["validation"]["labels_macro_f1"],
        ),
    )
    model = make_model(best["model"], best["strength"], train)
    model.fit(train.texts, train.labels)
    threshold = best["threshold"]
    type_model = train_type_model(train)

    predicted, _ = label_predictions(model, test.texts, threshold)
    labels_present = [label for label in LABELS if label in set(test.labels)]
    metrics = {
        "trained_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "sklearn_version": sklearn.__version__,
        "data": {"train": len(train.texts), "validation": len(val.texts), "test": len(test.texts)},
        "comparison": [{k: v for k, v in c.items() if k != "strength"} for c in comparison],
        "chosen": {"model": best["model"], "setting": best["setting"], "threshold": threshold},
        "test": evaluate(model, test, threshold),
        "test_label_confusion": {
            "labels": labels_present,
            "matrix": confusion_matrix(test.labels, predicted, labels=labels_present).tolist(),
        },
        "test_by_language": per_language(model, test, threshold),
        "test_mistakes": mistakes(model, test, threshold),
        "scam_type_model": {"test": type_scores(type_model, test), "validation": type_scores(type_model, val)},
        "final_test_set": final_test_set(model, threshold),
    }

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "label_model": model,
            "type_model": type_model,
            "scam_threshold": threshold,
            "model_name": best["model"],
            "setting": best["setting"],
            "trained_at": metrics["trained_at"],
            "sklearn_version": sklearn.__version__,
        },
        MODEL_PATH,
        compress=3,
    )
    export_model.export(MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    REPORT_PATH.parent.mkdir(parents=True, exist_ok=True)
    REPORT_PATH.write_text(write_report(metrics), encoding="utf-8")
    print(f"\nChosen: {best['model']} {best['setting']}, threshold {threshold:.2f}")
    print(json.dumps(metrics["test"], indent=2))
    print(f"Saved {MODEL_PATH.relative_to(ROOT)}, {METRICS_PATH.relative_to(ROOT)} and {REPORT_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
