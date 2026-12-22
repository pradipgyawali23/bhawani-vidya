import os
from pathlib import Path
from urllib.parse import urlsplit

if (
    os.getenv("VERCEL") != "1"
    and os.getenv("ENVIRONMENT", "development") == "development"
):
    from dotenv import load_dotenv

    load_dotenv(
        Path(__file__).resolve().parents[2] / ".env", override=False, interpolate=False
    )


if os.getenv("ENVIRONMENT", "development") not in {
    "development",
    "production",
    "test",
    "staging",
}:
    raise RuntimeError("Invalid ENVIRONMENT")


def production():
    return (
        os.getenv("ENVIRONMENT") in {"production", "staging"}
        or os.getenv("VERCEL") == "1"
    )


def local_access():
    return not production() and bool(os.getenv("ADMIN_KEY"))


def origin(value):
    value = value.strip().rstrip("/")
    parsed = urlsplit(value)
    if (
        not parsed.hostname
        or parsed.scheme not in ("http", "https")
        or parsed.username is not None
        or parsed.path
        or parsed.query
        or parsed.fragment
        or "*" in value
        or any(c.isspace() for c in value)
        or (
            production()
            and (
                parsed.scheme != "https"
                or parsed.hostname in {"localhost", "127.0.0.1", "::1"}
            )
        )
    ):
        raise RuntimeError("Expected an explicit HTTP origin (HTTPS in production).")
    _ = parsed.port
    return value


frontend = os.getenv("FRONTEND_URL") or os.getenv("PUBLIC_URL")
if production() and not frontend:
    raise RuntimeError("Set FRONTEND_URL to the school HTTPS origin")
PUBLIC_URL = origin(frontend or "http://127.0.0.1:5175")
BACKEND_URL = origin(os.getenv("BACKEND_URL") or PUBLIC_URL)
CORS_ORIGINS = {
    origin(item) for item in (os.getenv("CORS_ORIGINS") or PUBLIC_URL).split(",")
}
if PUBLIC_URL not in CORS_ORIGINS:
    raise RuntimeError("CORS_ORIGINS must include FRONTEND_URL")
JWT_ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
if JWT_ALGORITHM != "HS256":
    raise RuntimeError("Only HS256 is supported")
TOKEN_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "480"))
if not 1 <= TOKEN_MINUTES <= 10080:
    raise RuntimeError("ACCESS_TOKEN_EXPIRE_MINUTES must be 1 to 10080")
PORT = int(os.getenv("PORT", "8035"))
if not 1 <= PORT <= 65535:
    raise RuntimeError("Invalid PORT")


def signing_key():
    key = os.getenv("JWT_SECRET_KEY") or os.getenv("SESSION_SECRET", "")
    if len(key) < 32:
        raise RuntimeError("Set JWT_SECRET_KEY to at least 32 random characters")
    return key


def validate():
    from psycopg import Error
    from psycopg.conninfo import conninfo_to_dict

    signing_key()
    if os.getenv("SMTP_HOST") and not os.getenv("MAIL_FROM"):
        raise RuntimeError("Set MAIL_FROM when SMTP is enabled")
    if not 1 <= int(os.getenv("SMTP_PORT", "587")) <= 65535:
        raise RuntimeError("Invalid SMTP_PORT")
    try:
        if not conninfo_to_dict(os.getenv("DATABASE_URL", "")):
            raise ValueError
    except (Error, ValueError):
        raise RuntimeError("Set a valid PostgreSQL DATABASE_URL") from None
    if os.getenv("SMTP_USER") and not os.getenv("SMTP_PASSWORD"):
        raise RuntimeError("Missing SMTP_PASSWORD")
