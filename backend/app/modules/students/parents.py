from fastapi import APIRouter, Depends, HTTPException, Request

from ...core.dependencies import administrator, identity
from ...database.session import connect
from ..audit.service import audit
from ..academics.records import synchronize
from .schema import Message, StudentRecord

router = APIRouter()


def parent(request: Request):
    actor = identity(request)
    if not actor:
        raise HTTPException(401, "Sign in again.")
    if actor["role"] != "parent":
        raise HTTPException(403, "Parent account required.")
    return actor


def check_parent(db, uid):
    if not db.execute(
        "SELECT id FROM staff_users WHERE id=%s AND role='parent' FOR UPDATE", (uid,)
    ).fetchone():
        raise HTTPException(404, "Parent account unavailable.")


def family(uid, admin=False):
    with connect() as db:
        check_parent(db, uid)
        messages = db.execute(
            """SELECT id,body,created,from_parent FROM parent_messages
        WHERE parent_id=%s ORDER BY id DESC LIMIT 100""",
            (uid,),
        ).fetchall()
        if admin:
            children = db.execute(
                "SELECT child_id AS id FROM family_links WHERE parent_id=%s", (uid,)
            ).fetchall()
        else:
            children = db.execute(
                """SELECT u.id,u.name,r.data AS record FROM family_links f
              JOIN staff_users u ON u.id=f.child_id AND u.role='student' AND u.active
              LEFT JOIN student_records r ON r.user_id=u.id
              WHERE f.parent_id=%s ORDER BY u.name,u.id""",
                (uid,),
            ).fetchall()
            for child in children:
                if not child["record"]:
                    child["record"] = StudentRecord(revision=0).model_dump()
                child["history"]=synchronize(db,child["id"],child["record"])
        return {"children": children, "messages": messages}


@router.get("/api/parent/me")
def mine(actor=Depends(parent)):
    return family(actor["id"])


@router.get("/api/admin/parents/{uid}")
def links(uid: int, actor=Depends(administrator)):
    return family(uid, True)


@router.put("/api/admin/parents/{uid}/children/{child}")
def link(uid: int, child: int, linked: bool, actor=Depends(administrator)):
    with connect() as db:
        check_parent(db, uid)
        if linked:
            if not db.execute(
                "SELECT id FROM staff_users WHERE id=%s AND active AND role='student' FOR UPDATE",
                (child,),
            ).fetchone():
                raise HTTPException(422, "Choose an active student.")
            db.execute(
                "INSERT INTO family_links VALUES (%s,%s) ON CONFLICT DO NOTHING",
                (uid, child),
            )
        else:
            db.execute(
                "DELETE FROM family_links WHERE parent_id=%s AND child_id=%s",
                (uid, child),
            )
        audit(db, actor, "Linked" if linked else "Unlinked", "Family", uid, str(child))
    return {"linked": linked}


def message(uid, body, actor):
    with connect() as db:
        check_parent(db, uid)
        row = db.execute(
            """INSERT INTO parent_messages(parent_id,body,from_parent) VALUES (%s,%s,%s)
            RETURNING id,body,created,from_parent""",
            (uid, body, actor["role"] == "parent"),
        ).fetchone()
        audit(db, actor, "Sent", "Parent message", uid)
        return row


@router.post("/api/parent/messages", status_code=201)
def send(data: Message, actor=Depends(parent)):
    return message(actor["id"], data.body, actor)


@router.post("/api/admin/parents/{uid}/messages", status_code=201)
def reply(uid: int, data: Message, actor=Depends(administrator)):
    return message(uid, data.body, actor)
