"""Current wellness estimates. No writes to historical metric snapshots."""
from datetime import datetime, timedelta
from types import SimpleNamespace
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from sqlalchemy import select

from app.db.models import HabitLog
from app.core.config import get_settings
from app.services.metrics import hydration, macro_goals


def sleep_estimate(age, nights, wake):
    # The forecast describes behaviour, not biological need. Only the routine
    # target is bounded. The 9 h ceiling for younger adults is a product default.
    samples = [h for h in nights if h is not None and 0 < h <= 24][-7:]
    prediction = None
    if len(samples) >= 3:
        weights = range(1, len(samples) + 1)
        prediction = round(sum(w * h for w, h in zip(weights, samples)) / sum(weights), 1)
    upper = 8 if age >= 65 else 9
    target = 7.5 if age >= 65 else 8.0
    if prediction is not None:
        # Do not turn chronic short sleep into a recommended short night.
        target = max(target, min(upper, round(prediction * 2) / 2))
    try:
        morning = datetime.strptime(str(wake), "%H:%M")
    except ValueError:
        morning = datetime.strptime("07:00", "%H:%M")
    return dict(
        sleep_target_hours=target, sleep_forecast_hours=prediction,
        sleep_nights=len(samples),
        sleep_schedule={"bed": (morning - timedelta(hours=target)).strftime("%H:%M"),
                        "wake": morning.strftime("%H:%M")},
    )


async def live_metrics(db, profile, snapshot):
    fields = ("bmr", "tdee", "bmi", "daily_calorie_target", "macro_targets",
              "water_target_ml", "sleep_target_hours", "rule_version")
    values = {k: getattr(snapshot, k) for k in fields}
    if not profile.is_eligible or profile.age < 18 or profile.safety_flags:
        return SimpleNamespace(**values)
    values["rule_version"] = get_settings().rule_version
    prefs = profile.dietary_prefs or {}
    try:
        zone = ZoneInfo(profile.timezone or "Asia/Kolkata")
    except (ZoneInfoNotFoundError, ValueError):
        zone = ZoneInfo("UTC")
    today = datetime.now(zone).date()
    rows = await db.execute(
        select(HabitLog.local_date, HabitLog.value).where(
            HabitLog.user_id == profile.user_id, HabitLog.kind == "sleep",
            HabitLog.local_date.between(today - timedelta(days=13), today)
        ).order_by(HabitLog.local_date, HabitLog.occurred_at, HabitLog.id)
    )
    # A correction replaces the previous entry for that night.
    values.update(sleep_estimate(profile.age, list(dict(rows.all()).values()),
                                 prefs.get("wake_time", "07:00")))
    values["water_target_ml"] = hydration(profile.weight_kg, profile.activity_level,
                                          prefs.get("hot_environment") is True)
    if snapshot.daily_calorie_target:
        values["macro_targets"] = macro_goals(snapshot.daily_calorie_target,
                                              profile.goal_type, profile.activity_level, profile.weight_kg)
    return SimpleNamespace(**values)
