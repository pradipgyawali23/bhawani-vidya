"""Repeat release checks on a disposable local PostgreSQL schema."""

import os
import secrets
import subprocess
import sys
import threading
import time

import psycopg
import uvicorn
from psycopg import sql
from psycopg.conninfo import make_conninfo

from backend.app.core.local import ROOT, database, local


def main():
    os.chdir(ROOT)
    if os.getenv("ENVIRONMENT") == "production":
        raise SystemExit("Local development only")
    os.environ.pop("DATABASE_URL", None)
    database()
    base = os.environ["DATABASE_URL"]
    name = "release_" + secrets.token_hex(12)
    schema = sql.Identifier(name)
    url = "http://127.0.0.1:8016"
    os.environ.update(
        ENVIRONMENT="test",
        SCHOOL_TEST_URL=url,
        PUBLIC_URL=url,
        DATABASE_URL=make_conninfo(base, options="-csearch_path=" + name),
        ADMIN_KEY=(local / "admin.key").read_text().strip(),
        SESSION_SECRET=secrets.token_hex(32),
        SMTP_HOST="",
        MAIL_FROM="",
        SCHOOL_ALERT_EMAIL="",
        PLAYWRIGHT_BROWSERS_PATH=str(local / "qa/browsers"),
    )
    py = sys.executable
    failures = []
    with psycopg.connect(base, autocommit=True) as db:
        db.execute(sql.SQL("CREATE SCHEMA {}").format(schema))
        server = uvicorn.Server(
            uvicorn.Config(
                "backend.app.main:app", host="127.0.0.1", port=8016, log_level="warning"
            )
        )
        thread = threading.Thread(target=server.run, daemon=True)
        try:
            subprocess.run([py, "-m", "backend.demo"], check=True)
            thread.start()
            for _ in range(300):
                if server.started:
                    break
                if not thread.is_alive():
                    raise RuntimeError("Test server stopped. Check port 8016.")
                time.sleep(0.1)
            else:
                raise TimeoutError("Test server startup timed out")
            checks = {
                "academics": [py, "-m", "backend.tests.test_academics"],
                "production": [py, "-m", "backend.tests.test_release_mode"],
                "monitor": [py, "-m", "backend.monitor"],
                "api": [py, "-m", "backend.test_office"],
                "smoke": [py, "smoke.py"],
                "publishing": [py, "-m", "backend.test_publishing"],
                **{
                    test: ["node", f"frontend/tests/{test}.mjs"]
                    for test in (
                        "register",
                        "budget",
                        "phase1",
                        "phase2",
                        "editor",
                        "office",
                        "accessibility",
                    )
                },
                **{
                    engine: ["node", "frontend/tests/compatibility.mjs", engine]
                    for engine in ("webkit", "firefox")
                },
            }
            for test in sys.argv[1:] or checks:
                if not thread.is_alive():
                    raise RuntimeError("Lost test server")
                print("Running", test, flush=True)
                env = os.environ.copy()
                fresh = local / "qa/firefox-clean"
                if test == "firefox" and any(
                    fresh.glob("firefox-*/firefox/firefox.exe")
                ):
                    env["PLAYWRIGHT_BROWSERS_PATH"] = str(fresh)
                result = subprocess.run(checks[test], env=env, check=False)
                if result.returncode:
                    failures.append(test)
        finally:
            server.should_exit = True
            if thread.is_alive():
                thread.join(10)
            db.execute(sql.SQL("DROP SCHEMA {} CASCADE").format(schema))
    if failures:
        raise SystemExit("Failed checks: " + ", ".join(failures))
    print("All selected checks passed")


if __name__ == "__main__":
    main()
