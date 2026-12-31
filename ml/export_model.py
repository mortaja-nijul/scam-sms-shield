"""Write the trained model as plain JSON so the API can run without scikit-learn.

The API only needs the TF-IDF vocabularies, the IDF weights and the logistic
regression weights. Exporting them keeps the deployed service small: it loads
in well under a second and needs no NumPy, SciPy or scikit-learn.

Run after `ml/train.py`:

    python ml/export_model.py

`backend/tests/test_model_export.py` checks that the JSON model gives the same
answers as the scikit-learn model on every message in the data sets.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

import joblib

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

MODEL_DIR = ROOT / "backend" / "models"
JOBLIB_PATH = MODEL_DIR / "sms_model_v2.joblib"
JSON_PATH = MODEL_DIR / "sms_model_v2.json"
FORMAT = "sms-shield-linear-v1"
DIGITS = 10  # significant digits kept for each weight


def _round(value: float) -> float:
    return float(f"{float(value):.{DIGITS}g}")


def _vectorizer(vectorizer) -> dict:
    params = vectorizer.get_params()
    if params["analyzer"] not in ("word", "char_wb"):
        raise ValueError(f"Unsupported analyzer {params['analyzer']!r}")
    if params["strip_accents"] is not None or params["preprocessor"] is not None:
        raise ValueError("Accent stripping and custom preprocessors are not supported")
    if params["norm"] != "l2" or not params["use_idf"]:
        raise ValueError("Only L2-normalised TF-IDF is supported")
    terms = [None] * len(vectorizer.vocabulary_)
    for term, index in vectorizer.vocabulary_.items():
        terms[index] = term
    return {
        "analyzer": params["analyzer"],
        "lowercase": bool(params["lowercase"]),
        "token_pattern": params["token_pattern"],
        "ngram_range": list(params["ngram_range"]),
        "sublinear_tf": bool(params["sublinear_tf"]),
        "terms": terms,
        "idf": [_round(v) for v in vectorizer.idf_],
    }


def _pipeline(pipeline) -> dict:
    union = pipeline.named_steps["features"].named_steps["tfidf"]
    clf = pipeline.named_steps["clf"]
    if not hasattr(clf, "coef_") or not hasattr(clf, "intercept_"):
        raise ValueError(f"Only logistic regression can be exported, not {type(clf).__name__}")
    blocks = [_vectorizer(t) for _, t in union.transformer_list]
    width = sum(len(b["terms"]) for b in blocks)
    if clf.coef_.shape[1] != width:
        raise ValueError("The classifier and the features do not line up")
    if len(clf.classes_) < 3:
        raise ValueError("Only multiclass (softmax) models are supported")
    return {
        "features": blocks,
        "classes": [str(c) for c in clf.classes_],
        "coef": [[_round(v) for v in row] for row in clf.coef_],
        "intercept": [_round(v) for v in clf.intercept_],
    }


def export(source: Path = JOBLIB_PATH, target: Path = JSON_PATH) -> Path:
    bundle = joblib.load(source)
    data = {
        "format": FORMAT,
        "scam_threshold": float(bundle["scam_threshold"]),
        "model_name": bundle.get("model_name", ""),
        "setting": bundle.get("setting", ""),
        "trained_at": bundle.get("trained_at", ""),
        "sklearn_version": bundle.get("sklearn_version", ""),
        "label_model": _pipeline(bundle["label_model"]),
        "type_model": _pipeline(bundle["type_model"]),
    }
    target.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    return target


if __name__ == "__main__":
    path = export()
    print(f"Wrote {path.relative_to(ROOT)} ({path.stat().st_size / 1024:.0f} KB)")
