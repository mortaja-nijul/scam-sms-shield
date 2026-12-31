"""The exported JSON model must answer exactly like the scikit-learn model it came from."""

from __future__ import annotations

import csv
import json
import sys
from pathlib import Path

import pytest

joblib = pytest.importorskip("joblib")
pytest.importorskip("sklearn")

from app.engine.classifier import MODEL_PATH, SmsClassifier
from app.engine.linear_model import load_bundle

ROOT = Path(__file__).resolve().parents[2]
JOBLIB_PATH = ROOT / "backend" / "models" / "sms_model_v2.joblib"
sys.path.insert(0, str(ROOT / "ml"))

import export_model


def _messages() -> list[str]:
    texts: list[str] = []
    for name in ("sms_dataset.csv", "holdout_sms.csv", "final_test_sms.csv"):
        with open(ROOT / "data" / name, encoding="utf-8") as handle:
            texts.extend(row["text"] for row in csv.DictReader(handle))
    # Edge cases the data sets do not cover.
    texts += ["", "   ", "a", "😀😀 bKash", "OTP 123456\n\n\tsend   now", "ভাই   বিকাশে\tটাকা"]
    return texts


@pytest.fixture(scope="module")
def models():
    return joblib.load(JOBLIB_PATH), SmsClassifier()


def test_the_committed_json_matches_a_fresh_export(tmp_path):
    fresh = export_model.export(JOBLIB_PATH, tmp_path / "model.json")
    assert json.loads(fresh.read_text(encoding="utf-8")) == json.loads(MODEL_PATH.read_text(encoding="utf-8"))


def test_json_model_gives_the_same_probabilities_as_scikit_learn(models):
    bundle, classifier = models
    texts = _messages()
    assert len(texts) > 3000
    labels = bundle["label_model"].predict_proba(texts)
    types = bundle["type_model"].predict_proba(texts)
    label_order = [str(c) for c in bundle["label_model"].classes_]
    type_order = [str(c) for c in bundle["type_model"].classes_]
    assert classifier.classes == label_order
    assert classifier.scam_types == type_order
    for text, want_labels, want_types in zip(texts, labels, types, strict=True):
        got = classifier.predict(text)
        assert [got.probabilities[c] for c in label_order] == pytest.approx(list(want_labels), abs=1e-7)
        assert [got.scam_types[c] for c in type_order] == pytest.approx(list(want_types), abs=1e-7)


def test_a_file_in_another_format_is_refused(tmp_path):
    path = tmp_path / "model.json"
    path.write_text(json.dumps({"format": "something-else"}), encoding="utf-8")
    with pytest.raises(ValueError, match="sms-shield-linear-v1"):
        load_bundle(path)


def test_weights_that_do_not_match_the_features_are_refused():
    from app.engine.linear_model import LinearTextModel

    spec = {
        "features": [
            {
                "analyzer": "word",
                "lowercase": True,
                "token_pattern": r"(?u)\b\w+\b",
                "ngram_range": [1, 1],
                "sublinear_tf": True,
                "terms": ["otp"],
                "idf": [1.0],
            }
        ],
        "classes": ["a", "b", "c"],
        "coef": [[1.0, 2.0], [0.0, 0.0], [0.0, 0.0]],
        "intercept": [0.0, 0.0, 0.0],
    }
    with pytest.raises(ValueError, match="do not match"):
        LinearTextModel(spec)
