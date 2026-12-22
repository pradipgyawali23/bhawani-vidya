"""Local development launcher."""

import os

from backend.app.core.local import ROOT, database, local, secret

__all__ = ["ROOT", "database", "local", "secret"]

if __name__ == "__main__":
    import uvicorn

    from backend.app.core import config

    uvicorn.run(
        "backend.app.main:app",
        host=os.getenv("HOST", "127.0.0.1"),
        port=int(os.getenv("SCHOOL_PORT", config.PORT)),
    )
