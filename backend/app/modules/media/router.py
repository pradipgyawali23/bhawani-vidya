from urllib.parse import quote
from uuid import UUID

from fastapi import APIRouter, HTTPException, Response, UploadFile

from ...core.dependencies import protected
from ...database.session import connect
from ...services.storage import MAX_BYTES, prepare, store

router = APIRouter()


@router.post("/api/admin/media", dependencies=protected, status_code=201)
def upload(file: UploadFile):
    prepared = prepare(file.filename or "", file.file.read(MAX_BYTES + 1))
    with connect() as db:
        db.execute("DELETE FROM media WHERE post_id IS NULL AND created < now() - interval '24 hours'")
        return store(db, file.filename or "school", prepared)


@router.get("/api/admin/media/{file_id}/thumb", dependencies=protected)
def thumbnail(file_id: UUID):
    with connect() as db:
        row = db.execute("SELECT thumb FROM media WHERE id=%s AND kind='image'", (file_id,)).fetchone()
    if not row:
        raise HTTPException(404)
    return Response(row["thumb"], media_type="image/webp", headers={"Cache-Control": "no-store"})


@router.get("/api/media/{file_id}")
def serve(file_id: UUID, size: str = "full", download: bool = False):
    column = {"small": "thumb", "medium": "medium", "full": "content"}.get(size)
    if not column:
        raise HTTPException(400, "Invalid size")
    with connect() as db:
        # Look up the published parent every time, even for known file URLs.
        row = db.execute(
            f"""SELECT m.{column} AS data,m.name,m.kind,m.post_id
                FROM media m JOIN public_posts p ON p.id=m.post_id WHERE m.id=%s""",
            (file_id,),
        ).fetchone()
        if not row or not row["data"]:
            raise HTTPException(404)
        if download:
            db.execute("UPDATE posts SET downloads=downloads+1 WHERE id=%s", (row["post_id"],))
    is_pdf = row["kind"] == "pdf"
    headers = {
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "no-store" if is_pdf else "private, no-cache",
    }
    if download or is_pdf:
        # PDF.js renders the file inside the site, without navigating to user content.
        headers["Content-Disposition"] = "attachment; filename*=UTF-8''" + quote(row["name"], safe="")
    return Response(
        row["data"], media_type="application/pdf" if is_pdf else "image/webp", headers=headers
    )
