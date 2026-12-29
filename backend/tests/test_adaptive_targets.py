from types import SimpleNamespace
from datetime import timedelta

import pytest

from app.services.metrics import hydration, macro_goals
from app.services.portions import optimise
from app.services.wellness import sleep_estimate, live_metrics
from app.services.plan_ai import explain


def test_weight_and_goal_affect_macros():
    assert macro_goals(3064, "muscle_gain", "active", 65)["protein_g"] == 104
    for goal in ("muscle_gain", "maintenance", "fat_loss", "general_fitness"):
        for weight in (45, 65, 100):
            for kcal in (1400, 2300, 3100):
                for level in ("sedentary", "active"):
                    m = macro_goals(kcal, goal, level, weight)
                    p, c, f = m["protein_g"] * 4, m["carbs_g"] * 4, m["fats_g"] * 9
                    assert abs(p+c+f-kcal) <= 9
                    assert .45*kcal-2 <= c <= .65*kcal+2
                    assert .10*kcal-2 <= p <= .25*kcal+2


def test_activity_heat_and_bounds():
    assert hydration(65, "sedentary") < hydration(65, "active") < hydration(65, "active", True)
    assert hydration(30, "sedentary") == 1500
    assert hydration(180, "very_active", True) == 3500


def test_sleep_prediction_is_separate_from_goal():
    assert sleep_estimate(24, [5, 5], "07:00")["sleep_forecast_hours"] is None
    short = sleep_estimate(24, [6, 5, 4], "06:30")
    assert short["sleep_forecast_hours"] == 4.7
    assert short["sleep_target_hours"] == 8
    assert short["sleep_schedule"]["bed"] == "22:30"
    assert sleep_estimate(64, [9]*3, "07:00")["sleep_target_hours"] == 9
    assert sleep_estimate(65, [9]*3, "bad")["sleep_target_hours"] == 8
    assert sleep_estimate(25, [5, 5] + [8]*7, "07:00")["sleep_forecast_hours"] == 8


def test_linear_program_improves_portions_and_keeps_energy(monkeypatch):
    foods = {s: SimpleNamespace(calories_per_ref=500, protein_g=p)
             for s, p in zip("abcd", (10, 10, 30, 30))}
    shares = dict.fromkeys(foods, .25)
    amounts, solved = optimise(foods, 2000, {"protein_g": 88}, shares)
    assert solved and sum(amounts.values()) == pytest.approx(4)
    assert sum(x*foods[k].protein_g for k,x in amounts.items()) == pytest.approx(88)
    assert all(.8 <= x <= 1.2 for x in amounts.values())
    monkeypatch.setattr("app.services.portions.linprog", lambda *a, **k: SimpleNamespace(success=False))
    assert optimise(foods, 2000, {"protein_g": 88}, shares) == (dict.fromkeys(foods, 1), False)


def test_explanation_does_not_invent_history():
    choices = SimpleNamespace(reasons=["history", "goal", "goal"])
    assert len(explain(choices, [], "maintenance")) == 1
    assert len(explain(choices, ["meal similarity"], "maintenance")) == 2


@pytest.mark.asyncio
async def test_sleep_query_scopes_and_corrected_entries():
    from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession
    from app.db.models import HabitLog
    from app.db.base import Base
    engine = create_async_engine("sqlite+aiosqlite:///:memory:")
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    async with AsyncSession(engine) as db:
        from datetime import datetime, timezone
        today = datetime.now(timezone.utc).date()
        for i,(user,days,hrs) in enumerate([("a",15,12),("b",3,10),("a",2,5),
                                             ("a",1,6),("a",0,4),("a",0,7),("a",-1,12)]):
            db.add(HabitLog(user_id=user, kind="sleep", value=hrs, unit="hours",
                            request_id=str(i), local_date=today-timedelta(days=days),
                            occurred_at=datetime(2026,1,1,0,i)))
        await db.commit()
        profile = SimpleNamespace(user_id="a", is_eligible=True, age=22, safety_flags=[],
            dietary_prefs={}, timezone="UTC", activity_level="active", weight_kg=65)
        snapshot = SimpleNamespace(bmi=22, bmr=None, tdee=None, daily_calorie_target=None,
            macro_targets={}, sleep_target_hours=7.5, water_target_ml=2000, rule_version="old")
        result = await live_metrics(db, profile, snapshot)
        assert result.sleep_nights == 3 and result.sleep_forecast_hours == 6.3
        profile.safety_flags=["tracking"]
        assert not hasattr(await live_metrics(db, profile, snapshot), "sleep_forecast_hours")
    await engine.dispose()
