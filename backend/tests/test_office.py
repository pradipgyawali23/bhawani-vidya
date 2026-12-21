"""Integration checks using an isolated PostgreSQL schema and in-process mail doubles."""

import os
from secrets import token_hex
from unittest.mock import patch
from uuid import uuid4

import psycopg
from fastapi.testclient import TestClient
from psycopg import sql
from psycopg.conninfo import make_conninfo


def run_checks():
    from backend.app.core.security import COOKIE
    from backend.app.database.session import query
    from backend.app.main import app
    from backend.app.services import email as mail
    from backend.app.tasks import cleanup as office
    from backend.app.tasks.demo import DOCUMENTS, document

    admin = {
        "name": "Test administrator",
        "email": "admin@example.org",
        "role": "admin",
        "password": token_hex(12),
    }
    ed = {
        "name": "Test editor",
        "email": "editor@example.org",
        "role": "editor",
        "password": token_hex(12),
    }
    key = os.environ["ADMIN_KEY"]
    login = "/api/auth/login"
    users = "/api/admin/users"
    with TestClient(app) as client, patch.object(mail, "send") as sender:

        def sign_in(row):
            result = client.post(
                login, json=dict(email=row["email"], password=row["password"], new_password=token_hex(12))
            ).raise_for_status()
            assert (
                "HttpOnly" in result.headers["set-cookie"]
                and "Max-Age=28800" in result.headers["set-cookie"]
            )
            return result.json()

        for path in [
            users,
            "/api/admin/activity",
            "/api/admin/stats",
            "/api/admin/inbox",
            "/api/admin/bin",
        ]:
            assert client.get(path).status_code == 401
        assert (
            client.post(
                login, headers={"origin": "https://example.org"}, json={"password": key}
            ).status_code
            == 403
        )
        sign_in({"email": "", "password": key})
        assert client.post(users, json={**ed, "password": "short"}).status_code == 422
        for row in (admin, ed):
            saved = client.post(users, json=row).raise_for_status().json()
            assert not any("password" in k for k in saved)
            row["id"] = saved["id"]
        assert client.post(users, json={k: v for k, v in ed.items() if k != "id"}).status_code == 409
        assert sign_in(ed)["role"] == "editor"
        assert client.get(users).status_code == 403
        assert client.put("/api/admin/demo?enabled=true").status_code == 403
        assert (
            client.put(
                "/api/admin/settings", json={"site_title": "Test", "description": "Example only"}
            ).status_code
            == 403
        )
        form = {
            "category": "Admissions",
            "name": "Test student",
            "message": "Application question",
            "contact": "9800000000",
            "parent_name": "Test parent",
            "grade": "8",
            "email": "family@example.org",
        }
        assert client.post("/api/apply", data={**form, "grade": "15"}).status_code == 422
        assert client.post("/api/apply", data={**form, "website": "spam"}).status_code == 422
        data = document(*DOCUMENTS["reading-log"])
        assert (
            client.post("/api/enquiries", data=form, files={"file": ("demo.pdf", data)}).status_code
            == 201
        )
        assert sender.call_count == 1 and "Test student" not in sender.call_args.args[0]["body"]
        message = client.get("/api/admin/inbox").json()[0]
        assert message["grade"] == 8 and message["history"][0]["state"] == "sent"
        sid = message["id"]
        path = f"/api/submissions/{sid}"
        assert client.patch(path, json={"status": "seen", "note": "Checked"}).is_success
        sender.side_effect = OSError()
        assert not client.post(path + "/reply", json={"body": "Example response"}).json()["sent"]
        row = client.get("/api/admin/inbox").json()[0]
        assert row["status"] == "seen" and row["note"] == "Checked"
        sender.side_effect = None
        retry = f"/api/admin/outgoing/{row['history'][0]['id']}/retry"
        assert client.post(retry).json()["sent"]
        assert client.post(retry).status_code == 409
        assert client.get("/api/admin/inbox").json()[0]["status"] == "replied"
        client.delete(path).raise_for_status()
        assert client.get(path + "/file").status_code == 404
        client.post(f"/api/admin/bin/submissions/{sid}/restore").raise_for_status()
        assert client.get(path + "/file").content == data
        post = {"section": "Notices", "title": "Practice", "files": []}
        file = (
            client.post("/api/admin/media", files={"file": ("sample.pdf", data)})
            .raise_for_status()
            .json()
        )
        post["files"] = [{"id": file["id"]}]
        pid = client.post("/api/admin/posts", json=post).raise_for_status().json()["id"]
        url = f"/api/notices/{pid}"
        asset = "/api/media/" + file["id"]
        client.post(url + "/view")
        client.get(asset + "?download=true").raise_for_status()
        stats = client.get("/api/admin/stats").json()
        assert stats["top"][0]["views"] == stats["top"][0]["downloads"] == 1
        for restore in (True, False):
            client.delete(f"/api/admin/posts/{pid}").raise_for_status()
            assert client.get(url).status_code == client.get(asset).status_code == 404
            assert not client.get("/api/admin/posts").json()["items"]
            assert client.get("/api/admin/bin").json()[0]["id"] == pid
            if restore:
                client.post(f"/api/admin/bin/posts/{pid}/restore").raise_for_status()
                assert client.get(asset).content == data
        query("UPDATE posts SET deleted_at=now()-interval '31 days' WHERE id=%s RETURNING id", (pid,))
        assert client.post(f"/api/admin/bin/posts/{pid}/restore").status_code == 404
        office.cleanup()
        assert not query("SELECT id FROM media")
        assert any(
            "Test editor" in r["actor"] and r["action"] == "Restored"
            for r in client.get("/api/admin/activity").json()
        )
        editor_cookie = client.cookies.get(COOKIE)
        sign_in(admin)
        settings = {"site_title": "School", "description": "School description"}
        theme = client.get("/api/settings/public").raise_for_status().json()["theme"]
        client.put("/api/admin/settings", json=settings).raise_for_status()
        assert client.get("/api/settings/public").json() == {**settings, "theme": theme}
        for row in [admin, ed]:
            update = {k: v for k, v in row.items() if k not in {"password", "id"}}
            update["active"] = False
            assert client.put(users + "/" + str(row["id"]), json=update).status_code == (
                409 if row is admin else 200
            )
        assert (
            client.post(login, json={"email": ed["email"], "password": ed["password"]}).status_code
            == 401
        )
        cookie = client.cookies.get(COOKIE)
        assert client.post("/api/auth/logout").status_code == 204
        for expired in (cookie, editor_cookie):
            assert client.get(users, headers={"cookie": COOKIE + "=" + expired}).status_code == 401
        while True:
            r = client.post(login, json={"password": "invalid"})
            if r.status_code != 401:
                break
        assert r.status_code == 429
        for _ in range(16):
            r = client.post("/api/messages", data={**form, "website": "spam"})
        assert r.status_code == 429
        print(
            "Accounts, roles, sessions, forms, mail, retry, uploads, bin, audit, counters, settings and limits passed."
        )


def main():
    import run

    run.database()
    url = os.environ["DATABASE_URL"]
    namespace = "staff_test_" + uuid4().hex
    with psycopg.connect(url, autocommit=True) as db:
        db.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(namespace)))
        try:
            os.environ.update(
                DATABASE_URL=make_conninfo(url, options="-csearch_path=" + namespace),
                ENVIRONMENT="test",
                ADMIN_KEY=token_hex(24),
                SESSION_SECRET=token_hex(32),
                SMTP_HOST="example.invalid",
                MAIL_FROM="office@example.org",
                SCHOOL_ALERT_EMAIL="alert@example.org",
            )
            run_checks()
        finally:
            db.execute(sql.SQL("DROP SCHEMA {} CASCADE").format(sql.Identifier(namespace)))


if __name__ == "__main__":
    main()
