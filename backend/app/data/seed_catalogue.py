import json
from pathlib import Path
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models import ExerciseItem, FoodItem

SEED_FOODS = [
    {k: v for k, v in recipe.items() if k != "ingredients"}
    for recipe in json.loads(
        Path(__file__).with_name("recipes.json").read_text(encoding="utf-8")
    )
]


SEED_EXERCISES = [
    {
        "name": "Bodyweight Squat",
        "difficulty": "beginner",
        "required_equipment": [],
        "muscle_group": "legs",
        "instructions": "Stand with feet shoulder-width apart, brace core, lower hips back and down until thighs are near parallel, then drive through heels to stand.",
        "substitutions": ["Chair Squat", "Wall Sit"],
        "pose_rule_id": "squat",
    },
    {
        "name": "Push-Up",
        "difficulty": "beginner",
        "required_equipment": [],
        "muscle_group": "chest_arms",
        "instructions": "Place hands slightly wider than shoulders, keep body in a straight line from head to heels, lower chest toward floor with elbows at ~45 deg, and press back up.",
        "substitutions": ["Incline Push-Up", "Knee Push-Up"],
        "pose_rule_id": "pushup",
    },
    {
        "name": "Glute Bridge",
        "difficulty": "beginner",
        "required_equipment": [],
        "muscle_group": "glutes_core",
        "instructions": "Lie on your back with knees bent and feet flat. Drive through heels to lift hips until shoulders, hips, and knees align; pause and lower slowly.",
        "substitutions": ["Marching Bridge"],
        "pose_rule_id": None,
    },
    {
        "name": "Forearm Plank",
        "difficulty": "beginner",
        "required_equipment": [],
        "muscle_group": "core",
        "instructions": "Rest on forearms with elbows under shoulders, brace core and glutes, and hold a neutral spine without sagging hips.",
        "substitutions": ["Knee Plank"],
        "pose_rule_id": None,
    },
    {
        "name": "Reverse Lunge",
        "difficulty": "intermediate",
        "required_equipment": [],
        "muscle_group": "legs",
        "instructions": "Step one foot backward, lower back knee toward the floor keeping front shin vertical, then push through front heel to return.",
        "substitutions": ["Bodyweight Squat"],
        "pose_rule_id": None,
    },
    {
        "name": "Dumbbell Goblet Squat",
        "difficulty": "intermediate",
        "required_equipment": ["dumbbells"],
        "muscle_group": "legs",
        "instructions": "Hold a dumbbell vertically at chest height, squat down with upright torso, and press back up.",
        "substitutions": ["Bodyweight Squat"],
        "pose_rule_id": "squat",
    },
    {
        "name": "Dumbbell Bent-Over Row",
        "difficulty": "intermediate",
        "required_equipment": ["dumbbells"],
        "muscle_group": "back",
        "instructions": "Hinge at hips with a flat back, pull dumbbells toward lower ribs squeezing shoulder blades, and lower with control.",
        "substitutions": ["Superman Hold"],
        "pose_rule_id": None,
    },
    {
        "name": "Resistance Band Pull-Apart",
        "difficulty": "beginner",
        "required_equipment": ["resistance_band"],
        "muscle_group": "back_shoulders",
        "instructions": "Hold band at shoulder height with straight arms and pull outward until band touches chest, then return slowly.",
        "substitutions": ["Prone Y-T Raises"],
        "pose_rule_id": None,
    },
]


async def ensure_seed_catalogue(db: AsyncSession) -> None:
    """Add missing versioned recipe IDs without changing meals already logged."""
    ids = set((await db.scalars(select(FoodItem.id))).all())
    for f in SEED_FOODS:
        if f["id"] not in ids:
            db.add(FoodItem(**f))
    if await db.scalar(select(ExerciseItem.id).limit(1)) is None:
        db.add_all(ExerciseItem(**e) for e in SEED_EXERCISES)
    await db.commit()
