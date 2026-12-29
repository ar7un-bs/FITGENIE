from datetime import date
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.db.models import MetricSnapshot, Recommendation, User, UserProfile
from app.db.session import get_db
from app.schemas.all import PlanResponse
from app.services.planner import create_plan

router = APIRouter(prefix="/plans", tags=["Plans"])


@router.post(
    "/generate", response_model=PlanResponse, status_code=status.HTTP_201_CREATED
)
async def generate_plan(
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    profile = (
        await db.execute(select(UserProfile).where(UserProfile.user_id == user.id))
    ).scalar_one_or_none()
    if profile is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Complete your profile before generating a plan.",
        )
    if not profile.is_eligible:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Automated personalized plans are disabled due to eligibility/safety flags.",
        )

    snapshot = (
        await db.execute(
            select(MetricSnapshot)
            .where(MetricSnapshot.user_id == user.id)
            .order_by(MetricSnapshot.recorded_at.desc())
            .limit(1)
        )
    ).scalar_one_or_none()

    try:
        plan_json = await create_plan(db, profile, snapshot)
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail=str(exc)
        )

    max_ver = (
        await db.execute(
            select(func.coalesce(func.max(Recommendation.version), 0)).where(
                Recommendation.user_id == user.id
            )
        )
    ).scalar_one()

    explanation = "Your Kerala week includes a fruit snack each day. "
    if plan_json["engine"] == "gemini":
        explanation += "Gemini helped select meals and exercises."
    else:
        explanation += "Meal portions and workouts reflect your profile."
    if plan_json["adaptation"]:
        explanation += " Adapted using " + " and ".join(plan_json["adaptation"]) + "."

    rec = Recommendation(
        user_id=user.id,
        metric_snapshot_id=snapshot.id if snapshot else None,
        version=int(max_ver) + 1,
        status="draft",
        plan_json=plan_json,
        explanation=explanation,
    )
    db.add(rec)
    await db.commit()
    await db.refresh(rec)
    return rec


@router.get("/active", response_model=PlanResponse)
async def get_active_plan(
    user: User = Depends(get_current_user), db: AsyncSession = Depends(get_db)
):
    rec = (
        await db.execute(
            select(Recommendation).where(
                Recommendation.user_id == user.id, Recommendation.status == "active"
            )
        )
    ).scalar_one_or_none()
    if rec is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND, detail="No active plan found."
        )
    return rec


@router.post("/{plan_id}/activate", response_model=PlanResponse)
async def activate_plan(
    plan_id: str,
    user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rec = (
        await db.execute(
            select(Recommendation).where(
                Recommendation.id == plan_id, Recommendation.user_id == user.id
            )
        )
    ).scalar_one_or_none()
    if rec is None or rec.status not in ("draft", "active"):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Plan not available. Generate a new draft.",
        )

    # Archive previous active plan(s) and activate this one atomically
    await db.execute(
        update(Recommendation)
        .where(Recommendation.user_id == user.id, Recommendation.status == "active")
        .values(status="archived")
    )
    rec.status = "active"
    rec.effective_from = date.today()
    await db.commit()
    await db.refresh(rec)
    return rec
