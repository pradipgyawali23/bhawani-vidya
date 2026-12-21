"""Local development entry point, including isolated PostgreSQL on Windows."""

import json
import os
import secrets
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
local = ROOT / ".local"
settings_path = ROOT / "local-settings.json"

if settings_path.exists() and os.getenv("VERCEL") != "1" and os.getenv("ENVIRONMENT") != "production":
    settings = json.loads(settings_path.read_text())
else:
    settings = {}

PG_PORT = int(settings.get("postgres", 5432))
WEB_PORT = int(settings.get("web", 8000))


def secret(name):
    local.mkdir(exist_ok=True)
    path = local / name
    if not path.exists():
        path.write_text(secrets.token_hex(24))
    return path.read_text().strip()


def database():
    if os.getenv("DATABASE_URL"):
        return
    binary = Path(os.getenv("PG_BIN", "C:/Program Files/PostgreSQL/18/bin"))
    data = local / "postgres"
    password = secret("db.key")
    if not (data / "PG_VERSION").exists():
        subprocess.run(
            [
                binary / "initdb.exe",
                "-D",
                data,
                "-U",
                "school",
                "--auth=scram-sha-256",
                "--encoding=UTF8",
                "--locale=C",
                "--pwfile",
                local / "db.key",
            ],
            check=True,
        )
    ctl = [binary / "pg_ctl.exe", "-D", data]
    if subprocess.run(ctl + ["status"], capture_output=True, check=False).returncode:
        subprocess.run(
            ctl
            + [
                "-l",
                local / "postgres.log",
                "-o",
                f"-p {PG_PORT} -h 127.0.0.1",
                "start",
            ],
            check=True,
        )
    os.environ["DATABASE_URL"] = (
        f"postgresql://school:{password}@127.0.0.1:{PG_PORT}/postgres"
    )


def configure_local():
    if os.getenv("VERCEL") == "1" or os.getenv("ENVIRONMENT") == "production" or os.getenv("DATABASE_URL"):
        return
    database()
    if not os.getenv("ADMIN_KEY"):
        os.environ["ADMIN_KEY"] = secret("admin.key")
    if not os.getenv("SESSION_SECRET"):
        os.environ["SESSION_SECRET"] = secret("session.key")
