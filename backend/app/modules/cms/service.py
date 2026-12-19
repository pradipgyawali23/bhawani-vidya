from datetime import datetime

from fastapi import HTTPException

from ...database.session import connect
from ...modules.audit.service import audit
from ...services.calendar import NEPAL, bs_label
from ...services.storage import attach

ORDER = "publish_at DESC, id DESC"

NOTICE_ORDER = """(section='Notices' AND COALESCE(details->>'pinned','false')='true') DESC, """ + ORDER


def enrich(db, rows, internal=False):
    if not rows:
        return rows
    by_id = {}
    now = datetime.now(NEPAL)
    for p in rows:
        day = p["publish_at"].astimezone(NEPAL).date()
        p["published_day"] = day
        p["bs"] = bs_label(p["event_date"] or day)
        p["new"] = 0 <= (now.date() - day).days < 7
        p["slug"] = str(p["id"])
        p["files"] = []
        if internal:
            p["status"] = (
                "draft" if p["draft"] else "scheduled" if p["publish_at"] > now else "published"
            )
        else:
            for field in ("views", "downloads", "draft", "deleted_at", "updated_at"):
                p.pop(field, None)
        by_id[p["id"]] = p
    files = db.execute(
        """SELECT post_id,id,name,kind,alt,caption,bytes FROM media
           WHERE post_id=ANY(%s) ORDER BY position""",
        (list(by_id),),
    )
    for file in files:
        by_id[file.pop("post_id")]["files"].append(file)
    if not internal:
        for p in rows:
            if p["files"] and p["section"] in {"Staff", "Banner", "Principal message", "Calendar PDF"}:
                f = p["files"][0]
                size = "?size=medium" if f["kind"] == "image" else ""
                p["link"] = f"/api/media/{f['id']}{size}"
    return rows


def save(post, actor, post_id=None):
    with connect() as db:
        old = None
        if post_id is not None:
            old = db.execute(
                "SELECT * FROM posts WHERE id=%s AND deleted_at IS NULL FOR UPDATE", (post_id,)
            ).fetchone()
            if not old:
                raise HTTPException(404, "Post no longer exists")
        now = datetime.now(NEPAL)
        publish_at = now
        if post.status == "scheduled":
            publish_at = post.publish_at
            if publish_at <= now:
                raise HTTPException(422, "Choose a future publication time in Nepal.")
        elif old and not old["draft"] and old["publish_at"] <= now:
            publish_at = old["publish_at"]
        args = (
            post.section,
            post.title,
            post.body,
            str(post.link or ""),
            post.event_date,
            post.details.model_dump_json(),
            post.status == "draft",
            publish_at,
        )
        if old:
            db.execute(
                """UPDATE posts SET section=%s,title=%s,body=%s,link=%s,event_date=%s,
                       details=%s,draft=%s,publish_at=%s,updated_at=now() WHERE id=%s""",
                (*args, post_id),
            )
        else:
            post_id = db.execute(
                """INSERT INTO posts(section,title,body,link,event_date,details,draft,publish_at)
                VALUES (%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id""",
                args,
            ).fetchone()["id"]
        attach(db, post_id, post.section, post.files)
        audit(db, actor, "Edited" if old else "Created", post.section, post_id, post.title)
    return {"id": post_id}
