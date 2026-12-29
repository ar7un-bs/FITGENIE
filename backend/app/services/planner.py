from collections import Counter
from datetime import datetime, date, timedelta
from types import SimpleNamespace
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import select
from app.db.models import ExerciseItem, FoodItem
from app.services.plan_ai import choose, TIPS, explain
from app.services.metrics import macro_goals
from app.services.portions import optimise
from app.services.wellness import live_metrics
from app.services.preferences import history, rank_portions

DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
SHARES = dict(breakfast=0.25, lunch=0.35, snack=0.10, dinner=0.30)
LEVELS = {"beginner": 1, "intermediate": 2, "advanced": 3}
SOURCE = "IFCT17-KL2"


class Portion(BaseModel):
    model_config = ConfigDict(allow_inf_nan=False)
    food_id: str
    name: str
    source: str
    amount_g: int = Field(gt=0)
    calories: float = Field(gt=0)
    protein_g: float = Field(ge=0)
    carbs_g: float = Field(ge=0)
    fats_g: float = Field(ge=0)


class Movement(BaseModel):
    exercise_id: str
    name: str
    sets: int = Field(ge=1, le=3)
    reps: int = Field(ge=1, le=12)
    rest_sec: int = Field(ge=30)
    instructions: str
    pose_rule_id: str | None


class Day(BaseModel):
    day_index: int = Field(ge=0, le=6)
    day_name: str
    meals: dict[Literal["breakfast", "lunch", "dinner", "snack"], Portion] = Field(
        min_length=4
    )
    estimated_calories: float
    daily_protein: float
    daily_carbs: float
    daily_fats: float
    workout: list[Movement]
    is_rest_day: bool
    water_target_ml: int
    sleep_target_hours: float


class Plan(BaseModel):
    days: list[Day] = Field(min_length=7, max_length=7)
    daily_calories: int = Field(gt=0)
    daily_water_ml: int
    sleep_duration: float
    sleep_schedule: dict[str, str]
    recommendations: list[str]
    engine: str
    adaptation: list[str]
    constraints_applied: dict
    optimised_days: int
    rationale: list[str]


def options(profile, target, foods, exercises):
    if (
        profile.age < 18
        or profile.safety_flags
        or profile.is_eligible is False
        or not target
        or profile.gender == "opt_out"
    ):
        raise ValueError(
            "General tracking only. Ask a qualified professional for an individual plan."
        )
    prefs = profile.dietary_prefs or {}
    diet = prefs.get("diet_type", "any")
    if diet not in ("any", "non_vegetarian", "eggetarian", "vegetarian", "vegan"):
        raise ValueError("Choose a supported diet.")
    excluded = {x.lower().strip() for x in profile.restrictions or [] if x.strip()}
    equipment = set(profile.equipment or [])

    def matches(food, x):
        return x in food.name.lower() or any(
            x in a.lower() for a in food.allergen_tags or []
        )

    for x in excluded:
        if not any(matches(f, x) for f in foods):
            raise ValueError(
                "Unrecognised exclusion. Use individual ingredient names or manual tracking."
            )
    allowed = [
        f
        for f in foods
        if (diet == "any" or diet in (f.diet_tags or []))
        and not any(matches(f, x) for x in excluded)
    ]
    pools = {}
    for slot, share in SHARES.items():
        pools[slot] = [
            f
            for f in allowed
            if slot in f.meal_types
            and f.calories_per_ref > 0
            and 0.4 <= target * share / f.calories_per_ref <= 2.2
        ]
        if not pools[slot]:
            raise ValueError(
                f"No compatible {slot} portion. Use manual tracking and keep your restrictions."
            )
    moves = [
        e
        for e in exercises
        if set(e.required_equipment or []) <= equipment
        and LEVELS.get(e.difficulty, 99) <= LEVELS[profile.workout_level]
    ]
    if not moves:
        raise ValueError("No compatible exercises found.")
    minutes = prefs.get("workout_minutes", 30)
    if minutes not in (15, 30, 45, 60):
        minutes = 30
    count = min(len(moves), 2 if minutes == 15 else 3 if minutes == 30 else 4)
    active = {d * 7 // profile.available_days for d in range(profile.available_days)}
    return (
        pools,
        moves,
        active,
        count,
        dict(
            diet_type=diet,
            equipment=sorted(equipment),
            exclusions=sorted(excluded),
            workout_minutes=minutes,
        ),
    )


def assemble(profile, metrics, options_tuple, scores, adaptation, choices, week):
    pools, moves, active, count, constraints = options_tuple
    used = Counter()
    optimised_days = 0
    days = []
    target = metrics.daily_calorie_target
    fit = rank_portions(pools, target, getattr(metrics, "macro_targets", {}) or {}, SHARES)
    for d, day_name in enumerate(DAYS):
        selected = {}
        for slot in SHARES:
            pool = sorted(pools[slot], key=lambda f: f.id)
            preferred = getattr(choices, slot)[d] if choices else None

            def cost(food):
                protein = food.protein_g * 4 / food.calories_per_ref
                return (
                    food is selected.get("lunch"),
                    used[food.id],
                    -(fit.get((slot, food.id), 0)
                      + 0.15 * scores.get(food.id, 0)
                      + 0.08 * (food.id == preferred)
                      + (0.25 * protein if profile.goal_type == "muscle_gain" else 0)),
                )

            start = (week + 2 * d + (slot == "dinner")) % len(pool)
            f = min(pool[start:] + pool[:start], key=cost)
            used[f.id] += 1
            selected[slot] = f

        factors, solved = optimise(selected, target, metrics.macro_targets, SHARES)
        optimised_days += int(solved)
        meals = {}
        for slot, f in selected.items():
            grams = round(factors[slot] * f.reference_grams)
            factor = grams / f.reference_grams
            meals[slot] = dict(
                food_id=f.id,
                name=f.name,
                source=f.source,
                amount_g=grams,
                calories=round(f.calories_per_ref * factor, 1),
                protein_g=round(f.protein_g * factor, 1),
                carbs_g=round(f.carbs_g * factor, 1),
                fats_g=round(f.fats_g * factor, 1),
            )
        workout = []
        if d in active:
            start = (week + d) % len(moves)
            ordered = moves[start:] + moves[:start]
            # Keep learned completion scores in the ranking with or without Gemini.
            preferred_moves = set(choices.workout[d]) if choices else set()
            ordered.sort(key=lambda e: -(scores.get(e.id, 0) + .08 * (e.id in preferred_moves)))
            for e in ordered[:count]:
                workout.append(
                    dict(
                        exercise_id=e.id,
                        name=e.name,
                        sets=2 if constraints["workout_minutes"] == 15 else 3,
                        reps=10 if profile.workout_level == "beginner" else 12,
                        rest_sec=60,
                        instructions=e.instructions,
                        pose_rule_id=e.pose_rule_id,
                    )
                )

        def total(field):
            return round(sum(m[field] for m in meals.values()), 1)

        days.append(
            dict(
                day_index=d,
                day_name=day_name,
                meals=meals,
                estimated_calories=total("calories"),
                daily_protein=total("protein_g"),
                daily_carbs=total("carbs_g"),
                daily_fats=total("fats_g"),
                is_rest_day=not workout,
                workout=workout,
                water_target_ml=metrics.water_target_ml,
                sleep_target_hours=metrics.sleep_target_hours,
            )
        )
    try:
        wake = datetime.strptime(
            str((profile.dietary_prefs or {}).get("wake_time", "07:00")), "%H:%M"
        )
    except ValueError:
        wake = datetime.strptime("07:00", "%H:%M")
    bed = wake - timedelta(hours=metrics.sleep_target_hours)
    return Plan(
        days=days,
        engine="gemini" if choices else "catalogue",
        optimised_days=optimised_days,
        rationale=explain(choices, adaptation, profile.goal_type),
        adaptation=adaptation,
        daily_calories=target,
        daily_water_ml=metrics.water_target_ml,
        sleep_duration=metrics.sleep_target_hours,
        sleep_schedule={"bed": bed.strftime("%H:%M"), "wake": wake.strftime("%H:%M")},
        constraints_applied=constraints,
        recommendations=[
            TIPS[choices.sleep_tip if choices else "consistent"],
            "Check serving sizes and avoid foods that do not suit you.",
        ],
    ).model_dump()


def build_seven_day_plan(
    *,
    profile,
    daily_calorie_target,
    water_target_ml,
    sleep_target_hours,
    foods,
    exercises,
):
    metrics = SimpleNamespace(
        macro_targets=macro_goals(daily_calorie_target, profile.goal_type, profile.activity_level, profile.weight_kg)
        if daily_calorie_target else {},
        daily_calorie_target=daily_calorie_target,
        water_target_ml=water_target_ml,
        sleep_target_hours=sleep_target_hours,
    )
    return assemble(
        profile,
        metrics,
        options(profile, daily_calorie_target, foods, exercises),
        {},
        [],
        None,
        0,
    )


async def create_plan(db, profile, metrics, *, next_week=False):
    if not metrics:
        raise ValueError("Save your profile to calculate targets first.")
    metrics = await live_metrics(db, profile, metrics)
    foods = (
        await db.scalars(
            select(FoodItem).where(FoodItem.source == SOURCE).order_by(FoodItem.id)
        )
    ).all()
    exercises = (
        await db.scalars(select(ExerciseItem).order_by(ExerciseItem.name))
    ).all()
    opts = options(profile, metrics.daily_calorie_target, foods, exercises)
    pools, moves, active, count, _ = opts
    scores, adaptation = await history(db, profile.user_id, foods, moves)
    choices = await choose(profile, pools, moves, active, count, metrics, scores)
    week = (date.today() - date(2024, 1, 1)).days // 7 + int(next_week)
    return assemble(profile, metrics, opts, scores, adaptation, choices, week)
