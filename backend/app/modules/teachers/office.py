from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field

from ...core.dependencies import administrator
from ...database.session import connect, query
from ...utils.fields import Record
from ..audit.service import audit
from .router import teacher

router = APIRouter()
Kind = Literal["Messages", "Leave Requests", "Salary"]


class Note(Record):
    body: str = Field(min_length=1, max_length=2000)


class Leave(Note):
    starts: date
    ends: date


class Statement(Note):
    amount: int = Field(ge=0, le=100000000)
    starts: date


class Decision(Record):
    status: Literal["Approved", "Declined"]


def history(uid, kind):
    return query(
        """SELECT id,body,from_office,starts,ends,amount,status,created
        FROM teacher_office WHERE teacher_id=%s AND kind=%s ORDER BY id DESC LIMIT 100""",
        (uid, kind),
    )


def add(uid, kind, data, admin=None):
    with connect() as db:
        if not db.execute(
            "SELECT id FROM staff_users WHERE id=%s AND role='teacher' FOR UPDATE", (uid,)
        ).fetchone():
            raise HTTPException(404, "Teacher unavailable.")
        row = db.execute(
            """INSERT INTO teacher_office(teacher_id,kind,body,from_office,starts,ends,amount,status)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s)
            RETURNING id,body,from_office,starts,ends,amount,status,created""",
            (uid, kind, data.body, bool(admin), getattr(data, "starts", None),
             getattr(data, "ends", None), getattr(data, "amount", None),
             "Pending" if kind == "Leave Requests" else None),
        ).fetchone()
        if admin:
            audit(db, admin, "Published", kind, row["id"])
        return row


@router.get("/api/teacher/office")
def mine(kind: Kind, uid=Depends(teacher)):
    return history(uid, kind)


@router.post("/api/teacher/messages")
def send(data: Note, uid=Depends(teacher)):
    return add(uid, "Messages", data)


@router.post("/api/teacher/leave")
def request_leave(data: Leave, uid=Depends(teacher)):
    if data.ends < data.starts:
        raise HTTPException(422, "End date must follow or match the start date.")
    return add(uid, "Leave Requests", data)


@router.get("/api/admin/teachers/{uid}/office")
def review(uid: int, kind: Kind, admin=Depends(administrator)):
    return history(uid, kind)


@router.post("/api/admin/teachers/{uid}/messages")
def reply(uid: int, data: Note, admin=Depends(administrator)):
    return add(uid, "Messages", data, admin)


@router.post("/api/admin/teachers/{uid}/salary")
def publish(uid: int, data: Statement, admin=Depends(administrator)):
    return add(uid, "Salary", data, admin)


@router.put("/api/admin/teachers/{uid}/leave/{entry}")
def decide(uid: int, entry: int, data: Decision, admin=Depends(administrator)):
    with connect() as db:
        row = db.execute(
            """UPDATE teacher_office SET status=%s WHERE teacher_id=%s AND id=%s
            AND kind='Leave Requests' AND status='Pending' RETURNING id,status""",
            (data.status, uid, entry),
        ).fetchone()
        if not row:
            raise HTTPException(409, "Request unavailable or already reviewed.")
        audit(db, admin, data.status, "Teacher leave", entry)
        return row
