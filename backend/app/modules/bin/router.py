from typing import Literal

from fastapi import APIRouter, Depends, HTTPException

from ...core.dependencies import protected, staff
from ...database.session import connect, query
from ...modules.audit.service import audit

router = APIRouter()


@router.get("/api/admin/bin", dependencies=protected)
def recycle():
    return query("""SELECT id,'posts' AS kind,section,title,deleted_at FROM posts
                    WHERE deleted_at>now()-interval '30 days'
                    UNION ALL
                    SELECT id,'submissions',category,name,deleted_at FROM submissions
                    WHERE deleted_at>now()-interval '30 days' ORDER BY deleted_at DESC""")


@router.post("/api/admin/bin/{kind}/{record_id}/restore")
def restore(kind: Literal["posts", "submissions"], record_id: int, actor=Depends(staff)):
    table = "posts" if kind == "posts" else "submissions"
    with connect() as db:
        row = db.execute(
            f"""UPDATE {table} SET deleted_at=NULL WHERE id=%s
                 AND deleted_at>now()-interval '30 days' RETURNING id""",
            (record_id,),
        ).fetchone()
        if not row:
            raise HTTPException(404, "Item unavailable or expired.")
        audit(db, actor, "Restored", kind, record_id)
        return row
