"""Check production behavior inside the local release runner without sending mail."""

import os
from secrets import token_hex
from unittest.mock import patch
from uuid import uuid4

from fastapi.testclient import TestClient
from psycopg.conninfo import conninfo_to_dict


def main():
    db = conninfo_to_dict(os.environ["DATABASE_URL"])
    if db.get("host") != "127.0.0.1" or not db.get("options", "").startswith(
        "-csearch_path=release_"
    ):
        raise SystemExit("Use release_checks.py production")
    origin = "https://school.invalid"
    os.environ.update(
        ENVIRONMENT="production",
        PUBLIC_URL=origin,
        SMTP_HOST="",
        ADMIN_KEY=token_hex(24),
    )
    from backend.app.core.config import local_access, production
    from backend.app.main import app

    with patch.dict(os.environ, ENVIRONMENT="development", VERCEL="1"):
        assert production() and not local_access()
    from backend.app.modules.users.router import create_user
    from backend.app.modules.users.schema import Account

    credentials = {"email": f"{uuid4().hex}@school.invalid", "password": token_hex(16)}
    with TestClient(app, base_url=origin) as client:
        create_user(
            Account(name="Release test", role="admin", **credentials),
            {"name": "Setup", "email": "console"},
        )
        for path in ("/docs", "/openapi.json", "/redoc"):
            assert client.get(path).status_code == 404
        assert client.get("/api/auth/me").json()["local"] is False
        assert client.get("/api/health").headers["strict-transport-security"]
        assert client.post("/api/auth/login", json=credentials).status_code == 428
        response = client.post(
            "/api/auth/login", json=dict(credentials, new_password=token_hex(16))
        )
        assert response.status_code == 200
        cookie = response.headers["set-cookie"].lower()
        assert all(
            flag in cookie
            for flag in ("secure", "httponly", "samesite=strict", "path=/api")
        )
        assert client.get("/api/admin/users").status_code == 200
        roles = ("teacher", "student", "parent")
        accounts = {}
        for role in roles:
            account = {
                "email": f"{uuid4().hex}@school.invalid",
                "password": token_hex(16),
            }
            payload = dict(account, role=role, name=f"Release {role}")
            client.post("/api/admin/users", json=payload).raise_for_status()
            duplicate = client.post("/api/admin/users", json=payload)
            assert duplicate.status_code == 409
            accounts[role] = account
        assert client.post("/api/auth/logout").status_code == 204
        assert client.get("/api/admin/users").status_code == 401
        for role, account in accounts.items():
            login = "/api/auth/login"
            assert (
                client.post(login, json=dict(account, portal="admin")).status_code
                == 401
            )
            assert client.get("/api/auth/me").json()["user"] is None
            client.post(
                login, json=dict(account, portal=role, new_password=token_hex(16))
            ).raise_for_status()
            assert client.get("/api/auth/me").json()["user"]["role"] == role
            assert client.get("/api/admin/users").status_code == 403
            for target in roles:
                status = client.get(f"/api/{target}/me").status_code
                assert status == (200 if target == role else 403), (
                    role,
                    target,
                    status,
                )
            if role == "student":
                from backend.app.database.session import query
                from backend.app.services import email

                address = {"email": account["email"]}
                with (
                    patch.object(email, "configured", return_value=True),
                    patch.object(email, "send") as mail,
                ):
                    client.post("/api/auth/forgot", json=address).raise_for_status()
                    code = mail.call_args.args[0]["body"].splitlines()[2]
                payload = dict(address, code=code, password=token_hex(16))
                query(
                    "UPDATE staff_users SET reset_until=now()-interval '1 minute' WHERE email=%s RETURNING id",
                    (address["email"],),
                )
                assert client.post("/api/auth/reset", json=payload).status_code == 400
                query(
                    "UPDATE staff_users SET reset_until=now()+interval '1 minute' WHERE email=%s RETURNING id",
                    (address["email"],),
                )
                assert client.post("/api/auth/reset", json=payload).status_code == 204
                assert client.get("/api/auth/me").json()["user"] is None
                assert client.post("/api/auth/reset", json=payload).status_code == 400
                client.post(
                    login, json=dict(address, password=payload["password"])
                ).raise_for_status()
            assert client.post("/api/auth/logout").status_code == 204
            assert client.get("/api/auth/me").json()["user"] is None
    print("Production-mode sign-in, cookie flags, logout and docs visibility passed")


if __name__ == "__main__":
    main()
