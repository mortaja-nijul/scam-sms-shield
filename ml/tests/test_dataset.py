"""Checks on the dataset and the train / validation / test split."""

import csv
import re
import sys
from collections import Counter
from pathlib import Path

import pytest

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "ml"))

import build_dataset  # noqa: E402
import split  # noqa: E402

LABELS = {"scam", "suspicious", "promotional", "legitimate"}
SCAM_TYPES = {"fake_prize", "otp_theft", "wrong_transfer", "account_block", "malicious_link", "govt_aid"}


@pytest.fixture(scope="module")
def rows():
    return split.read_rows()


@pytest.fixture(scope="module")
def splits(rows):
    return split.split_rows(rows)


def test_labels_and_types_are_known(rows):
    assert {r["label"] for r in rows} == LABELS
    for r in rows:
        if r["label"] == "scam":
            assert r["category"] in SCAM_TYPES
        else:
            assert r["category"] == r["label"]


def test_no_duplicate_messages(rows):
    counts = Counter(r["text"] for r in rows)
    assert max(counts.values()) == 1


def test_only_dummy_phone_numbers(rows):
    phone = re.compile(r"(?<!\d)01[3-9]\d{8}(?!\d)")
    numbers = {n for r in rows for n in phone.findall(r["text"])}
    assert numbers, "the dataset should contain phone numbers to learn from"
    # Only the fixed list of made-up numbers in build_dataset.py may appear.
    assert numbers <= set(build_dataset.DUMMY_NUMBERS)


def test_splits_share_no_template_or_text(splits):
    seen_templates: dict[str, str] = {}
    seen_texts: dict[str, str] = {}
    for name, part in splits.items():
        for r in part:
            assert seen_templates.setdefault(r["template_id"], name) == name, r["template_id"]
            assert seen_texts.setdefault(r["text"], name) == name


def test_every_split_has_every_label_and_scam_type(splits):
    for name, part in splits.items():
        assert {r["label"] for r in part} == LABELS, name
        assert {r["category"] for r in part} >= SCAM_TYPES, name


def test_split_sizes_are_close_to_70_15_15(rows, splits):
    total = len(rows)
    assert 0.62 <= len(splits["train"]) / total <= 0.75
    for name in ("val", "test"):
        assert 0.12 <= len(splits[name]) / total <= 0.20


def test_written_splits_match_the_code(splits):
    for name, part in splits.items():
        with (ROOT / "data" / "processed" / f"{name}.csv").open(encoding="utf-8") as fh:
            written = [r["id"] for r in csv.DictReader(fh)]
        assert written == [r["id"] for r in part], f"run python ml/split.py to refresh data/processed/{name}.csv"
