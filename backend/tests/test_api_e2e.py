from datetime import date, datetime, timedelta, timezone
import os
import pytest
from fastapi.testclient import TestClient

# Use isolated test SQLite DB before importing app
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test_e2e.db"

from app.main import app  # noqa: E402


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as c:
        yield c
    if os.path.exists("./test_e2e.db"):
        os.remove("./test_e2e.db")


def test_full_api_happy_path_and_auth_guards(client: TestClient, monkeypatch):
    # 1. Health check
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"

    from fastapi import HTTPException

    async def mock_auth(token):
        if token not in ("one", "two", "pending"):
            raise HTTPException(401)
        return dict(
            id="00000000-0000-4000-8000-00000000000" + ("1" if token == "one" else "2"),
            email=token + "@example.org",
            email_confirmed_at=token != "pending",
        )

    monkeypatch.setattr("app.api.deps.auth_request", mock_auth)
    headers = {"Authorization": "Bearer one"}
    assert client.get("/api/v1/users/me").status_code == 401
    assert (
        client.get(
            "/api/v1/users/me", headers={"Authorization": "Bearer pending"}
        ).status_code
        == 403
    )
    assert (
        client.get("/api/v1/users/me", headers=headers).json()["has_profile"] is False
    )
    assert client.post("/api/v1/auth/register").status_code == 404

    # 3. Complete profile & view metrics (UC-02)
    prof = client.put(
        "/api/v1/users/profile",
        headers=headers,
        json={
            "age": 24,
            "gender": "female",
            "height_cm": 165.0,
            "weight_kg": 60.0,
            "activity_level": "moderate",
            "goal_type": "general_fitness",
            "workout_level": "beginner",
            "dietary_prefs": {"diet_type": "vegetarian"},
            "restrictions": ["peanuts"],
            "equipment": [],
            "available_days": 4,
        },
    )
    assert prof.status_code == 200
    assert prof.json()["is_eligible"] is True
    assert prof.json()["bmi"] == 22.0

    auto = client.post("/api/v1/plans/ensure", headers=headers)
    assert auto.status_code == 200 and auto.json()["status"] == "active"
    assert len(auto.json()["plan_json"]["days"]) == 7
    assert auto.json()["plan_json"]["optimised_days"] == 7
    assert auto.json()["plan_json"]["rationale"]
    assert prof.json()["sleep_nights"] == 0
    assert client.post("/api/v1/plans/ensure", headers=headers).json()["id"] == auto.json()["id"]

    # 4. Generate & activate 7-day plan (UC-03)
    gen = client.post("/api/v1/plans/generate", headers=headers)
    assert gen.status_code == 201
    plan_id = gen.json()["id"]
    assert gen.json()["status"] == "draft"

    act = client.post(f"/api/v1/plans/{plan_id}/activate", headers=headers)
    assert act.status_code == 200
    assert act.json()["status"] == "active"

    plan = act.json()["plan_json"]
    assert plan["engine"] == "catalogue"
    assert len(plan["days"]) == 7
    assert all(
        m["source"] == "IFCT17-KL2"
        for d in plan["days"]
        for m in d["meals"].values()
    )
    assert gen.json()["plan_json"] == plan
    assert client.get("/api/v1/plans/active", headers=headers).json()["plan_json"] == plan
    permissions = {"ai_consent": True, "plan_ai": False}
    assert client.patch("/api/v1/users/ai-permissions", headers=headers, json=permissions).json() == permissions
    assert client.get("/api/v1/users/me", headers=headers).json()["profile"]["ai_consent"]
    assert client.get("/api/v1/plans/active", headers=headers).json()["id"] == plan_id
    assert all(f["id"].startswith("kerala-v2-") for f in client.get("/api/v1/foods", headers=headers).json())
    local_today = datetime.now(timezone(timedelta(minutes=330))).date()
    snack = plan["days"][local_today.weekday()]["meals"]["snack"]
    planned = dict(plan_id=plan_id, utc_offset_minutes=330, meal_type="snack",
                   items=[dict(food_id=snack["food_id"], name=snack["name"], amount=snack["amount_g"])])
    for delta in (-1, 1):
        other_day = (local_today + timedelta(days=delta)).isoformat()
        assert client.post("/api/v1/meals", headers=headers,
                           json=dict(planned, log_date=other_day, request_id=f"bad-date-{delta}")).status_code == 422
    planned["log_date"] = local_today.isoformat()
    assert client.post("/api/v1/meals", headers=headers,
                       json=dict(planned, meal_type="lunch", request_id="wrong-meal")).status_code == 409
    assert client.post("/api/v1/meals", headers=headers,
                       json=dict(planned, request_id="today-snack")).status_code == 201
    # 5. Search foods & log meal with idempotency (UC-05)
    foods = client.get("/api/v1/foods?search=Idli", headers=headers)
    assert foods.status_code == 200
    assert len(foods.json()) >= 1
    food = foods.json()[0]

    today = date.today().isoformat()
    meal_payload = {
        "log_date": today,
        "meal_type": "breakfast",
        "request_id": "req-meal-001",
        "items": [
            {"food_id": food["id"], "name": food["name"], "amount": 150, "unit": "g"}
        ],
    }
    m1 = client.post("/api/v1/meals", headers=headers, json=meal_payload)
    assert m1.status_code == 201
    m2 = client.post("/api/v1/meals", headers=headers, json=meal_payload)
    assert m2.status_code == 201
    assert m1.json()["id"] == m2.json()["id"]

    # 6. Log water & check habits (UC-09)
    w1 = client.post(
        "/api/v1/habits",
        headers=headers,
        json={
            "kind": "water",
            "value": 250,
            "unit": "ml",
            "local_date": today,
            "request_id": "h-w1",
        },
    )
    assert w1.status_code == 201
    w2 = client.post(
        "/api/v1/habits",
        headers=headers,
        json={
            "kind": "water",
            "value": 500,
            "unit": "ml",
            "local_date": today,
            "request_id": "h-w2",
        },
    )
    assert w2.status_code == 201
    habits_today = client.get(f"/api/v1/habits?date={today}", headers=headers)
    assert habits_today.status_code == 200
    assert habits_today.json()["water_total_ml"] == 750.0

    # 7. Progress & weekly review (UC-10, UC-11)
    prog = client.get("/api/v1/progress/summary?days=7", headers=headers)
    assert prog.status_code == 200
    assert len(prog.json()["series"]) == 7

    rev = client.post("/api/v1/reviews/generate", headers=headers)
    assert rev.status_code == 200
    assert rev.json()["decision"] == "insufficient_data"

    assert client.get("/api/v1/users/me", headers=headers).json()["has_profile"]
    other = {"Authorization": "Bearer two"}
    assert not client.get("/api/v1/users/me", headers=other).json()["has_profile"]
    assert client.get("/api/v1/metrics/summary", headers=other).status_code == 404

    for i in range(1, 5):
        meal_payload.update(
            log_date=(date.today() - timedelta(days=i)).isoformat(),
            request_id=f"history-{i}",
        )
        assert (
            client.post("/api/v1/meals", headers=headers, json=meal_payload).status_code
            == 201
        )
    regen = client.post("/api/v1/plans/generate", headers=headers)
    assert (
        regen.status_code == 201
        and "meal similarity" in regen.json()["plan_json"]["adaptation"]
    )
    review = client.post("/api/v1/reviews/generate", headers=headers).json()
    assert (
        review["decision"] == "pending" and "meal similarity" in review["explanation"]
    )
    accepted = client.post(
        f"/api/v1/reviews/{review['id']}/decision",
        headers=headers,
        json={"decision": "accepted"},
    )
    assert accepted.status_code == 200 and accepted.json()["decision"] == "accepted"
    assert (
        client.get("/api/v1/plans/active", headers=headers).json()["id"]
        == review["proposed_plan_id"]
    )
    assert (
        client.get(
            "/api/v1/users/me", headers={"Authorization": "Bearer invalid"}
        ).status_code
        == 401
    )
