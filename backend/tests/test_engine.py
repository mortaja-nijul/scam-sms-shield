"""Unit tests for the language detector, rule engine, links and LLM layer."""

import pytest
from app.core.config import Settings
from app.engine import llm as llm_module
from app.engine.analyzer import analyze
from app.engine.language import detect_language
from app.engine.preprocess import normalize
from app.engine.rules import analyze_links, run_rules


@pytest.mark.parametrize(
    "text,expected",
    [
        ("আপনার একাউন্ট ব্লক হয়ে যাবে", "bangla"),
        ("Your account will be suspended today", "english"),
        ("Apnar account ta ajke bondho hoye jabe, ekhoni call korun", "banglish"),
        ("Kal ki class ache?", "banglish"),
    ],
)
def test_language_detection(text, expected):
    assert detect_language(text) == expected


def test_normalize_masks_numbers_and_keeps_link_words():
    out = normalize("Send ৫০০ tk to 01812345678 at bit.ly/bkash-gift")
    assert "phonetoken" in out and "numtoken" in out
    assert "urltoken" in out and "bkash" in out and "gift" in out


def test_normalize_joins_banglish_spellings():
    assert normalize("Apner acount block hoise, ekhuni call krn plz") == normalize(
        "apnar account block hoyeche, ekhoni call korun please"
    )
    # Only whole words change: "vai" becomes "bhai", but "vaiting" stays.
    assert normalize("vai vaiting") == "bhai vaiting"


def test_warning_is_not_a_request():
    # "Never share your PIN" must not trigger the OTP rule.
    result = run_rules("bKash never asks for your PIN. Never share your PIN or OTP with anyone.")
    assert not any(h.rule.id == "otp_request" for h in result.hits)
    assert "never_share_warning" in result.safe_signals


def test_request_for_code_fires():
    result = run_rules("Please send me the OTP you just received")
    assert any(h.rule.id == "otp_request" for h in result.hits)


@pytest.mark.parametrize(
    "text",
    [
        "Can you share the code for the lab assignment? The python one.",
        "Bhai project er source code ta pathao, kal dekhbo.",
        "Please send me the wifi password, guests are here.",
    ],
)
def test_program_code_and_wifi_password_are_not_secrets(text):
    result = run_rules(text)
    assert not any(h.rule.id == "otp_request" for h in result.hits)


@pytest.mark.parametrize(
    "text",
    [
        "Congratulations on your result! Treat when?",
        "সরকারি ছুটির কারণে আগামীকাল অফিস বন্ধ থাকবে।",
    ],
)
def test_a_story_with_nothing_asked_stays_safe(text):
    result = analyze(text, Settings(), use_llm=False)
    assert result["verdict"] == "SAFE"


def test_a_mistake_story_with_nothing_asked_is_never_a_scam():
    # The version 2 model was not trained on this kind of apology, so it may
    # call it Suspicious; with nothing asked, the rules keep it from Scam.
    result = analyze("Sorry vul kore tor number e msg chole gese, ignore kor.", Settings(), use_llm=False)
    assert result["verdict"] != "SCAM"


@pytest.mark.parametrize(
    "text",
    [
        "1000 tk invest korle protidin 300 tk lav, 1 mase 10 gun. Join korun ekhoni.",
        "You are selected for the job. Pay Tk 2,000 joining fee to 01700000001 to confirm.",
        "Customs needs Tk 15,000 clearance charge for your gift parcel, send it to 01700000002.",
    ],
)
def test_new_scam_types_are_flagged(text):
    result = analyze(text, Settings(), use_llm=False)
    assert result["verdict"] != "SAFE"


def test_brand_name_pathao_is_not_banglish_send():
    result = run_rules("Use 551200 as your Pathao login code. Do not share this code with anyone.")
    assert not any(h.rule.id == "otp_request" for h in result.hits)


@pytest.mark.parametrize(
    "url,kind",
    [
        ("bit.ly/x9Kq2", "shortener"),
        ("http://45.67.12.9/login", "ip"),
        ("bkash-reward.com/claim", "lookalike"),
        ("free-offer.xyz/now", "cheap_tld"),
        ("files.example.com/app.apk", "apk"),
    ],
)
def test_link_kinds(url, kind):
    findings, official = analyze_links(f"Open {url} today")
    assert official == []
    assert findings and findings[0].kind == kind


def test_official_links_are_trusted():
    findings, official = analyze_links("Details at https://www.bkash.com and https://nagad.com.bd")
    assert findings == []
    assert len(official) == 2


def test_llm_layer_blends_when_enabled(monkeypatch):
    settings = Settings(llm_provider="openai", openai_api_key="test-key")

    def fake_call(_settings, _model, _text):
        return '{"risk": 90, "category": "otp_theft", "explanation_en": "Asks for a code.", "explanation_bn": "কোড চাওয়া হয়েছে।"}'

    monkeypatch.setitem(llm_module.PROVIDERS, "openai", (fake_call, "openai_api_key"))
    result = analyze("Please send me the OTP you just received", settings)
    assert result["layers"]["llm"]["used"] is True
    assert result["layers"]["llm"]["category"] == "otp_theft"
    assert result["verdict"] == "SCAM"


def test_llm_failure_falls_back(monkeypatch):
    settings = Settings(llm_provider="gemini", gemini_api_key="test-key")

    def broken_call(*_args):
        raise RuntimeError("network down")

    monkeypatch.setitem(llm_module.PROVIDERS, "gemini", (broken_call, "gemini_api_key"))
    result = analyze("Kal dekha hobe", settings)
    assert result["layers"]["llm"]["used"] is False
    assert result["verdict"] == "SAFE"


def test_llm_needs_a_model(monkeypatch):
    monkeypatch.setattr(llm_module, "DEFAULT_MODELS", {})
    status = llm_module.llm_status(Settings(llm_provider="openai", openai_api_key="k"))
    assert status["enabled"] is False
    assert "LLM_MODEL" in status["error"]
