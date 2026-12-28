from uuid import UUID

import httpx
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.db.models import User
from app.db.session import get_db

bearer_scheme = HTTPBearer(auto_error=False)


async def auth_request(token: str, delete_id: str | None = None):
    settings = get_settings()
    key = settings.supabase_secret_key if delete_id else settings.supabase_publishable_key
    if not key or not settings.supabase_url.startswith("https://"):
        raise HTTPException(503, "Configure Supabase Auth on the API server.")
    path = f"admin/users/{delete_id}" if delete_id else "user"
    headers = {"apikey": key}
    if not delete_id:
        headers["Authorization"] = f"Bearer {token}"
    try:
        async with httpx.AsyncClient(timeout=10) as client:
            response = await client.request("DELETE" if delete_id else "GET",
                f"{settings.supabase_url.rstrip('/')}/auth/v1/{path}", headers=headers)
    except httpx.RequestError:
        raise HTTPException(503, "Authentication unavailable.")
    if response.status_code in (401, 403, 404) and not delete_id:
        raise HTTPException(401, "Sign in again.")
    if not response.is_success:
        raise HTTPException(503, "Supabase account request failed.")
    return None if delete_id else response.json()


async def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    if not creds:
        raise HTTPException(401, "Missing authentication token")
    identity = await auth_request(creds.credentials)
    if not identity.get("email_confirmed_at") or not identity.get("email"):
        raise HTTPException(403, "Verify your email first.")
    uid = str(UUID(identity["id"]))
    # Reapply the verified identity after every commit, including refresh().
    @event.listens_for(db.sync_session, "after_begin")
    def scope(session, transaction, connection):
        if connection.dialect.name == "postgresql":
            connection.execute(text("select set_config('fit.uid', :uid, true)"), {"uid": uid})

    name = str((identity.get("user_metadata") or {}).get("full_name") or "").strip()[:120]
    email = identity["email"]
    user = await db.get(User, uid)
    if user is None:
        user = User(id=uid)
        db.add(user)
    elif user.status != "active":
        raise HTTPException(403, "Inactive account")
    if user.email != email or user.full_name != name:
        user.email, user.full_name = email, name or email.split("@")[0][:120]
        await db.commit()
    return user
