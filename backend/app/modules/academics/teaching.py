from datetime import date
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field

from ...database.session import connect
from ...utils.fields import Record
from ..audit.service import audit
from ..students.router import student
from ..teachers.router import teacher

router = APIRouter(prefix="/api/academics")


class Entry(Record):
    course_id: int
    enrollment_id: int | None = None
    kind: Literal["Attendance", "Assignment", "Mark", "Lesson", "Material", "Exam"]
    day: date
    title: str = Field(min_length=1, max_length=120)
    body: str = Field(default="", max_length=5000)
    score: float | None = Field(default=None, ge=0, le=100)


class Answer(Record):
    body: str = Field(min_length=1, max_length=5000)


def require(row):
    if not row:
        raise HTTPException(403, "This class or record is unavailable.")
    return row


@router.get("/teaching")
def teaching(uid=Depends(teacher)):
    with connect() as db:
        return {
            "courses": db.execute(
                """SELECT c.*,g.grade,g.section,y.label FROM courses c
                JOIN school_classes g ON g.id=c.class_id JOIN school_years y ON y.id=g.year_id
                WHERE c.teacher_id=%s AND y.current_year ORDER BY grade,section,subject""",
                (uid,),
            ).fetchall(),
            "roster": db.execute(
                """SELECT DISTINCT e.id,e.roll,e.class_id,u.name FROM enrollments e
                JOIN staff_users u ON u.id=e.student_id JOIN courses c ON c.class_id=e.class_id
                JOIN school_years y ON y.id=e.year_id
                WHERE u.active AND u.role='student' AND c.teacher_id=%s AND y.current_year ORDER BY u.name""",
                (uid,),
            ).fetchall(),
            "entries": db.execute(
                """SELECT x.* FROM school_entries x JOIN courses c ON c.id=x.course_id
                JOIN school_classes g ON g.id=c.class_id JOIN school_years y ON y.id=g.year_id
                WHERE c.teacher_id=%s AND y.current_year ORDER BY x.id DESC""",
                (uid,),
            ).fetchall(),
            "answers": db.execute(
                """SELECT a.* FROM school_answers a JOIN school_entries x ON x.id=a.entry_id
                JOIN courses c ON c.id=x.course_id JOIN enrollments e ON e.id=a.enrollment_id
                JOIN school_years y ON y.id=e.year_id WHERE c.teacher_id=%s AND y.current_year""",
                (uid,),
            ).fetchall(),
        }


@router.post("/entry")
def publish(data: Entry, uid=Depends(teacher)):
    if (data.kind in ("Attendance", "Mark")) != (data.enrollment_id is not None):
        raise HTTPException(422, "Select a student only for marks or attendance.")
    if (data.kind == "Mark") != (data.score is not None):
        raise HTTPException(422, "Enter a score only for marks.")
    if data.kind == "Attendance" and data.title not in ("Present", "Absent"):
        raise HTTPException(422, "Select Present or Absent.")
    with connect() as db:
        course = require(
            db.execute(
                """SELECT c.class_id FROM courses c JOIN school_classes g ON g.id=c.class_id
            JOIN school_years y ON y.id=g.year_id WHERE c.id=%s AND c.teacher_id=%s AND y.current_year
            FOR SHARE""",
                (data.course_id, uid),
            ).fetchone()
        )
        if data.enrollment_id is not None:
            require(
                db.execute(
                    """SELECT e.id FROM enrollments e JOIN staff_users u ON u.id=e.student_id
                WHERE e.id=%s AND e.class_id=%s AND u.role='student' AND u.active""",
                    (data.enrollment_id, course["class_id"]),
                ).fetchone()
            )
        row = db.execute(
            """INSERT INTO school_entries AS x(course_id,enrollment_id,kind,day,title,body,score,author)
            VALUES(%s,%s,%s,%s,%s,%s,%s,%s)
            ON CONFLICT(enrollment_id,day) WHERE kind='Attendance'
            DO UPDATE SET title=excluded.title,body=excluded.body,author=excluded.author
            WHERE x.course_id=excluded.course_id RETURNING id""",
            (
                data.course_id,
                data.enrollment_id,
                data.kind,
                data.day,
                data.title,
                data.body,
                data.score,
                uid,
            ),
        ).fetchone()
        if not row:
            raise HTTPException(
                409, "Daily attendance already taken in another subject."
            )
        actor = db.execute(
            "SELECT name,email FROM staff_users WHERE id=%s", (uid,)
        ).fetchone()
        audit(db, actor, "Published", data.kind, row["id"])
        return row


@router.post("/answer/{entry}")
def submit(entry: int, data: Answer, actor=Depends(student)):
    with connect() as db:
        enrollment = require(
            db.execute(
                """SELECT e.id FROM school_entries x JOIN courses c ON c.id=x.course_id
            JOIN enrollments e ON e.class_id=c.class_id JOIN school_years y ON y.id=e.year_id
            WHERE x.id=%s AND x.kind='Assignment' AND e.student_id=%s AND y.current_year""",
                (entry, actor["id"]),
            ).fetchone()
        )
        row = db.execute(
            """INSERT INTO school_answers AS a(entry_id,enrollment_id,answer) VALUES(%s,%s,%s)
            ON CONFLICT(entry_id,enrollment_id) DO UPDATE SET answer=excluded.answer,submitted=now()
            WHERE a.feedback='' RETURNING entry_id""",
            (entry, enrollment["id"], data.body),
        ).fetchone()
        if not row:
            raise HTTPException(409, "Reviewed work cannot be changed.")
        return row


@router.post("/feedback/{entry}/{enrollment}")
def feedback(entry: int, enrollment: int, data: Answer, uid=Depends(teacher)):
    with connect() as db:
        return require(
            db.execute(
                """UPDATE school_answers a SET feedback=%s FROM school_entries x
            JOIN courses c ON c.id=x.course_id JOIN school_classes g ON g.id=c.class_id
            JOIN school_years y ON y.id=g.year_id WHERE x.id=a.entry_id AND a.entry_id=%s
            AND a.enrollment_id=%s AND c.teacher_id=%s AND y.current_year RETURNING a.entry_id""",
                (data.body, entry, enrollment, uid),
            ).fetchone()
        )
