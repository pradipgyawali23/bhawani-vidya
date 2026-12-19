"""Check production behavior inside the local release runner without sending mail."""

import os
from secrets import token_hex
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
    from backend.app.main import app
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
        response = client.post("/api/auth/login", json=credentials)
        assert response.status_code == 200
        cookie = response.headers["set-cookie"].lower()
        assert all(
            flag in cookie
            for flag in ("secure", "httponly", "samesite=strict", "path=/api")
        )
        assert client.get("/api/admin/users").status_code == 200
        assert client.post("/api/auth/logout").status_code == 204
        assert client.get("/api/admin/users").status_code == 401
    print("Production-mode sign-in, cookie flags, logout and docs visibility passed")


if __name__ == "__main__":
    main()
