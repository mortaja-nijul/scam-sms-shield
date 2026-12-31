"""Tests for saved history, statistics and masking."""

import uuid

import pytest
from app.services.masking import mask_message

SCAM = "URGENT: your bKash account will be blocked. Send the OTP 482910 to 01812345678 now: http://bkash-kyc.xyz/login"
SAFE = "Your bKash verification code is 731904. Never share this code with anyone."


@pytest.fixture
def client_id() -> str:
    return f"test-{uuid.uuid4()}"


def scan(client, client_id, message, **extra):
    body = {"message": message, "save": True, **extra}
    response = client.post("/api/v1/analyze", json=body, headers={"X-Client-Id": client_id})
    assert response.status_code == 200, response.text
    return response.json()


def history(client, client_id, **params):
    response = client.get("/api/v1/history", params=params, headers={"X-Client-Id": client_id})
    assert response.status_code == 200, response.text
    return response.json()


def test_a_scan_is_saved_with_masked_text(client, client_id):
    result = scan(client, client_id, SCAM)
    assert result["saved"] is True and result["scan_id"]
    assert "masked was saved to your history" in result["privacy"]["en"]

    page = history(client, client_id)
    assert page["total"] == 1
    item = page["items"][0]
    assert item["id"] == result["scan_id"]
    assert item["verdict"] == result["verdict"] == "SCAM"
    assert "01812345678" not in item["masked_text"] and "[phone]" in item["masked_text"]
    assert "482910" not in item["masked_text"] and "[code]" in item["masked_text"]
    assert "/login" not in item["masked_text"] and "bkash-kyc.xyz" in item["masked_text"]
    assert {r["id"] for r in item["reasons"]} == {r["id"] for r in result["reasons"]}
    titles = {r["id"]: r["title"] for r in result["reasons"]}
    assert all(r["title"] == titles[r["id"]]["en"] and r["title_bn"] == titles[r["id"]]["bn"] for r in item["reasons"])


def test_nothing_is_saved_without_a_client_id_or_with_save_off(client, client_id):
    result = client.post("/api/v1/analyze", json={"message": SAFE}).json()
    assert result["saved"] is False and result["scan_id"] is None
    assert scan(client, client_id, SAFE, save=False)["saved"] is False
    # Saving is opt-in: a client id alone is not enough.
    plain = client.post("/api/v1/analyze", json={"message": SAFE}, headers={"X-Client-Id": client_id}).json()
    assert plain["saved"] is False
    assert history(client, client_id)["total"] == 0


def test_a_bad_client_id_saves_nothing(client):
    response = client.post("/api/v1/analyze", json={"message": SAFE}, headers={"X-Client-Id": "short"})
    assert response.json()["saved"] is False


def test_history_needs_a_valid_client_id(client):
    response = client.get("/api/v1/history")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "bad_request"
    assert client.get("/api/v1/history", headers={"X-Client-Id": "bad id!"}).status_code == 400


def test_clients_never_see_each_other(client, client_id):
    other = f"other-{uuid.uuid4()}"
    mine = scan(client, client_id, SCAM)["scan_id"]
    scan(client, other, SAFE)
    assert [i["id"] for i in history(client, client_id)["items"]] == [mine]
    assert client.get(f"/api/v1/history/{mine}", headers={"X-Client-Id": other}).status_code == 404
    assert client.delete(f"/api/v1/history/{mine}", headers={"X-Client-Id": other}).status_code == 404
    assert history(client, client_id)["total"] == 1


def test_read_and_delete_one_scan(client, client_id):
    first = scan(client, client_id, SCAM)["scan_id"]
    scan(client, client_id, SAFE)
    headers = {"X-Client-Id": client_id}
    assert client.get(f"/api/v1/history/{first}", headers=headers).json()["verdict"] == "SCAM"
    assert client.delete(f"/api/v1/history/{first}", headers=headers).status_code == 204
    assert client.get(f"/api/v1/history/{first}", headers=headers).status_code == 404
    assert history(client, client_id)["total"] == 1


def test_clear_history(client, client_id):
    for _ in range(3):
        scan(client, client_id, SAFE)
    response = client.delete("/api/v1/history", headers={"X-Client-Id": client_id})
    assert response.json() == {"deleted": 3}
    assert history(client, client_id)["total"] == 0


def test_newest_first_with_paging_and_verdict_filter(client, client_id):
    ids = [scan(client, client_id, text)["scan_id"] for text in (SAFE, SCAM, SAFE)]
    page = history(client, client_id, limit=2)
    assert [i["id"] for i in page["items"]] == [ids[2], ids[1]] and page["total"] == 3
    assert [i["id"] for i in history(client, client_id, limit=2, offset=2)["items"]] == [ids[0]]
    only_scams = history(client, client_id, verdict="SCAM")
    assert [i["id"] for i in only_scams["items"]] == [ids[1]] and only_scams["total"] == 1


def test_history_is_capped_per_client(client, client_id, monkeypatch):
    from app.api.v1 import analyze as analyze_module

    small = analyze_module.settings.__class__(**{**analyze_module.settings.__dict__, "history_max_per_client": 2})
    monkeypatch.setattr(analyze_module, "settings", small)
    for _ in range(4):
        scan(client, client_id, SAFE)
    assert history(client, client_id)["total"] == 2


def test_statistics_for_one_client(client, client_id):
    scan(client, client_id, SCAM)
    scan(client, client_id, SAFE)
    scan(client, client_id, "আমি বিকাশ কাস্টমার কেয়ার থেকে বলছি। ফোনে আসা কোডটি এখনই বলুন।")
    stats = client.get("/api/v1/statistics", headers={"X-Client-Id": client_id}).json()
    assert stats["scope"] == "mine" and stats["total"] == 3
    assert stats["verdicts"] == {"SAFE": 1, "SUSPICIOUS": 0, "SCAM": 2}
    assert stats["languages"]["bangla"] == 1 and stats["languages"]["english"] == 2
    assert sum(b["count"] for b in stats["risk_distribution"]) == 3
    assert stats["risk_distribution"][0] == {"from": 0, "to": 9, "count": 1}
    assert {c["id"] for c in stats["categories"]} <= {"otp_theft", "account_block", "malicious_link", "fake_prize"}
    assert len(stats["daily"]) == 14 and stats["daily"][-1]["total"] == 3 and stats["daily"][-1]["flagged"] == 2


def test_statistics_for_everyone_count_other_clients_too(client, client_id):
    before = client.get("/api/v1/statistics", params={"scope": "all"}).json()["total"]
    scan(client, client_id, SAFE)
    scan(client, f"other-{uuid.uuid4()}", SAFE)
    after = client.get("/api/v1/statistics", params={"scope": "all"}).json()
    assert after["scope"] == "all" and after["total"] == before + 2
    assert "masked_text" not in str(after)


def test_my_statistics_need_a_client_id(client):
    assert client.get("/api/v1/statistics").status_code == 400


def test_health_describes_history(client):
    body = client.get("/api/v1/health").json()
    assert body["stores_message_text"] is False
    assert body["history"]["days"] == 30


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Your code is 482910. Do not share.", "Your code is [code]. Do not share."),
        ("Call 01812345678 or +8801812345678", "Call [phone] or [phone]"),
        ("ফি পাঠান ০১৮১২৩৪৫৬৭৮ নম্বরে, কোড ৪৪১২০৯", "ফি পাঠান [phone] নম্বরে, কোড [code]"),
        ("TxnID 7HD2K9LQ4M Balance Tk 6,840.50 on 29/12/2026", "TxnID [id] Balance Tk 6,840.50 on 29/12/2026"),
        ("Amount Tk 2500.00 in 2026", "Amount Tk 2500.00 in 2026"),
        ("Login: http://bkash-kyc.xyz/login?x=1 now", "Login: http://bkash-kyc.xyz/[path] now"),
        ("mail a.b@gmail.com, card 4111111111111111", "mail [email], card [number]"),
        ("Win Tk 50,000 now", "Win Tk 50,000 now"),
    ],
)
def test_masking(text, expected):
    assert mask_message(text) == expected
