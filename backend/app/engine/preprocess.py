"""Text normalization shared by training and inference.

The same function must run before the TF-IDF vectorizers at train time and
at request time, so it lives here and nowhere else.
"""

from __future__ import annotations

import re
import unicodedata

BN_TO_ASCII_DIGITS = str.maketrans("০১২৩৪৫৬৭৮৯", "0123456789")

URL_RE = re.compile(
    r"(?:https?://|www\.)\S+"
    r"|\b(?:\d{1,3}\.){3}\d{1,3}(?:/\S*)?"
    r"|\b[a-z0-9][a-z0-9-]*(?:\.[a-z0-9-]+)*\.(?:com|net|org|xyz|top|online|site|info|live|click|link|bd|me|io|cc|gy|ly|gd|at|co|app|in|shop)(?:/\S*)?",
    re.IGNORECASE,
)
PHONE_RE = re.compile(r"(?<!\d)(?:\+?88)?01[3-9]\d{2}[-\s]?\d{6}(?!\d)")
SHORT_CODE_RE = re.compile(r"(?<!\d)16\d{3}(?!\d)")
MONEY_RE = re.compile(r"(?<![\w.])\d{1,3}(?:,\d{2,3})+(?:\.\d+)?(?!\d)|(?<![\w.])\d+(?:\.\d+)?(?!\d)")
SPACE_RE = re.compile(r"\s+")


def to_ascii_digits(text: str) -> str:
    return text.translate(BN_TO_ASCII_DIGITS)


def normalize(text: str) -> str:
    """Return a cleaned copy of ``text`` for the ML classifier.

    Links, phone numbers and amounts are replaced by placeholder tokens so the
    model learns the shape of a message, not the exact numbers in it. The
    domain words of a link are kept, because names like "bkash-offer" or
    "apk" carry signal.
    """
    text = unicodedata.normalize("NFC", text or "")
    text = to_ascii_digits(text)

    def _url(match: re.Match[str]) -> str:
        raw = match.group(0).lower()
        words = " ".join(w for w in re.split(r"[^a-z]+", raw) if len(w) > 1 and w not in {"http", "https", "www"})
        return f" urltoken {words} "

    text = URL_RE.sub(_url, text)
    text = PHONE_RE.sub(" phonetoken ", text)
    text = SHORT_CODE_RE.sub(" shortcodetoken ", text)
    text = MONEY_RE.sub(" numtoken ", text)
    text = text.lower()
    return SPACE_RE.sub(" ", text).strip()
