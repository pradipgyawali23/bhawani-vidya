from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field

from ...core.dependencies import identity
from ...database.session import connect
from ...utils.fields import Record

router = APIRouter(prefix="/api/academics")
# A thread belongs to one guardian and one assigned teacher for one enrollment.
SCOPE = """ FROM enrollments e JOIN courses c ON c.class_id=e.class_id
 JOIN family_links f ON f.child_id=e.student_id
 JOIN staff_users p ON p.id=f.parent_id AND p.active AND p.role='parent'
 JOIN staff_users t ON t.id=c.teacher_id AND t.active AND t.role='teacher'
 JOIN staff_users s ON s.id=e.student_id AND s.active AND s.role='student'
 JOIN school_years y ON y.id=e.year_id AND y.current_year """


class Note(Record):
    enrollment: int
    teacher: int
    parent: int
    kind: Literal["Message", "Leave"]
    body: str = Field(min_length=1, max_length=2000)
    start: date | None = None
    end: date | None = None


def scope(actor):
    if not actor or actor["role"] not in ("teacher", "parent"):
        raise HTTPException(403, "Family or teacher account required.")
    return "t.id=%s" if actor["role"] == "teacher" else "p.id=%s"


@router.get("/family")
def inbox(actor=Depends(identity)):
    where = scope(actor)
    with connect() as db:
        contacts = db.execute(
            """SELECT DISTINCT e.id enrollment,e.student_id,t.id teacher,p.id parent,
            s.name student_name,p.name parent_name,t.name teacher_name"""
            + SCOPE
            + " WHERE "
            + where
            + " ORDER BY student_name",
            (actor["id"],),
        ).fetchall()
        notes = db.execute(
            "SELECT DISTINCT n.* "
            + SCOPE
            + """ JOIN family_notes n ON n.enrollment=e.id
            AND n.teacher=t.id AND n.parent=p.id WHERE """
            + where
            + " ORDER BY n.id DESC",
            (actor["id"],),
        ).fetchall()
        return {"contacts": contacts, "notes": notes}


@router.post("/family")
def send(data: Note, actor=Depends(identity)):
    where = scope(actor)
    if data.kind == "Leave" and (
        actor["role"] != "parent"
        or not data.start
        or not data.end
        or data.end < data.start
    ):
        raise HTTPException(422, "Choose a valid leave period from the parent portal.")
    with connect() as db:
        if not db.execute(
            "SELECT 1 "
            + SCOPE
            + " WHERE "
            + where
            + " AND e.id=%s AND t.id=%s AND p.id=%s",
            (actor["id"], data.enrollment, data.teacher, data.parent),
        ).fetchone():
            raise HTTPException(403, "Contact unavailable.")
        return db.execute(
            """INSERT INTO family_notes(enrollment,teacher,parent,author,kind,body,start_day,end_day)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id""",
            (
                data.enrollment,
                data.teacher,
                data.parent,
                actor["id"],
                data.kind,
                data.body,
                data.start,
                data.end,
            ),
        ).fetchone()


@router.post("/leave/{note}/{decision}")
def review(
    note: int, decision: Literal["Approved", "Declined"], actor=Depends(identity)
):
    where = scope(actor)
    if actor["role"] != "teacher":
        raise HTTPException(403, "Teacher required.")
    with connect() as db:
        row = db.execute(
            """UPDATE family_notes n SET decision=%s WHERE id=%s AND kind='Leave' AND decision IS NULL
            AND EXISTS(SELECT 1 """
            + SCOPE
            + " WHERE "
            + where
            + " AND e.id=n.enrollment AND t.id=n.teacher AND p.id=n.parent) RETURNING id",
            (decision, note, actor["id"]),
        ).fetchone()
        if not row:
            raise HTTPException(409, "Request unavailable or already reviewed.")
        return row
