"""Local integration check. Requires python run.py and the default key."""

import os
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from uuid import uuid4
from xml.etree import ElementTree

import httpx

from backend.app.services.calendar import NEPAL, bs_label
from backend.app.tasks.demo import DOCUMENTS, document


def check(client):
    auth = {"Authorization": "Bearer " + Path(".local/admin.key").read_text().strip()}
    demo = "Phase 2 <&> " + str(uuid4())
    assert bs_label(date(2027, 1, 14)) == "२०८३ पुस ३०"
    assert bs_label(date(2026, 4, 14)) == "२०८३ वैशाख १"
    time = datetime(2026, 12, 15, 18, 15, tzinfo=UTC)
    assert bs_label(time.astimezone(NEPAL).date()) == "२०८३ पुस १"
    assert bs_label((time - timedelta(seconds=1)).astimezone(NEPAL).date()) == "२०८३ मंसिर २९"

    media_url = "/api/admin/media"
    assert client.get("/api/admin/posts").status_code == 401
    test = {"file": ("broken.pdf", b"%PDF-fake", "application/pdf")}
    assert client.post(media_url, files=test).status_code == 401
    assert client.post(media_url, headers=auth, files=test).status_code == 422
    data = document(*DOCUMENTS["reading-log"])
    pdf = (
        client.post(media_url, headers=auth, files={"file": ("sample.pdf", data)})
        .raise_for_status()
        .json()
    )
    pic = (
        client.post(
            media_url,
            headers=auth,
            files={"file": ("picture.png", Path("frontend/public/logo.png").read_bytes())},
        )
        .raise_for_status()
        .json()
    )
    asset = "/api/media/" + pdf["id"]
    assert client.get(asset).status_code == 404
    post = {
        "section": "Notices",
        "title": demo,
        "body": "Test notice",
        "status": "draft",
        "files": [{"id": pdf["id"]}, {"id": pic["id"]}],
    }
    assert client.post("/api/posts", headers=auth, json=post).status_code == 422
    post["files"][1]["alt"] = "School logo"
    pid = client.post("/api/posts", headers=auth, json=post).raise_for_status().json()["id"]
    path = f"/api/posts/{pid}"
    detail = f"/api/notices/{pid}"

    def feed():
        rss = ElementTree.fromstring(client.get("/rss.xml").raise_for_status().content)
        return [row.findtext("title") for row in rss.findall("channel/item")]

    def private():
        assert client.get(detail).status_code == 404
        assert client.get(asset).status_code == 404
        assert all(p["id"] != pid for p in client.get("/api/posts").json())
        assert demo not in feed()

    try:
        private()
        post.update(
            status="scheduled", publish_at=(datetime.now(NEPAL) + timedelta(hours=2)).isoformat()
        )
        client.put(path, json=post, headers=auth).raise_for_status()
        private()
        post.update(status="published", publish_at=None)
        client.put(path, json=post, headers=auth).raise_for_status()
        row = client.get(detail).raise_for_status().json()
        assert row["title"] == demo and len(row["files"]) == 2
        assert demo in feed()
        params = {"q": demo, "start": row["published_day"], "end": row["published_day"]}
        assert client.get("/api/notices", params=params).json()["total"] == 1
        assert client.get("/api/downloads", params=params).json()["total"] == 1
        assert client.get(asset + "?download=true").content == data
        assert client.get("/api/media/" + pic["id"] + "?size=small").content.startswith(b"RIFF")
        client.post(detail + "/view").raise_for_status()
        admin = client.get("/api/admin/posts", headers=auth).json()["items"]
        saved = next(p for p in admin if p["id"] == pid)
        assert saved["downloads"] == 1 and saved["views"] == 1
        assert not set(feed()).intersection(p["title"] for p in admin if p["demo"])
        post["status"] = "draft"
        client.put(path, json=post, headers=auth).raise_for_status()
        private()
    finally:
        client.delete(path, headers=auth).raise_for_status()
    assert client.get(asset).status_code == 404


def main():
    with httpx.Client(
        base_url=os.getenv("SCHOOL_TEST_URL", "http://127.0.0.1:8016"), trust_env=False, timeout=25
    ) as client:
        check(client)
    print("Publishing and media checks passed")


if __name__ == "__main__":
    main()
