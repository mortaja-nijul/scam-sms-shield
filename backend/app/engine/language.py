"""Detect whether an SMS is written in Bangla, English or Banglish."""

from __future__ import annotations

import re

from .preprocess import URL_RE

BANGLA_CHAR_RE = re.compile(r"[\u0980-\u09FF]")
LATIN_CHAR_RE = re.compile(r"[A-Za-z]")
WORD_RE = re.compile(r"[a-z]+")

# Common Romanized Bangla words. English words that happen to look the same
# ("to", "a", "na" is fine since it is rare in English SMS) are left out.
BANGLISH_WORDS = {
    "ami",
    "taka",
    "amar",
    "amake",
    "amra",
    "apni",
    "apnar",
    "apnake",
    "apnara",
    "tumi",
    "tomar",
    "tomake",
    "tui",
    "tor",
    "toke",
    "ora",
    "ki",
    "keno",
    "kothay",
    "kobe",
    "kemon",
    "ache",
    "achen",
    "achi",
    "ase",
    "ashe",
    "nai",
    "nei",
    "hobe",
    "hoye",
    "hoyeche",
    "hoise",
    "hoyechen",
    "jabe",
    "jabi",
    "jai",
    "jacchi",
    "korun",
    "koren",
    "korbo",
    "korte",
    "kore",
    "koris",
    "koro",
    "din",
    "den",
    "dao",
    "dite",
    "diye",
    "dise",
    "disi",
    "dilam",
    "bolun",
    "bolen",
    "bolo",
    "bolse",
    "bolchi",
    "pathan",
    "pathao",
    "pathiye",
    "pathaisi",
    "pathaise",
    "pathano",
    "pathale",
    "ferot",
    "ekhon",
    "ekhoni",
    "ajke",
    "aj",
    "kal",
    "kalke",
    "raat",
    "bhai",
    "vai",
    "apu",
    "dost",
    "ammu",
    "abbu",
    "bashay",
    "bari",
    "theke",
    "moddhe",
    "jonno",
    "ekta",
    "ekti",
    "ar",
    "o",
    "na",
    "naki",
    "tahole",
    "jodi",
    "kintu",
    "onek",
    "ektu",
    "khub",
    "taratari",
    "vul",
    "bhul",
    "doya",
    "plz",
    "jitechen",
    "jitese",
    "ovinondon",
    "puroskar",
    "bijoyi",
    "grahok",
    "priyo",
    "bondho",
    "jogajog",
    "sorkari",
    "vata",
    "bhata",
    "upobritti",
    "onudan",
    "pete",
    "paben",
    "nin",
    "gese",
    "geche",
    "chole",
    "gula",
    "gulo",
    "ta",
    "ti",
    "er",
    "e",
    "ke",
    "lagbe",
    "dekha",
    "ashbe",
    "ashben",
    "kora",
    "jayni",
    "ekhane",
    "okhane",
    "bachte",
    "howa",
    "hocche",
    "lagche",
    "parbo",
    "parben",
    "dekhun",
    "shune",
    "bolbo",
    "ghore",
    "bose",
    "protidin",
    "notun",
    "purono",
    "olpo",
    "masik",
    "nam",
}


def detect_language(text: str) -> str:
    """Return ``"bangla"``, ``"english"`` or ``"banglish"``."""
    bangla = len(BANGLA_CHAR_RE.findall(text))
    latin = len(LATIN_CHAR_RE.findall(text))
    if bangla == 0 and latin == 0:
        return "english"
    if bangla >= latin * 0.6:
        return "bangla"
    words = WORD_RE.findall(URL_RE.sub(" ", text).lower())
    if not words:
        return "english"
    hits = sum(1 for w in words if w in BANGLISH_WORDS and len(w) > 1 and w != "taka")
    single_hits = sum(1 for w in words if w in {"e", "o", "ta", "ti"})
    score = (hits + 0.5 * single_hits) / len(words)
    if hits >= 2 and score >= 0.18:
        return "banglish"
    return "english"


LANGUAGE_LABELS = {
    "bangla": {"en": "Bangla", "bn": "বাংলা"},
    "english": {"en": "English", "bn": "ইংরেজি"},
    "banglish": {"en": "Banglish", "bn": "বাংলিশ"},
}
