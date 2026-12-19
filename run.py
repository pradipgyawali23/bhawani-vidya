"""Local development launcher."""

import os

from backend.app.core.local import ROOT, WEB_PORT, database, local, secret

__all__ = ["ROOT", "database", "local", "secret"]

if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "backend.app.main:app",
        host="127.0.0.1",
        port=int(os.getenv("SCHOOL_PORT", WEB_PORT)),
    )
