"""Run against a local development instance only."""

import os
import uuid
from pathlib import Path

import httpx

from backend.demo import DOCUMENTS, document

token = Path(".local/admin.key").read_text().strip()
auth = {"Authorization": "Bearer " + token}
with httpx.Client(
    base_url=os.getenv("SCHOOL_TEST_URL", "http://127.0.0.1:8016"), trust_env=False
) as client:
    assert client.get("/").status_code == 200
    assert client.get("/api/submissions").status_code == 401
    title = "Smoke " + uuid.uuid4().hex
    post = {"section": "Notices", "title": title}
    assert client.post("/api/posts", json=post).status_code == 401
    pid = (
        client.post("/api/posts", headers=auth, json=post)
        .raise_for_status()
        .json()["id"]
    )
    url = f"/api/posts/{pid}"
    try:
        post["title"] += " updated"
        client.put(url, headers=auth, json=post).raise_for_status()
        assert any(p["title"] == post["title"] for p in client.get("/api/posts").json())
    finally:
        client.delete(url, headers=auth).raise_for_status()
    for category in ["Admissions", "Contact", "Career"]:
        data = {
            "category": category,
            "name": title,
            "contact": "test@example.org",
            "message": "Testing",
        }
        if category == "Admissions":
            data.update(contact="9800000000", parent_name="Test", grade=5)
        pdf = document(*DOCUMENTS["reading-log"])
        files = {"file": ("sample.pdf", pdf)} if category == "Career" else None
        client.post("/api/apply", data=data, files=files).raise_for_status()
        mail = client.get("/api/submissions", headers=auth).json()
        mid = next(m["id"] for m in mail if m["name"] == title)
        url = f"/api/submissions/{mid}"
        try:
            assert client.patch(url, headers=auth).json()[0]["reviewed"]
            if files:
                assert client.get(url + "/file").status_code == 401
                assert client.get(url + "/file", headers=auth).content == pdf
        finally:
            client.delete(url, headers=auth).raise_for_status()
print("Local smoke tests passed")
