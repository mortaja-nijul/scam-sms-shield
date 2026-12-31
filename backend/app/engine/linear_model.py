"""A small, dependency-free reader for the exported TF-IDF + logistic regression model.

`ml/export_model.py` writes the trained scikit-learn pipelines as JSON. This
module turns a message into the same TF-IDF features scikit-learn would build
and applies the same softmax, using only the standard library. That keeps the
deployed API small, so a fresh server starts in about a second instead of
installing NumPy, SciPy and scikit-learn first.

The feature code follows scikit-learn's `TfidfVectorizer` for the options the
project uses: lowercase text, word n-grams from a token pattern, `char_wb`
n-grams, sublinear term frequency, IDF weights and L2 normalisation.
`backend/tests/test_model_export.py` checks the two give the same results.
"""

from __future__ import annotations

import json
import math
import re
from collections import Counter
from pathlib import Path
from typing import Any

FORMAT = "sms-shield-linear-v1"
_WHITE_SPACES = re.compile(r"\s\s+")


class TfidfBlock:
    """One fitted vectorizer: its vocabulary, IDF weights and analyzer options."""

    def __init__(self, spec: dict[str, Any], offset: int) -> None:
        self.analyzer: str = spec["analyzer"]
        self.lowercase: bool = spec["lowercase"]
        self.min_n, self.max_n = (int(n) for n in spec["ngram_range"])
        self.sublinear_tf: bool = spec["sublinear_tf"]
        self.idf: list[float] = spec["idf"]
        self.index: dict[str, int] = {term: i for i, term in enumerate(spec["terms"])}
        self.offset = offset
        self.token_re = re.compile(spec["token_pattern"]) if self.analyzer == "word" else None

    def __len__(self) -> int:
        return len(self.idf)

    def _word_ngrams(self, text: str) -> list[str]:
        assert self.token_re is not None
        tokens = self.token_re.findall(text)
        grams: list[str] = []
        for n in range(self.min_n, self.max_n + 1):
            if n == 1:
                grams.extend(tokens)
                continue
            for i in range(len(tokens) - n + 1):
                grams.append(" ".join(tokens[i : i + n]))
        return grams

    def _char_wb_ngrams(self, text: str) -> list[str]:
        text = _WHITE_SPACES.sub(" ", text)
        grams: list[str] = []
        for word in text.split():
            word = f" {word} "
            length = len(word)
            for n in range(self.min_n, self.max_n + 1):
                offset = 0
                grams.append(word[offset : offset + n])
                while offset + n < length:
                    offset += 1
                    grams.append(word[offset : offset + n])
                if offset == 0:  # the word is shorter than n
                    break
        return grams

    def features(self, text: str) -> dict[int, float]:
        """Return the L2-normalised TF-IDF vector as {column: value}."""
        if self.lowercase:
            text = text.lower()
        grams = self._word_ngrams(text) if self.analyzer == "word" else self._char_wb_ngrams(text)
        counts = Counter(i for i in (self.index.get(g) for g in grams) if i is not None)
        values: dict[int, float] = {}
        for i, count in counts.items():
            tf = 1.0 + math.log(count) if self.sublinear_tf else float(count)
            values[i] = tf * self.idf[i]
        norm = math.sqrt(sum(v * v for v in values.values()))
        if norm == 0.0:
            return {}
        return {self.offset + i: v / norm for i, v in values.items()}


class LinearTextModel:
    """TF-IDF features followed by multinomial logistic regression."""

    def __init__(self, spec: dict[str, Any]) -> None:
        self.blocks: list[TfidfBlock] = []
        offset = 0
        for block_spec in spec["features"]:
            block = TfidfBlock(block_spec, offset)
            self.blocks.append(block)
            offset += len(block)
        self.classes: list[str] = list(spec["classes"])
        self.coef: list[list[float]] = spec["coef"]
        self.intercept: list[float] = spec["intercept"]
        if any(len(row) != offset for row in self.coef):
            raise ValueError("The model's weights do not match its features")

    def predict_proba(self, text: str) -> list[float]:
        features: dict[int, float] = {}
        for block in self.blocks:
            features.update(block.features(text))
        scores = [
            bias + sum(row[i] * value for i, value in features.items())
            for row, bias in zip(self.coef, self.intercept, strict=True)
        ]
        top = max(scores)
        exps = [math.exp(s - top) for s in scores]
        total = sum(exps)
        return [e / total for e in exps]


def load_bundle(path: Path) -> dict[str, Any]:
    data = json.loads(path.read_text(encoding="utf-8"))
    if data.get("format") != FORMAT:
        raise ValueError(f"{path.name} is not a {FORMAT} model file")
    return data
