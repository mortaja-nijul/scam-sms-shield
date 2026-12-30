"""Masks personal details before a message is saved to history.

Saved history keeps enough to remind the person what the message was, but not
phone numbers, codes, account or card numbers, transaction ids, emails or the
path of a link. The host of a link is kept, because it is what makes a link
risky or safe.
"""

from __future__ import annotations

import re

_EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
_URL = re.compile(r"(?i)\b((?:https?://)?(?:[a-z0-9-]+\.)+[a-z]{2,}|\d{1,3}(?:\.\d{1,3}){3})(?::\d+)?(/[^\s]*)?")
_PHONE = re.compile(r"(?<!\d)(?:\+?(?:88|৮৮))?[0০][1১][3-9৩-৯][\d০-৯]{8}(?!\d)")
_LONG_NUMBER = re.compile(r"(?<![\d,])(?<!\d\.)[\d০-৯]{9,}(?![\d,]|\.\d)")
_CODE = re.compile(r"(?<![\d,:/])(?<!\d\.)[\d০-৯]{4,8}(?![\d,:/]|\.\d)")
_MIXED_ID = re.compile(r"\b(?=[A-Za-z0-9]*\d)(?=[A-Za-z0-9]*[A-Za-z])[A-Za-z0-9]{8,}\b")
_YEAR = re.compile(r"^(?:19|20)\d\d$")


def _url(match: re.Match) -> str:
    host = match.group(1)
    return f"{host}/[path]" if match.group(2) and len(match.group(2)) > 1 else host


def _code(match: re.Match) -> str:
    # Keep years like 2026 so dates still read naturally.
    return match.group(0) if _YEAR.match(match.group(0)) else "[code]"


def mask_message(text: str) -> str:
    text = _EMAIL.sub("[email]", text)
    text = _URL.sub(_url, text)
    text = _PHONE.sub("[phone]", text)
    text = _LONG_NUMBER.sub("[number]", text)
    text = _MIXED_ID.sub("[id]", text)
    text = _CODE.sub(_code, text)
    return text
