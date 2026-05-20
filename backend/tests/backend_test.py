"""Backend tests for Decentralized Energy Token Marketplace."""
import os
import uuid
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "").rstrip("/")
if not BASE_URL:
    # fallback to frontend/.env value
    from pathlib import Path
    envp = Path("/app/frontend/.env")
    for line in envp.read_text().splitlines():
        if line.startswith("REACT_APP_BACKEND_URL="):
            BASE_URL = line.split("=", 1)[1].strip().rstrip("/")
            break
API = f"{BASE_URL}/api"


@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def prosumer(session):
    name = f"TEST_Prosumer_{uuid.uuid4().hex[:6]}"
    r = session.post(f"{API}/auth/demo-login",
                     json={"name": name, "role": "prosumer", "location": "TestGrid"})
    assert r.status_code == 200, r.text
    return r.json()


@pytest.fixture(scope="session")
def consumer(session):
    name = f"TEST_Consumer_{uuid.uuid4().hex[:6]}"
    r = session.post(f"{API}/auth/demo-login",
                     json={"name": name, "role": "consumer", "location": "TestGrid"})
    assert r.status_code == 200, r.text
    return r.json()


# ---- Stats ----
def test_stats(session):
    r = session.get(f"{API}/stats")
    assert r.status_code == 200
    data = r.json()
    for k in ("users", "transactions", "open_offers", "kwh_traded",
              "co2_saved_kg", "carbon_credits_minted"):
        assert k in data
    assert isinstance(data["users"], int)


# ---- Auth / Users ----
def test_demo_login_creates_user(prosumer):
    assert prosumer["role"] == "prosumer"
    assert prosumer["did"].startswith("did:enrg:")
    assert prosumer["balance"] == 1000.0
    assert prosumer["id"]


def test_demo_login_idempotent(session, prosumer):
    r = session.post(f"{API}/auth/demo-login",
                     json={"name": prosumer["name"], "role": "prosumer",
                           "location": "TestGrid"})
    assert r.status_code == 200
    assert r.json()["id"] == prosumer["id"]


def test_get_user(session, prosumer):
    r = session.get(f"{API}/users/{prosumer['id']}")
    assert r.status_code == 200
    assert r.json()["id"] == prosumer["id"]


def test_get_user_404(session):
    r = session.get(f"{API}/users/does-not-exist")
    assert r.status_code == 404


# ---- Offers ----
def test_list_open_offers_seeded(session):
    r = session.get(f"{API}/offers", params={"status": "open"})
    assert r.status_code == 200
    offers = r.json()
    assert isinstance(offers, list)
    # seeded 4 sell + 1 buy = 5 open offers
    assert len(offers) >= 5


def test_create_sell_offer_as_prosumer(session, prosumer):
    r = session.post(f"{API}/offers", json={
        "user_id": prosumer["id"], "type": "sell",
        "kwh": 50, "price_per_token": 0.9, "source": "solar"})
    assert r.status_code == 200, r.text
    o = r.json()
    assert o["type"] == "sell" and o["status"] == "open" and o["kwh"] == 50


def test_create_sell_offer_rejected_for_consumer(session, consumer):
    r = session.post(f"{API}/offers", json={
        "user_id": consumer["id"], "type": "sell",
        "kwh": 10, "price_per_token": 0.9, "source": "solar"})
    assert r.status_code == 400


def test_create_buy_offer_as_consumer(session, consumer):
    r = session.post(f"{API}/offers", json={
        "user_id": consumer["id"], "type": "buy",
        "kwh": 20, "price_per_token": 0.95, "source": "solar"})
    assert r.status_code == 200
    assert r.json()["type"] == "buy"


def test_cancel_own_offer(session, prosumer):
    r = session.post(f"{API}/offers", json={
        "user_id": prosumer["id"], "type": "sell",
        "kwh": 5, "price_per_token": 0.8, "source": "wind"})
    assert r.status_code == 200
    oid = r.json()["id"]
    r2 = session.delete(f"{API}/offers/{oid}", params={"user_id": prosumer["id"]})
    assert r2.status_code == 200
    # verify cancelled
    r3 = session.get(f"{API}/offers", params={"status": "cancelled", "user_id": prosumer["id"]})
    assert any(o["id"] == oid for o in r3.json())


def test_cancel_offer_rejects_other_user(session, prosumer, consumer):
    r = session.post(f"{API}/offers", json={
        "user_id": prosumer["id"], "type": "sell",
        "kwh": 3, "price_per_token": 0.8, "source": "solar"})
    oid = r.json()["id"]
    r2 = session.delete(f"{API}/offers/{oid}", params={"user_id": consumer["id"]})
    assert r2.status_code == 403


# ---- Trade Execution ----
def test_trade_execute_success_and_chain(session, prosumer, consumer):
    # Create a fresh sell offer by the prosumer
    r = session.post(f"{API}/offers", json={
        "user_id": prosumer["id"], "type": "sell",
        "kwh": 40, "price_per_token": 1.0, "source": "solar"})
    assert r.status_code == 200
    offer = r.json()

    # get pre-balances
    p0 = session.get(f"{API}/users/{prosumer['id']}").json()["balance"]
    c0 = session.get(f"{API}/users/{consumer['id']}").json()["balance"]

    r = session.post(f"{API}/trade/execute", json={
        "offer_id": offer["id"],
        "counterparty_user_id": consumer["id"],
    })
    assert r.status_code == 200, r.text
    tx = r.json()
    assert tx["block_hash"].startswith("0x")
    assert tx["prev_hash"].startswith("0x")
    assert tx["buyer_id"] == consumer["id"]
    assert tx["seller_id"] == prosumer["id"]
    assert tx["kwh"] == 40
    assert tx["total_tokens"] == 40.0  # price=1

    # Post-balances: seller -40+40=0 delta, buyer -40+40=0 delta (price=1)
    p1 = session.get(f"{API}/users/{prosumer['id']}").json()["balance"]
    c1 = session.get(f"{API}/users/{consumer['id']}").json()["balance"]
    assert round(p1 - p0, 4) == 0.0
    assert round(c1 - c0, 4) == 0.0

    # Offer marked filled
    r = session.get(f"{API}/offers", params={"status": "filled", "user_id": prosumer["id"]})
    assert any(o["id"] == offer["id"] for o in r.json())


def test_trade_rejects_self(session, prosumer):
    r = session.post(f"{API}/offers", json={
        "user_id": prosumer["id"], "type": "sell",
        "kwh": 10, "price_per_token": 0.9, "source": "solar"})
    offer = r.json()
    r = session.post(f"{API}/trade/execute", json={
        "offer_id": offer["id"],
        "counterparty_user_id": prosumer["id"],
    })
    assert r.status_code == 400


def test_trade_rejects_insufficient_balance(session, prosumer, consumer):
    # Create an offer costing > 1000 tokens
    r = session.post(f"{API}/offers", json={
        "user_id": prosumer["id"], "type": "sell",
        "kwh": 600, "price_per_token": 5.0, "source": "solar"})  # 3000 total
    offer = r.json()
    r = session.post(f"{API}/trade/execute", json={
        "offer_id": offer["id"],
        "counterparty_user_id": consumer["id"],
    })
    assert r.status_code == 400


# ---- Transactions filter ----
def test_transactions_filter_by_user(session, consumer):
    r = session.get(f"{API}/transactions", params={"user_id": consumer["id"]})
    assert r.status_code == 200
    txs = r.json()
    assert isinstance(txs, list)
    # Earlier successful trade should be present
    assert any(t["buyer_id"] == consumer["id"] or t["seller_id"] == consumer["id"] for t in txs)


# ---- Ledger ----
def test_ledger_chain_valid(session):
    r = session.get(f"{API}/ledger")
    assert r.status_code == 200
    data = r.json()
    assert data["chain_valid"] is True
    assert "blocks" in data
    if data["blocks"]:
        assert data["tip_hash"].startswith("0x")


# ---- AI Insights ----
def test_ai_insights(session):
    r = session.get(f"{API}/ai/insights")
    assert r.status_code == 200
    d = r.json()
    assert len(d["forecast_24h"]) == 24
    for f in d["forecast_24h"]:
        assert "hour" in f and "price" in f
    assert "grid_load_pct" in d and "optimal_price" in d and "anomalies" in d


# ---- Meter Live ----
def test_meter_live(session):
    r = session.get(f"{API}/meter/live")
    assert r.status_code == 200
    d = r.json()
    assert "series" in d and len(d["series"]) > 0
    s0 = d["series"][0]
    for k in ("solar_kw", "wind_kw", "consumption_kw", "t"):
        assert k in s0
