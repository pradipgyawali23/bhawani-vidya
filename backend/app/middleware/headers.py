from fastapi import Request
from fastapi.responses import JSONResponse

from ..core.config import PUBLIC_URL, production
from ..core.local import settings


async def headers(request: Request, call_next):
    if request.method not in {"GET", "HEAD", "OPTIONS"}:
        origin = request.headers.get("origin")
        permitted = (
            {PUBLIC_URL}
            if production()
            else {
                str(request.base_url).rstrip("/"),
                f"http://localhost:{settings['vite']}",
                f"http://127.0.0.1:{settings['vite']}",
            }
        )
        if (origin and origin not in permitted) or request.headers.get(
            "sec-fetch-site"
        ) == "cross-site":
            return JSONResponse({"detail": "Invalid origin."}, 403)
        length = request.headers.get("content-length", "0")
        if not length.isdecimal() or len(length) > 12 or int(length) > 6 * 1024 * 1024:
            return JSONResponse({"detail": "File too large."}, 413)
    response = await call_next(request)
    h = response.headers
    h["X-Content-Type-Options"] = "nosniff"
    h["Referrer-Policy"] = "strict-origin-when-cross-origin"
    h["X-Frame-Options"] = "DENY"
    h["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
    if request.url.path.startswith(("/api/auth", "/api/admin", "/api/submissions", "/api/student", "/api/parent", "/api/teacher")):
        h["Cache-Control"] = "no-store"
    if production():
        h["Strict-Transport-Security"] = "max-age=31536000"
    if request.url.path not in {"/docs", "/redoc"}:
        h["Content-Security-Policy"] = (
            "default-src 'self'; img-src 'self' https: blob: data:; "
            "style-src 'self' 'unsafe-inline'; frame-src https://maps.google.com https://www.google.com; "
            "worker-src 'self' blob:; font-src 'self' data: blob:; object-src 'none'; "
            "base-uri 'none'; frame-ancestors 'none'; form-action 'self'"
        )
    return response
