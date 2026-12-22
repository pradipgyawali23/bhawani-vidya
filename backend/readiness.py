"""Read-only launch checks. Never print secrets, contact values or message content."""

import os
from urllib.parse import urlsplit

from backend.app.core.local import ROOT
from backend.app.database.session import connect
from backend.app.services.email import alert_address


def inspect():
    env = os.environ
    origin = urlsplit(env.get("FRONTEND_URL") or env.get("PUBLIC_URL", ""))
    yield "Production mode", env.get("ENVIRONMENT") == "production"
    yield (
        "HTTPS public origin",
        bool(
            origin.scheme == "https"
            and origin.hostname
            and origin.hostname not in {"localhost", "127.0.0.1", "::1"}
            and not origin.hostname.endswith((".example.org", ".invalid", ".test"))
            and not (
                origin.username or origin.password or origin.query or origin.fragment
            )
            and origin.path in ("", "/")
        ),
    )
    yield "Development administrator key absent", not env.get("ADMIN_KEY")
    yield "Session secret length", len(env.get("JWT_SECRET_KEY") or env.get("SESSION_SECRET", "")) >= 32
    yield (
        "SMTP and alert addresses configured",
        bool(alert_address())
        and (not env.get("SMTP_USER") or bool(env.get("SMTP_PASSWORD"))),
    )
    yield "Frontend build", (ROOT / "frontend/dist/index.html").is_file()
    with connect() as db:
        db.execute("SET TRANSACTION READ ONLY")
        settings = db.execute("SELECT show_demo FROM preview_settings").fetchone()
        yield "Demo mode disabled", bool(settings and not settings["show_demo"])
        yield (
            "Active administrator",
            bool(
                db.execute(
                    "SELECT 1 FROM staff_users WHERE active AND role='admin' LIMIT 1"
                ).fetchone()
            ),
        )
        sections = {
            row["section"]
            for row in db.execute(
                "SELECT DISTINCT section FROM public_posts WHERE NOT demo"
            )
        }
        for section in (
            "School phone",
            "School email",
            "Office hours",
            "History",
            "Principal message",
            "Staff",
            "Social link",
        ):
            yield "Published " + section, section in sections


def main():
    if not os.getenv("DATABASE_URL"):
        raise SystemExit("Set DATABASE_URL for the intended deployment.")
    pending = []
    for label, passed in inspect():
        print("[OK]" if passed else "[OPEN]", label)
        if not passed:
            pending.append(label)
    if pending:
        raise SystemExit(f"{len(pending)} launch items need review.")
    print(
        "Configuration checks passed. Verify external services and approvals separately."
    )


if __name__ == "__main__":
    main()
