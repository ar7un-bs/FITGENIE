"""Serve Expo Updates protocol v1 metadata for the Android preview."""
import re

import httpx
from fastapi import APIRouter, Header, HTTPException, Response
from fastapi.responses import JSONResponse

router = APIRouter()
# Pin this to the static site for this repo. Never derive an upstream from a request.
ORIGIN = "https://fitgenie-android-sync.onrender.com"
HEADERS = {
    "expo-protocol-version": "1",
    "expo-sfv-version": "0",
    "cache-control": "private, no-store",
}


async def load_manifest():
    async with httpx.AsyncClient(timeout=8.0) as client:
        result = await client.get(f"{ORIGIN}/manifest.json")
        result.raise_for_status()
        return result.json()


@router.get("/android-update", include_in_schema=False)
async def android_update(
    expo_platform: str = Header(default=""),
    expo_runtime_version: str = Header(default=""),
    expo_current_update_id: str = Header(default=""),
):
    if expo_platform != "android" or not expo_runtime_version:
        return Response(status_code=204, headers=HEADERS)
    try:
        data = await load_manifest()
        if data["runtimeVersion"] != expo_runtime_version or data["id"] == expo_current_update_id:
            return Response(status_code=204, headers=HEADERS)
        for item in [data["launchAsset"], *data["assets"]]:
            if not re.fullmatch(r"[a-f0-9]{64}\.[a-zA-Z0-9]+", item["url"]):
                raise ValueError("Invalid asset path")
            item["url"] = f"{ORIGIN}/{item['url']}"
        return JSONResponse(data, headers=HEADERS)
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as exc:
        raise HTTPException(status_code=503, detail="Android update unavailable") from exc
