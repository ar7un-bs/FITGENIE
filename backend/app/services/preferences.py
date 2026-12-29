"""Local preference models. Only the caller's confirmed choices and explicit skips count."""

from collections import Counter
from datetime import date, timedelta
from sqlalchemy import select
from app.db.models import MealLog, MealLogItem, WorkoutSession, WorkoutSet


def rank_portions(pools, target, macros, shares):
    """Content-based ranking before a user has enough logs for personalisation.

    Compare nutrients at the planned portion to that slot's share of the
    user's targets. A small serving-size penalty breaks near ties. All foods
    have already passed the diet, exclusion and serving-size filters.
    """
    from sklearn.metrics.pairwise import cosine_similarity

    goal = [macros.get(k, 0) * weight for k, weight in
            (("protein_g", 4), ("carbs_g", 4), ("fats_g", 9))]
    if not sum(goal):
        return {}
    # Filtered foods can appear in both lunch and dinner. Score each slot
    # separately because the recommended quantities differ.
    result = {}
    for slot, pool in pools.items():
        nutrients = [[f.protein_g * 4, f.carbs_g * 4, f.fats_g * 9] for f in pool]
        similarities = cosine_similarity(nutrients, [goal]).ravel()
        for f, similarity in zip(pool, similarities):
            ratio = target * shares[slot] / f.calories_per_ref
            result[slot, f.id] = float(similarity) - 0.10 * abs(1 - ratio)
    return result


def rank_history(foods, exercises, meals, sessions):
    from sklearn.feature_extraction import DictVectorizer
    from sklearn.metrics.pairwise import cosine_similarity
    from sklearn.linear_model import LogisticRegression

    scores = {}
    notes = []
    # Positive-only content profile. Missing logs are never treated as a dislike.
    counts = Counter(fid for _, fid in meals)
    if foods and len({day for day, _ in meals}) >= 4:
        features = [{"ingredient:" + k: 1 for k in f.allergen_tags} for f in foods]
        matrix = DictVectorizer().fit_transform(features)
        weights = [counts[f.id] for f in foods]
        if sum(weights):
            centroid = (matrix.T @ weights).reshape(1, -1)
            similarity = cosine_similarity(matrix, centroid).ravel()
            scores.update({f.id: float(s) for f, s in zip(foods, similarity)})
            notes.append("meal similarity")

    # One label per exercise per logged session. Repeated sets have no extra weight.
    def features_for(e):
        return {
            "exercise": e.id,
            "level": e.difficulty,
            "group": e.muscle_group or "unknown",
        }

    lookup = {e.id: e for e in exercises}
    observations = {}
    for session, eid, skipped in sessions:
        if eid in lookup:
            observations[session, eid] = max(
                observations.get((session, eid), 0), int(not skipped)
            )
    if (
        len(observations) >= 8
        and len({s for s, _ in observations}) >= 4
        and len(set(observations.values())) == 2
    ):
        vectorizer = DictVectorizer()
        x = vectorizer.fit_transform(
            [features_for(lookup[eid]) for _, eid in observations]
        )
        model = LogisticRegression(max_iter=200, random_state=0).fit(
            x, list(observations.values())
        )
        proba = model.predict_proba(
            vectorizer.transform([features_for(e) for e in exercises])
        )[:, 1]
        scores.update({e.id: float(s) for e, s in zip(exercises, proba)})
        notes.append("exercise completion")
    return scores, notes


async def history(db, uid, foods, exercises):
    today = date.today()
    start = today - timedelta(days=27)
    meals = (
        await db.execute(
            select(MealLog.log_date, MealLogItem.food_id)
            .join(MealLogItem, MealLog.id == MealLogItem.meal_id)
            .where(
                MealLog.user_id == uid,
                MealLog.confirmed.is_(True),
                MealLog.log_date.between(start, today),
                MealLogItem.food_id.in_([f.id for f in foods]),
            )
        )
    ).all()
    sessions = (
        await db.execute(
            select(WorkoutSession.id, WorkoutSet.exercise_id, WorkoutSet.skipped)
            .join(WorkoutSet, WorkoutSession.id == WorkoutSet.session_id)
            .where(
                WorkoutSession.user_id == uid,
                WorkoutSession.log_date.between(start, today),
                WorkoutSession.status.in_(["partial", "completed"]),
            )
        )
    ).all()
    if not meals and not sessions:
        return {}, []
    return rank_history(foods, exercises, meals, sessions)
