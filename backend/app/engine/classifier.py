"""Layer 1: the local TF-IDF + Logistic Regression classifier."""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

import joblib

from .preprocess import normalize

MODEL_PATH = Path(__file__).resolve().parents[2] / "models" / "sms_classifier.joblib"
LEGIT = "legitimate"


@dataclass
class Prediction:
    probabilities: dict[str, float]

    @property
    def scam_probability(self) -> float:
        return 1.0 - self.probabilities.get(LEGIT, 0.0)

    @property
    def top_category(self) -> str:
        return max(self.probabilities, key=self.probabilities.get)

    @property
    def top_scam_category(self) -> str:
        scams = {k: v for k, v in self.probabilities.items() if k != LEGIT}
        return max(scams, key=scams.get)


class SmsClassifier:
    def __init__(self, path: Path = MODEL_PATH) -> None:
        if not path.exists():
            raise FileNotFoundError(
                f"Model file not found at {path}. Run `python ml/train.py` from the repo root first."
            )
        bundle = joblib.load(path)
        self.pipeline = bundle["pipeline"]
        self.classes: list[str] = list(bundle["classes"])
        self.trained_at: str = bundle.get("trained_at", "")
        self.sklearn_version: str = bundle.get("sklearn_version", "")

    def predict(self, text: str) -> Prediction:
        proba = self.pipeline.predict_proba([normalize(text)])[0]
        return Prediction({cls: float(p) for cls, p in zip(self.classes, proba, strict=False)})


@lru_cache(maxsize=1)
def get_classifier() -> SmsClassifier:
    return SmsClassifier()
