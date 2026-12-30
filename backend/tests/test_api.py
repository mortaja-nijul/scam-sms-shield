"""End-to-end tests for the /health and /analyze endpoints.

The messages here are written fresh for the tests and are not copied from
the training data, so they check that the engine generalizes.
"""

import pytest


def test_health_reports_model_and_privacy(client):
    body = client.get("/health").json()
    assert body["status"] == "ok"
    assert body["model"]["loaded"] is True
    assert "legitimate" in body["model"]["classes"]
    assert body["stores_messages"] is False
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
    assert result["verdict"] == "HIGH RISK SCAM"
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
    assert result["verdict"] == "HIGH RISK SCAM"
    assert result["category"]["id"] == "otp_theft"
    assert any(r["id"] == "otp_request" for r in result["reasons"])


def test_bangla_otp_scam(analyze):
    result = analyze("আমি বিকাশ কাস্টমার কেয়ার থেকে বলছি। আপনার একাউন্ট চালু রাখতে ফোনে আসা কোডটি এখনই বলুন।")
    assert result["language"]["id"] == "bangla"
    assert result["verdict"] == "HIGH RISK SCAM"
    assert result["category"]["id"] == "otp_theft"


def test_phishing_url(analyze):
    message = (
        "Dear customer, your DBBL account is on hold. Login to restore access: http://dbbl-verify-login.xyz/secure"
    )
    result = analyze(message)
    assert result["verdict"] == "HIGH RISK SCAM"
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
    assert result["verdict"] == "HIGH RISK SCAM"
    assert result["category"]["id"] == "wrong_transfer"


def test_fake_government_stipend(analyze):
    result = analyze("শিক্ষা মন্ত্রণালয়: তোমার উপবৃত্তির ৮,০০০ টাকা আটকে আছে। ছাড় করাতে ২০০ টাকা ফি পাঠাও 01300000123 নম্বরে।")
    assert result["verdict"] == "HIGH RISK SCAM"
    assert result["category"]["id"] == "govt_aid"


def test_fake_app_apk(analyze):
    result = analyze("Nagad er notun app install korun, 300 tk bonus: nagad-update.site/nagad.apk")
    assert result["verdict"] == "HIGH RISK SCAM"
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
    assert client.post("/analyze", json={"message": "   "}).status_code == 422
    assert client.post("/analyze", json={}).status_code == 422


def test_too_long_message_rejected(client):
    assert client.post("/analyze", json={"message": "a" * 2001}).status_code == 422


def test_cors_allows_vercel_and_localhost(client):
    for origin in ("https://scam-sms-shield.vercel.app", "http://localhost:5173"):
        response = client.options("/analyze", headers={"Origin": origin, "Access-Control-Request-Method": "POST"})
        assert response.headers.get("access-control-allow-origin") == origin


def test_cors_blocks_unknown_origin(client):
    response = client.options(
        "/analyze", headers={"Origin": "https://evil.example.com", "Access-Control-Request-Method": "POST"}
    )
    assert "access-control-allow-origin" not in response.headers


def test_root_links_to_docs(client):
    body = client.get("/").json()
    assert body["docs"] == "/docs" and body["openapi"] == "/openapi.json"
    assert client.get("/docs").status_code == 200
    assert "/analyze" in client.get("/openapi.json").json()["paths"]
