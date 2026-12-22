"""Local development entry point, including isolated PostgreSQL on Windows."""

import json
import os
import secrets
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[3]
local = ROOT / ".local"
settings_path = ROOT / "local-settings.json"

if (
    settings_path.exists()
    and os.getenv("VERCEL") != "1"
    and os.getenv("ENVIRONMENT") != "production"
):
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
    if os.getenv("VERCEL") == "1" or os.getenv("ENVIRONMENT") in {
        "production",
        "staging",
    }:
        raise RuntimeError("Set DATABASE_URL on the backend host")
    password = start_postgres()
    os.environ["DATABASE_URL"] = (
        f"postgresql://school:{password}@127.0.0.1:{PG_PORT}/postgres"
    )


def start_postgres():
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
    return password


def configure_local():
    from .config import production

    if production() or os.getenv("START_LOCAL_POSTGRES") != "1":
        return
    from urllib.parse import urlsplit

    url = urlsplit(os.getenv("DATABASE_URL", ""))
    if url.hostname == "127.0.0.1" and url.port == PG_PORT:
        start_postgres()
