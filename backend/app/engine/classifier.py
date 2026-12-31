"""Layer 1: the trained text classifier (version 2 model).

The model file holds two models made by `ml/train.py` and exported to JSON by
`ml/export_model.py`, so the API runs them without scikit-learn:

* ``label_model`` gives probabilities for legitimate, promotional,
  suspicious and scam;
* ``type_model`` names the most likely kind of scam.

Both models take the text cleaned by `preprocess.normalize`.
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from .linear_model import LinearTextModel, load_bundle
from .preprocess import normalize

MODEL_PATH = Path(__file__).resolve().parents[2] / "models" / "sms_model_v2.json"
LEGIT = "legitimate"
PROMO = "promotional"
SUSPICIOUS = "suspicious"
SCAM = "scam"
SAFE_LABELS = (LEGIT, PROMO)


@dataclass
class Prediction:
    probabilities: dict[str, float]
    scam_types: dict[str, float]
    threshold: float

    @property
    def scam_probability(self) -> float:
        return self.probabilities.get(SCAM, 0.0)

    @property
    def suspicious_probability(self) -> float:
        return self.probabilities.get(SUSPICIOUS, 0.0)

    @property
    def safe_probability(self) -> float:
        return sum(self.probabilities.get(label, 0.0) for label in SAFE_LABELS)

    @property
    def says_scam(self) -> bool:
        return self.scam_probability >= self.threshold

    @property
    def top_label(self) -> str:
        if self.says_scam:
            return SCAM
        best = max(self.probabilities, key=self.probabilities.get)
        return SUSPICIOUS if best == SCAM else best

    @property
    def top_safe_label(self) -> str:
        return max(SAFE_LABELS, key=lambda label: self.probabilities.get(label, 0.0))

    @property
    def top_scam_type(self) -> str:
        return max(self.scam_types, key=self.scam_types.get)


class SmsClassifier:
    def __init__(self, path: Path = MODEL_PATH) -> None:
        if not path.exists():
            raise FileNotFoundError(
                f"Model file not found at {path}. Run `python ml/train.py` and `python ml/export_model.py` from the repo root first."
            )
        bundle = load_bundle(path)
        self.label_model = LinearTextModel(bundle["label_model"])
        self.type_model = LinearTextModel(bundle["type_model"])
        self.threshold: float = float(bundle["scam_threshold"])
        self.model_name: str = bundle.get("model_name", "")
        self.setting: str = bundle.get("setting", "")
        self.trained_at: str = bundle.get("trained_at", "")
        self.sklearn_version: str = bundle.get("sklearn_version", "")
        self.classes: list[str] = self.label_model.classes
        self.scam_types: list[str] = self.type_model.classes

    def predict(self, text: str) -> Prediction:
        clean = normalize(text)
        labels = self.label_model.predict_proba(clean)
        types = self.type_model.predict_proba(clean)
        return Prediction(
            probabilities={c: float(p) for c, p in zip(self.classes, labels, strict=True)},
            scam_types={c: float(p) for c, p in zip(self.scam_types, types, strict=True)},
            threshold=self.threshold,
        )


@lru_cache(maxsize=1)
def get_classifier() -> SmsClassifier:
    return SmsClassifier()
