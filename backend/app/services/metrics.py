from dataclasses import dataclass

ACTIVITY_FACTORS: dict[str, float] = {
    "sedentary": 1.2,
    "light": 1.375,
    "moderate": 1.55,
    "active": 1.725,
    "very_active": 1.9,
}

GOAL_CALORIE_DELTA: dict[str, int] = {
    "fat_loss": -400,
    "muscle_gain": 300,
    "general_fitness": 0,
    "maintenance": 0,
}


@dataclass(frozen=True)
class ComputedMetrics:
    is_eligible: bool
    bmi: float | None
    bmr: float | None
    tdee: float | None
    daily_calorie_target: int | None
    macro_targets: dict[str, int]
    water_target_ml: int
    sleep_target_hours: float
    note: str


def hydration(weight, activity, hot=False):
    """Approximate tracking goal only. These offsets are design heuristics."""
    extra = {"light": 100, "moderate": 200, "active": 300, "very_active": 400}
    ml = weight * 32 + extra.get(activity, 0) + (200 if hot else 0)
    return max(1500, min(3500, round(ml / 50) * 50))


def macro_goals(kcal, goal, activity, weight):
    # Starting estimates for eligible adults, not individual prescriptions.
    training = activity in ("active", "very_active")
    grams_per_kg = {"muscle_gain": 1.6, "fat_loss": 1.3}.get(goal, 1.2 if training else 1.0)
    # Bound protein to 10–25% of energy. Give the remainder to carbohydrate
    # after reserving 25–30% for fat.
    protein = max(kcal * .10 / 4, min(weight * grams_per_kg, kcal * .25 / 4))
    fat_kcal = kcal * (.25 if training else .30)
    return dict(protein_g=round(protein),
                carbs_g=round((kcal - fat_kcal) / 4 - protein),
                fats_g=round(fat_kcal / 9))


def compute_health_metrics(
    *,
    age: int,
    gender: str,
    height_cm: float,
    weight_kg: float,
    activity_level: str,
    goal_type: str,
    safety_flags: list[str],
    hot_environment: bool = False,
) -> ComputedMetrics:
    """Compute BMI, Mifflin-St Jeor BMR, TDEE, macros, and conservative hydration targets.

    Returns estimates only (not medical diagnoses). Users under 18 or with flagged
    safety concerns receive general guidance without automated restrictive targets.
    """
    is_eligible = age >= 18 and len(safety_flags) == 0
    if not is_eligible:
        return ComputedMetrics(
            is_eligible=False,
            bmi=None,
            bmr=None,
            tdee=None,
            daily_calorie_target=None,
            macro_targets={},
            water_target_ml=2000,
            sleep_target_hours=7.5,
            note="Eligibility or safety check flagged: general wellness tracking only; consult a qualified professional.",
        )

    height_m = height_cm / 100.0
    bmi = round(weight_kg / (height_m * height_m), 1)

    water_target_ml = hydration(weight_kg, activity_level, hot_environment)
    sleep_default = 7.5 if age >= 65 else 8.0

    if gender == "opt_out":
        return ComputedMetrics(
            is_eligible=True,
            bmi=bmi,
            bmr=None,
            tdee=None,
            daily_calorie_target=None,
            macro_targets={},
            water_target_ml=water_target_ml,
            sleep_target_hours=sleep_default,
            note="BMR/TDEE opted out; BMI and general wellness tracking enabled.",
        )

    sex_offset = 5.0 if gender.lower() == "male" else -161.0
    bmr = round((10.0 * weight_kg) + (6.25 * height_cm) - (5.0 * age) + sex_offset, 1)
    factor = ACTIVITY_FACTORS.get(activity_level, 1.55)
    tdee = round(bmr * factor, 1)

    delta = GOAL_CALORIE_DELTA.get(goal_type, 0)
    target_calories = max(1200, int(round(tdee + delta)))

    return ComputedMetrics(
        is_eligible=True,
        bmi=bmi,
        bmr=bmr,
        tdee=tdee,
        daily_calorie_target=target_calories,
        macro_targets=macro_goals(target_calories, goal_type, activity_level, weight_kg),
        water_target_ml=water_target_ml,
        sleep_target_hours=sleep_default,
        note="Estimated targets for general wellness only, not a medical diagnosis.",
    )
