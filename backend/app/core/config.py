import os
from pathlib import Path

if os.getenv("VERCEL") != "1" and os.getenv("ENVIRONMENT", "development") == "development":
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parents[2] / ".env", override=False, interpolate=False)



def production():
    return os.getenv("ENVIRONMENT") == "production" or os.getenv("VERCEL") == "1"


def local_access():
    return not production() and bool(os.getenv("ADMIN_KEY"))


PUBLIC_URL = os.getenv("PUBLIC_URL", "").rstrip("/")
