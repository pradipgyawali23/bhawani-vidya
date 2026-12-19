from fastapi import APIRouter, Depends, HTTPException, Request, Response

from ...core.dependencies import protected, staff
from ...database.session import connect
from ...modules.audit.service import audit
from ...modules.cms.schema import Post
from ...modules.cms.service import NOTICE_ORDER, ORDER, enrich, save

router = APIRouter()


@router.get("/api/posts")
def public_posts(core: bool = False):
    # Keep article bodies and long archives off the home request.
    sql = "SELECT * FROM public_posts"
    if core:
        sql += (
            """ WHERE section NOT IN ('Gallery','News','Downloads','Notices')
          OR id IN (SELECT id FROM public_posts WHERE section='News' ORDER BY publish_at DESC,id DESC LIMIT 2)
          OR id IN (SELECT id FROM public_posts WHERE section='Notices' ORDER BY """
            + NOTICE_ORDER
            + " LIMIT 5)"
        )
    with connect() as db:
        return enrich(db, db.execute(sql + " ORDER BY " + ORDER).fetchall())


@router.get("/api/admin/posts", dependencies=protected)
def admin_posts(response: Response):
    response.headers["Cache-Control"] = "no-store"
    with connect() as db:
        rows = db.execute("SELECT * FROM posts WHERE deleted_at IS NULL ORDER BY id DESC").fetchall()
        enabled = db.execute("SELECT show_demo FROM preview_settings").fetchone()["show_demo"]
        return {"items": enrich(db, rows, internal=True), "show_demo": enabled}


@router.get("/api/banners")
@router.get("/api/staff")
@router.get("/api/pages/{slug}")
def public_section(request: Request, slug: str = ""):
    sections = {
        "history": ["History"],
        "about": ["About", "History", "Principal message", "Committee"],
        "vision-mission": ["Vision", "Mission"],
        "principal-message": ["Principal message"],
        "programs": ["Programs"],
        "streams": ["Education subjects", "Management subjects"],
        "admission-process": ["Admissions"],
        "documents": ["Admissions", "Downloads"],
        "contact": ["Contact", "School phone", "School email", "Office hours", "Social link"],
        "welcome": ["Welcome"],
        "clubs": ["Clubs"],
        "career": ["Career"],
    }
    selected = {"/api/staff": ["Staff"], "/api/banners": ["Banner"]}.get(
        request.url.path, sections.get(slug)
    )
    if not selected:
        raise HTTPException(404, "Page unavailable.")
    with connect() as db:
        rows = db.execute(
            "SELECT * FROM public_posts WHERE section=ANY(%s) ORDER BY " + ORDER, (selected,)
        ).fetchall()
        return enrich(db, rows)


@router.post("/api/admin/posts", status_code=201)
@router.post("/api/posts", status_code=201)
def publish(post: Post, actor=Depends(staff)):
    return save(post, actor)


@router.put("/api/admin/posts/{id}")
@router.put("/api/posts/{id}")
def edit(id: int, post: Post, actor=Depends(staff)):
    return save(post, actor, id)


@router.delete("/api/admin/posts/{id}")
@router.delete("/api/posts/{id}")
def remove(id: int, actor=Depends(staff)):
    with connect() as db:
        row = db.execute(
            """UPDATE posts SET deleted_at=now()
                 WHERE id=%s AND deleted_at IS NULL RETURNING section,title""",
            (id,),
        ).fetchone()
        if not row:
            raise HTTPException(404, "Post not found.")
        audit(db, actor, "Moved to bin", row["section"], id, row["title"])
        return [{"id": id}]
