"""Train the Scam SMS Shield classifier.

Reads data/sms_dataset.csv, evaluates the model with grouped cross-validation
(every message written from the same template stays in the same fold, so the
scores show how the model does on phrasings it has never seen), then trains
the final model on all rows and saves it to backend/models/.

Usage:
    python ml/train.py
"""

from __future__ import annotations

import json
import sys
from datetime import UTC, datetime
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
import sklearn
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
)
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.pipeline import FeatureUnion, Pipeline

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.engine.analyzer import SAFE_BELOW, score  # noqa: E402
from app.engine.preprocess import normalize  # noqa: E402
from app.engine.rules import run_rules  # noqa: E402

DATA_PATH = ROOT / "data" / "sms_dataset.csv"
MODEL_DIR = ROOT / "backend" / "models"
MODEL_PATH = MODEL_DIR / "sms_classifier.joblib"
METRICS_PATH = MODEL_DIR / "metrics.json"

LEGIT = "legitimate"
N_FOLDS = 5
SEED = 42


def build_pipeline() -> Pipeline:
    features = FeatureUnion(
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
    classifier = LogisticRegression(alpha=0.25, max_iter=3_000, class_weight="balanced")
    return Pipeline([("features", features), ("clf", classifier)])


def binary(labels: np.ndarray) -> np.ndarray:
    return (labels != LEGIT).astype(int)


def binary_scores(y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    return {
        "accuracy": round(accuracy_score(y_true, y_pred), 4),
        "precision": round(precision_score(y_true, y_pred), 4),
        "recall": round(recall_score(y_true, y_pred), 4),
        "f1": round(f1_score(y_true, y_pred), 4),
        "confusion_matrix": {"labels": ["legit", "scam"], "matrix": confusion_matrix(y_true, y_pred).tolist()},
    }


def evaluate(raw: np.ndarray, texts: np.ndarray, categories: np.ndarray, groups: np.ndarray) -> dict:
    splitter = StratifiedGroupKFold(n_splits=N_FOLDS, shuffle=True, random_state=SEED)
    y_true_all: list[str] = []
    y_pred_all: list[str] = []
    hybrid_flag: list[int] = []
    hybrid_cat: list[str] = []
    fold_scores = []

    for fold, (train_idx, test_idx) in enumerate(splitter.split(texts, categories, groups), start=1):
        model = build_pipeline()
        model.fit(texts[train_idx], categories[train_idx])
        predicted = model.predict(texts[test_idx])
        truth = categories[test_idx]
        # Hybrid engine: the same out-of-fold probabilities plus the rule layer.
        for message, proba in zip(raw[test_idx], model.predict_proba(texts[test_idx]), strict=False):
            result = score(dict(zip(model.classes_, proba, strict=False)), run_rules(message))
            hybrid_flag.append(int(result.risk * 100 >= SAFE_BELOW))
            hybrid_cat.append(result.category)
        y_true_all.extend(truth)
        y_pred_all.extend(predicted)
        fold_scores.append(
            {
                "fold": fold,
                "test_rows": int(len(test_idx)),
                "binary_f1": round(f1_score(binary(truth), binary(predicted)), 4),
                "category_accuracy": round(accuracy_score(truth, predicted), 4),
            }
        )
        print(
            f"  fold {fold}: {len(test_idx):4d} rows  scam F1 {fold_scores[-1]['binary_f1']:.3f}  "
            f"category accuracy {fold_scores[-1]['category_accuracy']:.3f}"
        )

    y_true = np.array(y_true_all)
    y_pred = np.array(y_pred_all)
    yb_true, yb_pred = binary(y_true), binary(y_pred)
    labels = sorted(set(categories))

    hybrid_true_cat = y_true

    return {
        "method": f"{N_FOLDS}-fold StratifiedGroupKFold, grouped by template",
        "scam_vs_legit": binary_scores(yb_true, yb_pred),
        "hybrid_scam_vs_legit": binary_scores(yb_true, np.array(hybrid_flag))
        | {"note": "ML layer + rule engine, flagged when the risk score is SUSPICIOUS or higher"},
        "hybrid_category_accuracy": round(accuracy_score(hybrid_true_cat, np.array(hybrid_cat)), 4),
        "category": {
            "accuracy": round(accuracy_score(y_true, y_pred), 4),
            "macro_precision": round(precision_score(y_true, y_pred, average="macro", zero_division=0), 4),
            "macro_recall": round(recall_score(y_true, y_pred, average="macro", zero_division=0), 4),
            "macro_f1": round(f1_score(y_true, y_pred, average="macro", zero_division=0), 4),
            "per_class": {
                name: {k: round(v, 4) for k, v in scores.items() if k != "support"}
                | {"support": int(scores["support"])}
                for name, scores in classification_report(
                    y_true, y_pred, labels=labels, output_dict=True, zero_division=0
                ).items()
                if name in labels
            },
        },
        "folds": fold_scores,
    }


def main() -> None:
    df = pd.read_csv(DATA_PATH, encoding="utf-8")
    df = df.dropna(subset=["text", "category"]).drop_duplicates(subset=["text"])
    raw = df["text"].to_numpy()
    texts = df["text"].map(normalize).to_numpy()
    categories = df["category"].to_numpy()
    groups = df["template_id"].to_numpy()

    print(f"Loaded {len(df)} messages from {DATA_PATH.relative_to(ROOT)}")
    print(df["category"].value_counts().to_string())
    print(f"\nCross-validating ({N_FOLDS} folds, unseen templates in every test fold)...")
    metrics = evaluate(raw, texts, categories, groups)

    print("\nTraining the final model on all rows...")
    model = build_pipeline()
    model.fit(texts, categories)

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    joblib.dump(
        {
            "pipeline": model,
            "classes": list(model.classes_),
            "sklearn_version": sklearn.__version__,
            "trained_at": datetime.now(UTC).isoformat(timespec="seconds"),
        },
        MODEL_PATH,
        compress=3,
    )

    report = {
        "dataset": {
            "rows": int(len(df)),
            "by_category": {k: int(v) for k, v in df["category"].value_counts().items()},
            "by_language": {k: int(v) for k, v in df["language"].value_counts().items()},
        },
        "model": "TF-IDF (word 1-2 grams + char 2-5 grams) + Logistic Regression",
        "sklearn_version": sklearn.__version__,
        "evaluation": metrics,
    }
    METRICS_PATH.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    cat = metrics["category"]
    for title, key in (("ML layer alone", "scam_vs_legit"), ("Hybrid engine (ML + rules)", "hybrid_scam_vs_legit")):
        sb = metrics[key]
        print(f"\nScam vs legitimate, {title} (cross-validated)")
        print(f"  Accuracy  {sb['accuracy']:.4f}")
        print(f"  Precision {sb['precision']:.4f}")
        print(f"  Recall    {sb['recall']:.4f}")
        print(f"  F1        {sb['f1']:.4f}")
        print(f"  Confusion matrix [legit, scam]: {sb['confusion_matrix']['matrix']}")
    print(f"\nHybrid category accuracy {metrics['hybrid_category_accuracy']:.4f}")
    print("\nScam category (cross-validated)")
    print(f"  Accuracy  {cat['accuracy']:.4f}   Macro F1 {cat['macro_f1']:.4f}")
    for name, scores in cat["per_class"].items():
        print(f"  {name:<16} P {scores['precision']:.3f}  R {scores['recall']:.3f}  F1 {scores['f1-score']:.3f}")
    print(f"\nSaved model to {MODEL_PATH.relative_to(ROOT)}")
    print(f"Saved metrics to {METRICS_PATH.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
