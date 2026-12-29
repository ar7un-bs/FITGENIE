from fastapi import FastAPI
from fastapi.testclient import TestClient
from app import android_updates as updates


def test_update_protocol(monkeypatch):
    app = FastAPI()
    app.include_router(updates.router)
    client = TestClient(app)
    endpoint = "/android-update"
    headers = {"expo-platform": "android", "expo-runtime-version": "native1"}
    path = "a" * 64 + ".hbc"

    async def manifest():
        return {"id": "build1", "runtimeVersion": "native1",
                "launchAsset": {"url": path}, "assets": [{"url": "b" * 64 + ".png"}]}

    monkeypatch.setattr(updates, "load_manifest", manifest)
    r = client.get(endpoint, headers=headers)
    assert r.status_code == 200
    assert r.headers["expo-protocol-version"] == "1"
    assert "no-store" in r.headers["cache-control"]
    assert r.json()["launchAsset"]["url"] == f"{updates.ORIGIN}/{path}"
    assert r.json()["assets"][0]["url"].startswith(updates.ORIGIN + "/")
    for change in [{"expo-platform": "ios"}, {"expo-runtime-version": "native2"},
                   {"expo-current-update-id": "build1"}]:
        r = client.get(endpoint, headers=headers | change)
        assert r.status_code == 204 and not r.content
        assert r.headers["expo-protocol-version"] == "1"
    path = "https://example.org/bundle"
    assert client.get(endpoint, headers=headers).status_code == 503
