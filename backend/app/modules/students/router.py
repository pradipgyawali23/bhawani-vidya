from fastapi import APIRouter, Depends, HTTPException, Request
from psycopg.types.json import Jsonb
from ...core.dependencies import administrator, identity
from ...database.session import connect
from ..audit.service import audit
from ..academics.records import synchronize
from .schema import Message, StudentRecord

router = APIRouter()


def student(request: Request):
    actor = identity(request)
    if not actor:
        raise HTTPException(401, "Sign in again.")
    if actor["role"] != "student":
        raise HTTPException(403, "Student account required.")
    return actor


def lock_student(db, uid):
    if not db.execute(
        "SELECT id FROM staff_users WHERE id=%s AND role='student' FOR UPDATE", (uid,)
    ).fetchone():
        raise HTTPException(404, "Student account unavailable.")


def read(uid):
    with connect() as db:
        lock_student(db, uid)
        row = db.execute(
            "SELECT data,revision,updated_at FROM student_records WHERE user_id=%s",
            (uid,),
        ).fetchone()
        messages = db.execute(
            """SELECT id,body,created,from_student FROM student_messages
            WHERE student_id=%s ORDER BY id DESC LIMIT 100""",
            (uid,),
        ).fetchall()
        record = (
            StudentRecord(revision=0).model_dump()
            if not row
            else {**row["data"], "revision": row["revision"]}
        )
        return {
            "record": record,
            "updated": row["updated_at"] if row else None,
            "messages": messages,
        }


@router.get("/api/student/me")
def own_record(actor=Depends(student)):
    result=read(actor["id"])
    with connect() as db:
        result["history"]=synchronize(db,actor["id"],result["record"])
    return result


@router.get("/api/admin/students/{uid}")
def student_record(uid: int, actor=Depends(administrator)):
    return read(uid)


@router.put("/api/admin/students/{uid}")
def save(uid: int, record: StudentRecord, actor=Depends(administrator)):
    with connect() as db:
        lock_student(db, uid)
        row = db.execute(
            "SELECT revision FROM student_records WHERE user_id=%s", (uid,)
        ).fetchone()
        if record.revision != (row["revision"] if row else 0):
            raise HTTPException(409, "The record changed. Reload it before editing.")
        db.execute(
            """INSERT INTO student_records(user_id,revision,data) VALUES (%s,%s,%s)
            ON CONFLICT(user_id) DO UPDATE SET revision=excluded.revision,data=excluded.data,updated_at=now()""",
            (uid, record.revision + 1, Jsonb(record.model_dump(exclude={"revision"}))),
        )
        audit(db, actor, "Updated", "Student record", uid)
    return {"revision": record.revision + 1}


def write_message(uid, message, sender):
    with connect() as db:
        lock_student(db, uid)
        row = db.execute(
            """INSERT INTO student_messages(student_id,body,from_student) VALUES (%s,%s,%s)
            RETURNING id,body,created,from_student""",
            (uid, message.body, sender["role"] == "student"),
        ).fetchone()
        audit(db, sender, "Sent", "Student message", uid)
        return row


@router.post("/api/student/messages", status_code=201)
def send(message: Message, actor=Depends(student)):
    return write_message(actor["id"], message, actor)


@router.post("/api/admin/students/{uid}/messages", status_code=201)
def reply(uid: int, message: Message, actor=Depends(administrator)):
    return write_message(uid, message, actor)
