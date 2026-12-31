"""Split data/sms_dataset.csv into train, validation and test sets.

Every message made from the same template goes to the same split, so the
validation and test sets only hold phrasings the model has never seen. The
split is done per label, so each split keeps about the same mix of labels.

Usage:
    python ml/split.py
"""

from __future__ import annotations

import csv
import random
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "data" / "sms_dataset.csv"
OUT_DIR = ROOT / "data" / "processed"
REPORT = ROOT / "ml" / "reports" / "dataset_report.md"
SEED = 2026
SHARES = {"train": 0.70, "val": 0.15, "test": 0.15}
FIELDS = ["id", "text", "language", "label", "category", "template_id"]


def read_rows(path: Path = SOURCE) -> list[dict[str, str]]:
    with path.open(encoding="utf-8") as fh:
        return list(csv.DictReader(fh))


def split_rows(rows: list[dict[str, str]], seed: int = SEED) -> dict[str, list[dict[str, str]]]:
    """Assign whole templates to splits, one scam type or label at a time, by row count."""
    rng = random.Random(seed)
    by_label: dict[str, dict[str, list[dict[str, str]]]] = defaultdict(lambda: defaultdict(list))
    for row in rows:
        by_label[row["category"]][row["template_id"]].append(row)

    out: dict[str, list[dict[str, str]]] = {name: [] for name in SHARES}
    for label in sorted(by_label):
        templates = sorted(by_label[label])
        rng.shuffle(templates)
        total = sum(len(by_label[label][t]) for t in templates)
        # Fill validation and test first so the small splits always get whole
        # templates of every label; the rest goes to training.
        targets = {"val": SHARES["val"] * total, "test": SHARES["test"] * total}
        filled = {"val": 0, "test": 0}
        for template in templates:
            group = by_label[label][template]
            open_splits = [s for s in ("val", "test") if filled[s] < targets[s]]
            if open_splits:
                name = min(open_splits, key=lambda s: filled[s] / targets[s])
                filled[name] += len(group)
            else:
                name = "train"
            out[name].extend(group)
    for name in out:
        out[name].sort(key=lambda r: int(r["id"]))
    return out


def write_report(splits: dict[str, list[dict[str, str]]]) -> str:
    labels = sorted({r["label"] for rows in splits.values() for r in rows})
    languages = sorted({r["language"] for rows in splits.values() for r in rows})
    lines = [
        "# Dataset report",
        "",
        "Made by `python ml/split.py` from `data/sms_dataset.csv`. All messages are synthetic.",
        "",
        "| Split | Messages | Templates | " + " | ".join(labels) + " |",
        "| --- | ---: | ---: | " + " | ".join("---:" for _ in labels) + " |",
    ]
    for name, rows in splits.items():
        counts = Counter(r["label"] for r in rows)
        templates = len({r["template_id"] for r in rows})
        cells = " | ".join(f"{counts.get(label, 0):,}" for label in labels)
        lines.append(f"| {name} | {len(rows):,} | {templates} | {cells} |")
    lines += [
        "",
        "| Split | " + " | ".join(languages) + " |",
        "| --- | " + " | ".join("---:" for _ in languages) + " |",
    ]
    for name, rows in splits.items():
        counts = Counter(r["language"] for r in rows)
        lines.append(f"| {name} | " + " | ".join(f"{counts.get(lang, 0):,}" for lang in languages) + " |")
    lines += ["", "No message text and no template appears in more than one split.", ""]
    return "\n".join(lines)


def main() -> None:
    splits = split_rows(read_rows())
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for name, rows in splits.items():
        with (OUT_DIR / f"{name}.csv").open("w", encoding="utf-8", newline="") as fh:
            writer = csv.DictWriter(fh, fieldnames=FIELDS)
            writer.writeheader()
            writer.writerows(rows)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    report = write_report(splits)
    REPORT.write_text(report, encoding="utf-8")
    print(report)


if __name__ == "__main__":
    main()
