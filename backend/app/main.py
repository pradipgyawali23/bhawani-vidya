import asyncio
import logging
import os
from contextlib import asynccontextmanager, suppress
from pathlib import Path
from urllib.parse import urlsplit

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.exceptions import RequestValidationError
from fastapi.responses import RedirectResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.gzip import GZipMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .core import config
from .core.exceptions import validation_error
from .core.local import configure_local
from .database.init_db import initialize
from .database.session import connect
from .docs import configure_docs, describe
from .middleware.headers import headers
from .modules.discovery import router as discovery_router
from .modules.routes import routers
from .tasks.cleanup import cleanup

here = Path(__file__).parent
production = config.production()
public_url = config.PUBLIC_URL


async def housekeeping():
    while True:
        await asyncio.sleep(3600)
        try:
            await asyncio.to_thread(cleanup)
        except Exception:
            logging.getLogger(__name__).exception("Database cleanup failed")


@asynccontextmanager
async def lifespan(app):
    if not production:
        configure_local()
    if len(os.getenv("SESSION_SECRET", "")) < 32:
        raise RuntimeError("Set SESSION_SECRET to at least 32 characters.")
    if production and (not public_url.startswith("https://") or not urlsplit(public_url).hostname):
        raise RuntimeError("Set PUBLIC_URL to the school HTTPS origin.")
    with connect() as db:
        initialize(db)
    cleanup()
    task = None if os.getenv("VERCEL") == "1" else asyncio.create_task(housekeeping())
    try:
        yield
    finally:
        if task is not None:
            task.cancel()
            with suppress(asyncio.CancelledError):
                await task


app = FastAPI(
    title="Bhawani Vidyapeeth School API",
    lifespan=lifespan,
    docs_url=None,
    openapi_url=None if production else "/openapi.json",
)
app.add_middleware(GZipMiddleware, minimum_size=1000, compresslevel=5)
app.add_middleware(
    TrustedHostMiddleware,
    allowed_hosts=[
        host for host in [
            urlsplit(public_url).hostname,
            "bhawani-backend.vercel.app",
            os.getenv("VERCEL_URL"),
        ] if host
    ]
    if production
    else ["127.0.0.1", "localhost", "testserver", "[::1]"],
)



app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://frontend-lac-nu-46.vercel.app",
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_exception_handler(RequestValidationError, validation_error)
app.middleware("http")(headers)
app.include_router(discovery_router)
for router in routers:
    describe(router)
    app.include_router(router)


@app.get("/admin", include_in_schema=False)
def portal():
    return RedirectResponse("/#Admin")


@app.get("/api/health", tags=["System"], summary="Check server and database connectivity")
def health():
    with connect() as db:
        db.execute("SELECT 1")
    return {"status": "ok"}


if not production:
    configure_docs(app)

frontend_dist = here.parents[1] / "frontend/dist"

if frontend_dist.is_dir() and not production:
    app.mount("/", StaticFiles(directory=frontend_dist, html=True))
else:
    @app.get("/", include_in_schema=False)
    def root():
        return {
            "name": "Bhawani Vidyapeeth School API",
            "status": "running",
            "health": "/api/health",
        }
