"""End-to-end tests for the /api/v1/health and /api/v1/analyze endpoints.

The messages here are written fresh for the tests and are not copied from
the training data, so they check that the engine generalizes.
"""

import pytest


def test_health_reports_model_and_privacy(client):
    body = client.get("/api/v1/health").json()
    assert body["status"] == "ok"
    assert body["model"]["loaded"] is True
    assert set(body["model"]["labels"]) == {"legitimate", "promotional", "suspicious", "scam"}
    assert 0 < body["model"]["scam_threshold"] < 1
    assert body["stores_message_text"] is False
    assert body["llm"]["enabled"] is False


# --- Genuine messages must stay SAFE ---------------------------------------


@pytest.mark.parametrize(
    "message",
    [
        "Your bKash verification code is 731904. Never share this code with anyone. bKash will never ask for your PIN or verification code.",
        "আপনার নগদ ওটিপি ৪৪১২০৯। কোডটি কারো সাথে শেয়ার করবেন না।",
        "209833 is your Rocket OTP. Do not share it with anyone.",
    ],
)
def test_genuine_otp_sms_is_safe(analyze, message):
    result = analyze(message)
    assert result["verdict"] == "SAFE"
    assert result["risk_score"] < 35
    assert result["category"]["id"] == "legitimate"
    assert result["highlights"] == []
    assert result["confidence"]["level"] in {"high", "medium"}


def test_genuine_bkash_cash_in_is_safe(analyze):
    result = analyze(
        "Cash In Tk 3,500.00 from 01711111111 successful. Fee Tk 0.00. Balance Tk 8,210.40. "
        "TrxID 9KD72HSL0P at 28/12/2026 19:42"
    )
    assert result["verdict"] == "SAFE"
    assert any(r["id"] == "safe_transaction_receipt" for r in result["reasons"])


@pytest.mark.parametrize(
    "message",
    [
        "Ami bus e uthsi, 30 minute e pouche jabo.",
        "Can we move tomorrow's lab to 2pm? I have a viva at 11.",
        "আজ রাতে বাসায় ফিরতে দেরি হবে, তোমরা খেয়ে নিও।",
    ],
)
def test_safe_personal_chat(analyze, message):
    result = analyze(message)
    assert result["verdict"] == "SAFE"


# --- Scams must be caught ----------------------------------------------------


def test_fake_prize_sms(analyze):
    result = analyze(
        "CONGRATULATIONS!! Your Nagad number won Tk 75,000 in our New Year lucky draw. "
        "Send Tk 500 processing fee to 01987654321 to claim your prize."
    )
    assert result["verdict"] == "SCAM"
    assert result["risk_score"] >= 65
    assert result["category"]["id"] == "fake_prize"
    fired = {r["id"] for r in result["reasons"]}
    assert {"prize_lottery", "advance_fee"} <= fired
    assert any("CONGRATULATIONS" in h["text"] for h in result["highlights"])


def test_banglish_otp_scam(analyze):
    result = analyze(
        "Bhai ami Rocket theke bolchi, apnar account e problem. Mobile e jei 6 digit code gese oita amake bolen, ekhoni."
    )
    assert result["language"]["id"] == "banglish"
    assert result["verdict"] == "SCAM"
    assert result["category"]["id"] == "otp_theft"
    assert any(r["id"] == "otp_request" for r in result["reasons"])


def test_bangla_otp_scam(analyze):
    result = analyze("আমি বিকাশ কাস্টমার কেয়ার থেকে বলছি। আপনার একাউন্ট চালু রাখতে ফোনে আসা কোডটি এখনই বলুন।")
    assert result["language"]["id"] == "bangla"
    assert result["verdict"] == "SCAM"
    assert result["category"]["id"] == "otp_theft"


def test_phishing_url(analyze):
    message = (
        "Dear customer, your DBBL account is on hold. Login to restore access: http://dbbl-verify-login.xyz/secure"
    )
    result = analyze(message)
    assert result["verdict"] == "SCAM"
    assert any(r["id"].startswith("link_") for r in result["reasons"])
    url_spans = [h for h in result["highlights"] if h["reason_id"].startswith("link_")]
    assert url_spans and "dbbl-verify-login.xyz" in url_spans[0]["text"]


def test_lookalike_domain_is_not_trusted(analyze):
    result = analyze("Get Tk 500 cashback now: https://bkash.com.cashback-offer.online/claim")
    assert result["verdict"] != "SAFE"
    assert any(r["id"] == "link_lookalike" for r in result["reasons"])


def test_wrong_transfer_trick(analyze):
    result = analyze(
        "Assalamualaikum, ami vul kore apnar bKash e 2,000 taka pathiye felsi. Plz 01611223344 number e ferot den."
    )
    assert result["verdict"] == "SCAM"
    assert result["category"]["id"] == "wrong_transfer"


def test_fake_government_stipend(analyze):
    result = analyze("শিক্ষা মন্ত্রণালয়: তোমার উপবৃত্তির ৮,০০০ টাকা আটকে আছে। ছাড় করাতে ২০০ টাকা ফি পাঠাও 01300000123 নম্বরে।")
    assert result["verdict"] == "SCAM"
    assert result["category"]["id"] == "govt_aid"


def test_fake_app_apk(analyze):
    result = analyze("Nagad er notun app install korun, 300 tk bonus: nagad-update.site/nagad.apk")
    assert result["verdict"] == "SCAM"
    assert result["category"]["id"] == "malicious_link"


# --- Response shape and explanations ----------------------------------------


def test_reasons_are_bilingual_and_highlights_match_text(analyze):
    message = "URGENT: your bKash account will be blocked within 30 minutes. Call 01812345678 now."
    result = analyze(message)
    assert 0 <= result["risk_score"] <= 100
    for reason in result["reasons"]:
        assert reason["title"]["en"] and reason["title"]["bn"]
        assert reason["explanation"]["en"] and reason["explanation"]["bn"]
    for span in result["highlights"]:
        assert message[span["start"] : span["end"]] == span["text"]
    numbers = [h["number"] for h in result["helplines"]]
    assert "16247" in numbers and "16236" in numbers and "999" in numbers
    assert result["advice"]["en"] and result["advice"]["bn"]


def test_privacy_note_present(analyze):
    result = analyze("Hello")
    assert "not stored" in result["privacy"]["en"]


# --- Validation and CORS -----------------------------------------------------


def test_empty_message_rejected(client):
    response = client.post("/api/v1/analyze", json={"message": "   "})
    assert response.status_code == 422
    error = response.json()["error"]
    assert error["code"] == "validation_error" and error["details"][0]["field"] == "message"
    assert "   " not in response.text.replace('"message":', "")  # the text is not echoed back
    assert client.post("/api/v1/analyze", json={}).status_code == 422


def test_too_long_message_rejected(client):
    assert client.post("/api/v1/analyze", json={"message": "a" * 2001}).status_code == 422


def test_cors_allows_the_site_its_previews_and_localhost(client):
    for origin in (
        "https://scam-sms-shield.vercel.app",
        "https://scam-sms-shield-git-main-nijul.vercel.app",
        "https://scam-sms-shield-v2.vercel.app",
        "https://scam-sms-shield-v2-git-v2-nijul.vercel.app",
        "https://scam-sms-shield-v2-a1b2c3d4e-nijul.vercel.app",
        "http://localhost:3000",
    ):
        response = client.options(
            "/api/v1/analyze", headers={"Origin": origin, "Access-Control-Request-Method": "POST"}
        )
        assert response.headers.get("access-control-allow-origin") == origin


def test_cors_blocks_unknown_origins(client):
    for origin in (
        "https://evil.example.com",
        "https://evil.vercel.app",  # someone else's Vercel site
        "https://scam-sms-shield-v2-copy.vercel.app",  # a look-alike outside the team
        "https://scam-sms-shield-copy.vercel.app",
        "https://scam-sms-shield.vercel.app.evil.com",
        "https://scam-sms-shield-v2.vercel.app.evil.com",
    ):
        response = client.options(
            "/api/v1/analyze", headers={"Origin": origin, "Access-Control-Request-Method": "POST"}
        )
        assert "access-control-allow-origin" not in response.headers, origin


def test_api_answers_carry_security_headers(client):
    response = client.get("/api/v1/health")
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["x-frame-options"] == "DENY"
    assert response.headers["referrer-policy"] == "no-referrer"
    assert response.headers["cache-control"] == "no-store"
    assert response.headers["content-security-policy"].startswith("default-src 'none'")


def test_docs_page_keeps_working_with_the_headers(client):
    response = client.get("/docs")
    assert response.status_code == 200
    assert response.headers["x-content-type-options"] == "nosniff"
    assert "content-security-policy" not in response.headers  # the docs page loads its own scripts


def test_root_links_to_docs(client):
    body = client.get("/").json()
    assert body["docs"] == "/docs" and body["openapi"] == "/openapi.json"
    assert client.get("/docs").status_code == 200
    assert "/api/v1/analyze" in client.get("/openapi.json").json()["paths"]


# --- Version 2 additions -----------------------------------------------------


def test_prompt_example_is_a_scam_with_reasons(analyze):
    result = analyze(
        "Congratulations! Apni 50,000 taka bKash prize jitsechen. Claim korte ei link e jan: example-suspicious-link.com"
    )
    assert result["verdict"] == "SCAM"
    assert result["category"]["id"] == "fake_prize"
    fired = {r["id"] for r in result["reasons"]}
    assert "prize_lottery" in fired and any(i.startswith("link_") for i in fired)
    assert [link["url"] for link in result["links"]] == ["example-suspicious-link.com"]
    assert result["links"][0]["official"] is False
    assert "not a guarantee" in result["disclaimer"]["en"]


def test_unsolicited_offer_is_suspicious_not_scam(analyze):
    result = analyze("Instant loan up to Tk 50,000 without documents. WhatsApp 01711111111 for details.")
    assert result["verdict"] == "SUSPICIOUS"
    assert result["layers"]["ml"]["label"] == "suspicious"


def test_promotional_offer_is_safe(analyze):
    result = analyze("Robi: get 30GB internet for 30 days at Tk 399. Dial *121# to buy.")
    assert result["verdict"] == "SAFE"
    assert result["category"]["id"] in {"promotional", "legitimate"}


def test_official_link_is_listed_and_trusted(analyze):
    result = analyze("Get Tk 50 cashback on your next payment. Details: https://www.bkash.com/offers")
    assert result["verdict"] == "SAFE"
    assert result["links"] and result["links"][0]["official"] is True


def test_language_can_be_set_by_hand(analyze):
    assert analyze("Kal dekha hobe", language="english")["language"]["id"] == "english"


def test_unknown_language_is_rejected(client):
    response = client.post("/api/v1/analyze", json={"message": "hi", "language": "hindi"})
    assert response.status_code == 422


def test_unknown_route_uses_the_error_shape(client):
    response = client.get("/api/v1/nothing-here")
    assert response.status_code == 404
    assert response.json()["error"]["code"] == "not_found"


def test_access_log_has_no_message_text(client, caplog):
    secret = "my-unique-test-message-4471"
    with caplog.at_level("INFO", logger="scam_sms_shield.requests"):
        client.post("/api/v1/analyze", json={"message": secret})
    assert "POST /api/v1/analyze 200" in caplog.text
    assert secret not in caplog.text


def test_origin_settings_read_from_the_environment(monkeypatch):
    from app.core import config

    monkeypatch.setenv("ALLOWED_ORIGIN_REGEX", "")
    monkeypatch.setenv("TRUST_PROXY_HEADERS", "yes")
    loaded = config.load_settings()
    assert loaded.allowed_origin_regex is None and loaded.trust_proxy_headers is True

    monkeypatch.delenv("ALLOWED_ORIGIN_REGEX")
    monkeypatch.setenv("TRUST_PROXY_HEADERS", "0")
    loaded = config.load_settings()
    assert loaded.allowed_origin_regex == config.VERCEL_ORIGIN_REGEX and loaded.trust_proxy_headers is False
