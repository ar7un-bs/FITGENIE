from types import SimpleNamespace
import json
import httpx
import pytest
from app.data.seed_catalogue import SEED_FOODS, SEED_EXERCISES
from app.db.models import FoodItem, ExerciseItem
from app.services.planner import options, assemble
from app.services.preferences import rank_history, rank_portions
from app.services.plan_ai import choose
from app.core.config import get_settings

foods = [FoodItem(**f) for f in SEED_FOODS]
moves = [ExerciseItem(id=str(i), **e) for i, e in enumerate(SEED_EXERCISES)]
metrics = SimpleNamespace(
    daily_calorie_target=2000,
    macro_targets={},
    bmr=1400,
    tdee=2000,
    sleep_target_hours=7.5,
    water_target_ml=2100,
)


def profile(diet="vegetarian"):
    return SimpleNamespace(
        age=22,
        gender="female",
        goal_type="maintenance",
        safety_flags=[],
        is_eligible=True,
        workout_level="beginner",
        equipment=[],
        available_days=3,
        dietary_prefs={"diet_type": diet, "wake_time": "06:30", "workout_minutes": 15},
        restrictions=["peanuts", "milk"],
    )


@pytest.mark.parametrize(
    "diet", ["any", "vegetarian", "eggetarian", "vegan", "non_vegetarian"]
)
def test_week(diet):
    p = profile(diet)
    plan = assemble(p, metrics, options(p, 2000, foods, moves), {}, [], None, 1)
    assert plan["sleep_schedule"] == {"bed": "23:00", "wake": "06:30"}
    assert len(plan["days"]) == 7
    assert sum(not day["is_rest_day"] for day in plan["days"]) == 3
    for day in plan["days"]:
        assert abs(day["estimated_calories"] - 2000) < 5
        assert len(day["workout"]) <= 2
        assert day["meals"]["dinner"]["food_id"] != day["meals"]["lunch"]["food_id"]
        for slot, m in day["meals"].items():
            f = next(f for f in foods if f.id == m["food_id"])
            assert not set(p.restrictions) & set(f.allergen_tags)
            assert diet in f.diet_tags and slot in f.meal_types
            assert m["calories"] == round(
                f.calories_per_ref * m["amount_g"] / f.reference_grams, 1
            )
        assert day["daily_protein"] == round(
            sum(m["protein_g"] for m in day["meals"].values()), 1
        )


def test_tracking_only_and_unknown_exclusion():
    for key, value in [
        ("age", 17),
        ("safety_flags", ["clinical_review_requested"]),
        ("gender", "opt_out"),
        ("restrictions", ["unknown ingredient"]),
    ]:
        p = profile()
        setattr(p, key, value)
        with pytest.raises(ValueError):
            options(p, 2000, foods, moves)
    with pytest.raises(ValueError):
        options(profile(), None, foods, moves)


def test_feedback_threshold_and_session_weighting():
    meals = [(d, foods[0].id) for d in range(4)]
    sessions = [(d, e.id, i == 0) for d in range(4) for i, e in enumerate(moves[:2])]
    assert rank_history(foods, moves, meals[:3], sessions[:6]) == ({}, [])
    scores, features = rank_history(foods, moves, meals, sessions + sessions)
    assert features == ["meal similarity", "exercise completion"]
    assert scores[foods[0].id] > scores[foods[-1].id]
    assert scores[moves[0].id] < scores[moves[1].id]


@pytest.mark.asyncio
async def test_consent_and_model_validation(monkeypatch):
    monkeypatch.delenv("ALL_PROXY", raising=False)
    monkeypatch.delenv("all_proxy", raising=False)
    p = profile()
    opts = options(p, 2000, foods, moves)
    pools, allowed, active, count, _ = opts
    choices = {k: [v[0].id] * 7 for k, v in pools.items()}
    choices["workout"] = [
        [e.id for e in allowed[:count]] if d in active else [] for d in range(7)
    ]
    choices["sleep_tip"] = "quiet"
    choices["reasons"] = ["variety", "goal"]
    calls = []

    async def fake(self, url, headers, json):
        calls.append(json)
        assert json["store"] is False and json["model"] == "gemini-3.8-flash"
        assert "female" not in json["input"] and "peanuts" not in json["input"]
        return httpx.Response(
            200,
            request=httpx.Request("POST", url),
            json={
                "status": "completed",
                "steps": [
                    {
                        "type": "model_output",
                        "content": [{"type": "text", "text": encode(choices)}],
                    }
                ],
            },
        )

    encode = json.dumps
    monkeypatch.setattr(get_settings(), "gemini_api_key", "test")
    monkeypatch.setattr(httpx.AsyncClient, "post", fake)

    async def request():
        return await choose(p, pools, allowed, active, count, metrics, {})

    assert await request() is None and not calls
    p.dietary_prefs["plan_ai"] = True
    result = await request()
    assert (
        result and assemble(p, metrics, opts, {}, [], result, 0)["engine"] == "gemini"
    )
    assert "lunch and dinner" in assemble(p, metrics, opts, {}, [], result, 0)["rationale"][0]
    choices["reasons"] = ["invented"]
    assert await request() is None
    choices["reasons"] = ["goal"]
    choices["daily_calories"] = 10
    assert await request() is None
    choices.pop("daily_calories")
    choices["lunch"][0] = "recipe-v1-chicken"
    assert await request() is None
    choices["lunch"][0] = pools["lunch"][0].id
    choices["workout"][0][0] = "unknown"
    assert await request() is None

def test_new_user_ranking_reflects_targets_without_history():
    pool = {"snack": [
        SimpleNamespace(id="a", calories_per_ref=200, protein_g=5, carbs_g=40, fats_g=2),
        SimpleNamespace(id="b", calories_per_ref=200, protein_g=18, carbs_g=22, fats_g=4),
    ]}
    for key, food in (("protein_g", "b"), ("carbs_g", "a")):
        scores = rank_portions(pool, 2000, {key: 30}, {"snack": .1})
        assert max(scores, key=scores.get) == ("snack", food)
