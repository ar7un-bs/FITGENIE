"""Google can suggest catalogue IDs. It cannot write portions or prescribe targets."""

import json
from typing import Literal
import httpx
from pydantic import BaseModel, ConfigDict, Field
from app.core.config import get_settings


class WeekChoices(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    breakfast: list[str] = Field(min_length=7, max_length=7)
    lunch: list[str] = Field(min_length=7, max_length=7)
    snack: list[str] = Field(min_length=7, max_length=7)
    dinner: list[str] = Field(min_length=7, max_length=7)
    workout: list[list[str]] = Field(min_length=7, max_length=7)
    sleep_tip: Literal["consistent", "wind_down", "quiet"]


TIPS = {
    "consistent": "Keep your wake time consistent throughout the week.",
    "wind_down": "Allow some screen-free time before bed.",
    "quiet": "Keep your sleeping space quiet and comfortable.",
}


async def choose(profile, pools, exercises, active, count, metrics, scores):
    settings = get_settings()
    if (profile.dietary_prefs or {}).get(
        "plan_ai"
    ) is not True or not settings.gemini_api_key:
        return None
    context = {
        "goal": profile.goal_type,
        "level": profile.workout_level,
        "targets": {
            k: getattr(metrics, k)
            for k in (
                "bmr",
                "tdee",
                "daily_calorie_target",
                "macro_targets",
                "water_target_ml",
                "sleep_target_hours",
            )
        },
        "active_day_indices": sorted(active),
        "exercises_per_active_day": count,
        "meals": {
            k: [
                (
                    f.id,
                    f.name,
                    round(100 * f.protein_g / f.calories_per_ref, 1),
                    round(scores.get(f.id, 0), 2),
                )
                for f in pool
            ]
            for k, pool in pools.items()
        },
        "exercises": [(e.id, e.name, round(scores.get(e.id, 0), 2)) for e in exercises],
    }
    prompt = (
        "Choose a varied Monday to Sunday week. Return seven IDs per meal slot from its own list. "
        "Rows are ID, name, protein per 100 kcal, preference. Prefer distinct lunch and dinner, "
        "balance protein and variety. Choose only listed exercise IDs, no duplicates per day. "
        "Workout is seven arrays, [] on rest days, Monday index 0. Account for preferences and goal. "
        "Pick a sleep habit from the enum. Do not generate quantities. Catalogue data follows. "
        + json.dumps(context)
    )
    try:
        async with httpx.AsyncClient(timeout=15) as client:
            response = await client.post(
                "https://generativelanguage.googleapis.com/v1beta/interactions",
                headers={
                    "x-goog-api-key": settings.gemini_api_key,
                    "Api-Revision": "2026-05-20",
                },
                json={
                    "model": settings.gemini_model,
                    "store": False,
                    "input": prompt,
                    "response_format": {
                        "type": "text",
                        "mime_type": "application/json",
                        "schema": WeekChoices.model_json_schema(),
                    },
                },
            )
            response.raise_for_status()
            data = response.json()
        if data.get("status") != "completed":
            return None
        payload = "".join(
            part["text"]
            for step in data["steps"]
            if step["type"] == "model_output"
            for part in step["content"]
            if part["type"] == "text"
        )
        choices = WeekChoices.model_validate_json(payload)
        for slot, pool in pools.items():
            if set(getattr(choices, slot)) - {f.id for f in pool}:
                return None
        for d, items in enumerate(choices.workout):
            if (
                len(items) != (count if d in active else 0)
                or len(set(items)) != len(items)
                or set(items) - {e.id for e in exercises}
            ):
                return None
        return choices
    except (
        httpx.HTTPError,
        ValueError,
        KeyError,
        TypeError,
        AttributeError,
        ImportError,
    ):
        return None
