from fastapi import FastAPI, APIRouter, HTTPException, Query
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import hashlib
import math
import random
import uuid
from pathlib import Path
from typing import List, Optional, Literal
from pydantic import BaseModel, Field, ConfigDict
from datetime import datetime, timezone, timedelta


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============================================================
# CONSTANTS
# ============================================================
INITIAL_BALANCE = 1000.0  # ENRG tokens (1 token = 1 kWh)
ENERGY_SOURCES = ["solar", "wind", "hydro", "geothermal"]
GENESIS_HASH = "0x" + "0" * 64

# CO2 saved per kWh of clean energy (kg)
CO2_PER_KWH = 0.4
# Carbon credit awarded per ton of CO2 avoided => 0.0004 credits per kWh
CARBON_CREDIT_PER_KWH = 0.0004


# ============================================================
# MODELS
# ============================================================
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    role: Literal["prosumer", "consumer"]
    location: str
    did: str
    balance: float = INITIAL_BALANCE
    carbon_credits: float = 0.0
    energy_traded_kwh: float = 0.0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class DemoLoginInput(BaseModel):
    name: str
    role: Literal["prosumer", "consumer"]
    location: str = "Distributed Grid"


class Offer(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    type: Literal["sell", "buy"]
    user_id: str
    user_name: str
    user_did: str
    kwh: float
    price_per_token: float
    source: str  # solar / wind / hydro / grid
    status: Literal["open", "filled", "cancelled"] = "open"
    location: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class CreateOfferInput(BaseModel):
    user_id: str
    type: Literal["sell", "buy"]
    kwh: float = Field(gt=0)
    price_per_token: float = Field(gt=0)
    source: str = "solar"


class Transaction(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    block_index: int
    block_hash: str
    prev_hash: str
    buyer_id: str
    buyer_name: str
    seller_id: str
    seller_name: str
    kwh: float
    price_per_token: float
    total_tokens: float
    source: str
    co2_saved_kg: float
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ExecuteTradeInput(BaseModel):
    offer_id: str
    counterparty_user_id: str  # the one accepting the offer
    kwh: Optional[float] = None  # partial fills allowed; default = full


# ============================================================
# UTILS
# ============================================================
def make_did(name: str, uid: str) -> str:
    h = hashlib.sha256(f"{name}-{uid}".encode()).hexdigest()[:24]
    return f"did:enrg:{h}"


def compute_block_hash(index: int, prev_hash: str, payload: dict, ts: str) -> str:
    raw = f"{index}|{prev_hash}|{payload}|{ts}"
    return "0x" + hashlib.sha256(raw.encode()).hexdigest()


async def get_chain_tip():
    last = await db.transactions.find({}, {"_id": 0}).sort("block_index", -1).limit(1).to_list(1)
    if not last:
        return 0, GENESIS_HASH
    return last[0]["block_index"], last[0]["block_hash"]


def sanitize(doc: dict) -> dict:
    if not doc:
        return doc
    doc.pop("_id", None)
    for k, v in list(doc.items()):
        if isinstance(v, datetime):
            doc[k] = v.isoformat()
    return doc


# ============================================================
# AUTH (DEMO)
# ============================================================
@api_router.post("/auth/demo-login", response_model=User)
async def demo_login(payload: DemoLoginInput):
    # Find existing by name+role (demo only)
    existing = await db.users.find_one(
        {"name": payload.name, "role": payload.role}, {"_id": 0}
    )
    if existing:
        if isinstance(existing.get("created_at"), str):
            existing["created_at"] = datetime.fromisoformat(existing["created_at"])
        return User(**existing)

    user = User(
        name=payload.name.strip()[:40],
        role=payload.role,
        location=payload.location.strip()[:60] or "Distributed Grid",
        did="placeholder",
    )
    user.did = make_did(user.name, user.id)
    doc = user.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.users.insert_one(doc)
    return user


@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    u = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not u:
        raise HTTPException(404, "User not found")
    if isinstance(u.get("created_at"), str):
        u["created_at"] = datetime.fromisoformat(u["created_at"])
    return User(**u)


# ============================================================
# OFFERS / MARKETPLACE
# ============================================================
@api_router.get("/offers", response_model=List[Offer])
async def list_offers(
    type: Optional[Literal["sell", "buy"]] = None,
    status: Optional[str] = "open",
    user_id: Optional[str] = None,
):
    q: dict = {}
    if type:
        q["type"] = type
    if status:
        q["status"] = status
    if user_id:
        q["user_id"] = user_id
    rows = await db.offers.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)
    out = []
    for r in rows:
        if isinstance(r.get("created_at"), str):
            r["created_at"] = datetime.fromisoformat(r["created_at"])
        out.append(Offer(**r))
    return out


@api_router.post("/offers", response_model=Offer)
async def create_offer(payload: CreateOfferInput):
    user = await db.users.find_one({"id": payload.user_id}, {"_id": 0})
    if not user:
        raise HTTPException(404, "User not found")

    if payload.type == "sell":
        if user["role"] != "prosumer":
            raise HTTPException(400, "Only prosumers can create sell offers")
        if user["balance"] < payload.kwh:
            raise HTTPException(400, "Insufficient ENRG balance to back this sell offer")

    src = payload.source.lower()
    if src not in ENERGY_SOURCES + ["grid"]:
        src = "solar"

    offer = Offer(
        type=payload.type,
        user_id=user["id"],
        user_name=user["name"],
        user_did=user["did"],
        kwh=round(payload.kwh, 2),
        price_per_token=round(payload.price_per_token, 4),
        source=src,
        location=user.get("location", ""),
    )
    doc = offer.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.offers.insert_one(doc)
    return offer


@api_router.delete("/offers/{offer_id}")
async def cancel_offer(offer_id: str, user_id: str = Query(...)):
    offer = await db.offers.find_one({"id": offer_id}, {"_id": 0})
    if not offer:
        raise HTTPException(404, "Offer not found")
    if offer["user_id"] != user_id:
        raise HTTPException(403, "Not your offer")
    if offer["status"] != "open":
        raise HTTPException(400, "Offer already closed")
    await db.offers.update_one({"id": offer_id}, {"$set": {"status": "cancelled"}})
    return {"ok": True}


# ============================================================
# TRADE EXECUTION (smart contract simulation)
# ============================================================
@api_router.post("/trade/execute", response_model=Transaction)
async def execute_trade(payload: ExecuteTradeInput):
    offer = await db.offers.find_one({"id": payload.offer_id}, {"_id": 0})
    if not offer:
        raise HTTPException(404, "Offer not found")
    if offer["status"] != "open":
        raise HTTPException(400, "Offer is no longer open")
    if offer["user_id"] == payload.counterparty_user_id:
        raise HTTPException(400, "Cannot trade with yourself")

    counterparty = await db.users.find_one({"id": payload.counterparty_user_id}, {"_id": 0})
    if not counterparty:
        raise HTTPException(404, "Counterparty not found")

    # Determine buyer / seller based on offer type
    if offer["type"] == "sell":
        seller = await db.users.find_one({"id": offer["user_id"]}, {"_id": 0})
        buyer = counterparty
    else:
        buyer = await db.users.find_one({"id": offer["user_id"]}, {"_id": 0})
        seller = counterparty
        if seller["role"] != "prosumer":
            raise HTTPException(400, "Only prosumers can fulfill buy orders")

    if not seller or not buyer:
        raise HTTPException(404, "Participants not found")

    kwh = round(min(payload.kwh or offer["kwh"], offer["kwh"]), 2)
    if kwh <= 0:
        raise HTTPException(400, "Invalid kWh amount")

    price = offer["price_per_token"]
    total = round(kwh * price, 4)

    if seller["balance"] < kwh:
        raise HTTPException(400, "Seller has insufficient ENRG-backed energy")
    if buyer["balance"] < total:
        raise HTTPException(400, "Buyer has insufficient ENRG tokens")

    # Update balances: seller loses kWh-backed tokens, gains payment;
    # buyer loses payment tokens, gains kWh-backed tokens.
    new_seller_balance = round(seller["balance"] - kwh + total, 4)
    new_buyer_balance = round(buyer["balance"] - total + kwh, 4)

    co2 = round(kwh * CO2_PER_KWH, 4) if offer["source"] != "grid" else 0.0
    credit = round(kwh * CARBON_CREDIT_PER_KWH, 6) if offer["source"] != "grid" else 0.0

    # Build chained transaction (block)
    idx, prev_hash = await get_chain_tip()
    new_index = idx + 1
    ts = datetime.now(timezone.utc)
    payload_dict = {
        "buyer": buyer["id"],
        "seller": seller["id"],
        "kwh": kwh,
        "price": price,
        "source": offer["source"],
    }
    block_hash = compute_block_hash(new_index, prev_hash, payload_dict, ts.isoformat())

    tx = Transaction(
        block_index=new_index,
        block_hash=block_hash,
        prev_hash=prev_hash,
        buyer_id=buyer["id"],
        buyer_name=buyer["name"],
        seller_id=seller["id"],
        seller_name=seller["name"],
        kwh=kwh,
        price_per_token=price,
        total_tokens=total,
        source=offer["source"],
        co2_saved_kg=co2,
        created_at=ts,
    )
    tx_doc = tx.model_dump()
    tx_doc["created_at"] = ts.isoformat()
    await db.transactions.insert_one(tx_doc)

    # Update users
    await db.users.update_one(
        {"id": seller["id"]},
        {"$set": {"balance": new_seller_balance},
         "$inc": {"carbon_credits": credit, "energy_traded_kwh": kwh}},
    )
    await db.users.update_one(
        {"id": buyer["id"]},
        {"$set": {"balance": new_buyer_balance},
         "$inc": {"carbon_credits": credit, "energy_traded_kwh": kwh}},
    )

    # Mark offer
    remaining = round(offer["kwh"] - kwh, 2)
    if remaining <= 0.001:
        await db.offers.update_one({"id": offer["id"]}, {"$set": {"status": "filled"}})
    else:
        await db.offers.update_one({"id": offer["id"]}, {"$set": {"kwh": remaining}})

    return tx


# ============================================================
# LEDGER
# ============================================================
@api_router.get("/transactions", response_model=List[Transaction])
async def list_transactions(user_id: Optional[str] = None, limit: int = 100):
    q: dict = {}
    if user_id:
        q = {"$or": [{"buyer_id": user_id}, {"seller_id": user_id}]}
    rows = await db.transactions.find(q, {"_id": 0}).sort("block_index", -1).limit(limit).to_list(limit)
    out = []
    for r in rows:
        if isinstance(r.get("created_at"), str):
            r["created_at"] = datetime.fromisoformat(r["created_at"])
        out.append(Transaction(**r))
    return out


@api_router.get("/ledger")
async def full_ledger(limit: int = 200):
    rows = await db.transactions.find({}, {"_id": 0}).sort("block_index", -1).limit(limit).to_list(limit)
    chain_valid = True
    # quick verification
    rows_sorted = sorted(rows, key=lambda r: r["block_index"])
    prev = GENESIS_HASH
    for r in rows_sorted:
        if r["prev_hash"] != prev:
            chain_valid = False
            break
        prev = r["block_hash"]
    return {
        "chain_valid": chain_valid,
        "tip_hash": rows_sorted[-1]["block_hash"] if rows_sorted else GENESIS_HASH,
        "blocks": [sanitize(r) for r in rows],
    }


# ============================================================
# AI INSIGHTS (mocked rule-based)
# ============================================================
def _seeded_random(seed: int) -> random.Random:
    r = random.Random()
    r.seed(seed)
    return r


@api_router.get("/ai/insights")
async def ai_insights():
    now = datetime.now(timezone.utc)
    seed = int(now.strftime("%Y%m%d%H"))
    r = _seeded_random(seed)

    # 24h price forecast: solar peak midday lowers prices, evening peak demand raises them
    forecast = []
    for h in range(24):
        t = now + timedelta(hours=h)
        hour = t.hour
        # Solar production curve
        solar = max(0.0, math.sin((hour - 6) / 12 * math.pi))
        # Demand curve - peaks at 8 and 19
        demand = 0.4 + 0.3 * math.exp(-((hour - 8) ** 2) / 6) + 0.5 * math.exp(-((hour - 19) ** 2) / 4)
        base_price = 0.85
        price = base_price + (demand - 0.6) * 0.35 - solar * 0.25 + r.uniform(-0.03, 0.03)
        forecast.append({
            "hour": t.strftime("%H:00"),
            "price": round(max(0.25, price), 3),
            "demand": round(demand * 100, 1),
            "supply": round((solar * 0.7 + 0.25 + r.uniform(-0.05, 0.05)) * 100, 1),
        })

    grid_load = round(55 + r.uniform(-10, 25), 1)
    anomalies = []
    if r.random() < 0.5:
        anomalies.append({
            "level": "warning",
            "message": "Unusual consumption spike detected on Node-7 (Sector B). Investigate IoT meter.",
            "ts": now.isoformat(),
        })
    if grid_load > 75:
        anomalies.append({
            "level": "alert",
            "message": f"Grid load critical at {grid_load}%. Recommend dispatching battery reserves.",
            "ts": now.isoformat(),
        })
    if r.random() < 0.3:
        anomalies.append({
            "level": "info",
            "message": "AI model recommends increasing solar sell-offer prices by 6% during 18:00–21:00.",
            "ts": now.isoformat(),
        })

    optimal_price = round(sum(f["price"] for f in forecast) / len(forecast), 3)

    return {
        "forecast_24h": forecast,
        "grid_load_pct": grid_load,
        "optimal_price": optimal_price,
        "anomalies": anomalies,
        "model": "EnergyForecast-Mock-v1",
        "confidence": round(0.78 + r.uniform(0, 0.15), 3),
    }


# ============================================================
# IOT METER SIMULATION
# ============================================================
@api_router.get("/meter/live")
async def meter_live(user_id: Optional[str] = None, points: int = 30):
    now = datetime.now(timezone.utc)
    seed = int(now.timestamp() // 5)
    r = _seeded_random(seed if user_id is None else seed + hash(user_id) % 9999)
    series = []
    for i in range(points):
        t = now - timedelta(seconds=(points - i) * 5)
        hour = t.hour + t.minute / 60
        solar = max(0.0, math.sin((hour - 6) / 12 * math.pi)) * (3.5 + r.uniform(-0.4, 0.4))
        wind = 1.2 + r.uniform(-0.6, 0.9)
        consumption = 1.5 + 0.8 * math.exp(-((hour - 19) ** 2) / 8) + r.uniform(-0.3, 0.4)
        series.append({
            "t": t.strftime("%H:%M:%S"),
            "solar_kw": round(max(0, solar), 3),
            "wind_kw": round(max(0, wind), 3),
            "consumption_kw": round(max(0.2, consumption), 3),
        })
    last = series[-1]
    return {
        "series": series,
        "instant": last,
        "net_kw": round(last["solar_kw"] + last["wind_kw"] - last["consumption_kw"], 3),
    }


# ============================================================
# PLATFORM STATS
# ============================================================
@api_router.get("/stats")
async def platform_stats():
    user_count = await db.users.count_documents({})
    tx_count = await db.transactions.count_documents({})
    open_offers = await db.offers.count_documents({"status": "open"})

    pipeline = [{"$group": {"_id": None,
                            "kwh": {"$sum": "$kwh"},
                            "co2": {"$sum": "$co2_saved_kg"}}}]
    agg = await db.transactions.aggregate(pipeline).to_list(1)
    kwh_traded = round(agg[0]["kwh"], 2) if agg else 0.0
    co2_saved = round(agg[0]["co2"], 2) if agg else 0.0

    return {
        "users": user_count,
        "transactions": tx_count,
        "open_offers": open_offers,
        "kwh_traded": kwh_traded,
        "co2_saved_kg": co2_saved,
        "carbon_credits_minted": round(kwh_traded * CARBON_CREDIT_PER_KWH, 4),
    }


@api_router.get("/")
async def root():
    return {"service": "Decentralized Energy Token Marketplace", "status": "online"}


# ============================================================
# SEED (idempotent demo data)
# ============================================================
@api_router.post("/seed")
async def seed_demo():
    # Idempotent: if seed marker exists, skip
    marker = await db.meta.find_one({"key": "seeded"}, {"_id": 0})
    if marker:
        return {"ok": True, "already_seeded": True}

    demo_users = [
        {"name": "Aurora Solar Co-op", "role": "prosumer", "location": "Berlin, DE"},
        {"name": "WindCrest Farm", "role": "prosumer", "location": "Aberdeen, UK"},
        {"name": "Hydra HydroWorks", "role": "prosumer", "location": "Bergen, NO"},
        {"name": "Nova District Homes", "role": "consumer", "location": "Lyon, FR"},
        {"name": "Orbit Logistics EV", "role": "consumer", "location": "Rotterdam, NL"},
    ]
    created = []
    for d in demo_users:
        u = User(**d, did="placeholder")
        u.did = make_did(u.name, u.id)
        doc = u.model_dump()
        doc["created_at"] = doc["created_at"].isoformat()
        await db.users.insert_one(doc)
        created.append(u)

    # A few sell offers
    sell_specs = [
        (created[0], 250, 0.82, "solar"),
        (created[0], 120, 0.78, "solar"),
        (created[1], 300, 0.91, "wind"),
        (created[2], 180, 0.75, "hydro"),
    ]
    for u, k, p, s in sell_specs:
        o = Offer(type="sell", user_id=u.id, user_name=u.name, user_did=u.did,
                  kwh=k, price_per_token=p, source=s, location=u.location)
        doc = o.model_dump()
        doc["created_at"] = doc["created_at"].isoformat()
        await db.offers.insert_one(doc)

    # A buy order
    o = Offer(type="buy", user_id=created[3].id, user_name=created[3].name,
              user_did=created[3].did, kwh=80, price_per_token=0.88, source="solar",
              location=created[3].location)
    doc = o.model_dump()
    doc["created_at"] = doc["created_at"].isoformat()
    await db.offers.insert_one(doc)

    await db.meta.insert_one({"key": "seeded", "ts": datetime.now(timezone.utc).isoformat()})
    return {"ok": True, "users": len(created), "offers": len(sell_specs) + 1}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO,
                    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def on_startup():
    # auto-seed demo data on first launch
    marker = await db.meta.find_one({"key": "seeded"}, {"_id": 0})
    if not marker:
        try:
            await seed_demo()
            logger.info("Demo data seeded")
        except Exception as e:
            logger.warning(f"Seed failed: {e}")


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
