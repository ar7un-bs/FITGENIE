"""Run from backend with PYTHONPATH=. to reproduce the illustrative JSON in this folder."""

import json
from pathlib import Path
from app.data.seed_catalogue import SEED_EXERCISES, SEED_FOODS
from app.db.models import ExerciseItem, FoodItem, UserProfile
from app.services.metrics import compute_health_metrics
from app.services.planner import build_seven_day_plan

example = dict(
    age=22,
    gender="female",
    height_cm=160,
    weight_kg=65,
    activity_level="moderate",
    goal_type="fat_loss",
    safety_flags=[],
)
metrics = compute_health_metrics(**example)
profile = UserProfile(
    **example,
    dietary_prefs={
        "diet_type": "vegetarian",
        "workout_minutes": 45,
        "wake_time": "07:00",
    },
    equipment=[],
    restrictions=[],
    available_days=3,
    workout_level="beginner",
)
result = build_seven_day_plan(
    profile=profile,
    daily_calorie_target=metrics.daily_calorie_target,
    water_target_ml=metrics.water_target_ml,
    sleep_target_hours=metrics.sleep_target_hours,
    foods=[FoodItem(**row) for row in SEED_FOODS],
    exercises=[
        ExerciseItem(id=f"example-{i}", **row) for i, row in enumerate(SEED_EXERCISES)
    ],
)
Path(__file__).with_name("example-week.json").write_text(
    json.dumps(result, indent=2) + "\n"
)
