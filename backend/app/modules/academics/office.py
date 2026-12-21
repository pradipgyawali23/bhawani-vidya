from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, UploadFile
from psycopg.errors import ForeignKeyViolation, UniqueViolation
from pydantic import Field

from ...core.dependencies import administrator
from ...database.session import connect
from ...utils.fields import Record
from ..audit.service import audit
from .imports import read_rows

router = APIRouter(prefix="/api/academics")
Name = Annotated[str, Field(min_length=1, max_length=18)]


class Year(Record):
    label: str = Field(min_length=1, max_length=24)


class Group(Record):
    year_id: int
    grade: Name
    section: Name


class Course(Record):
    class_id: int
    teacher_id: int
    subject: str = Field(min_length=1, max_length=80)


class Enroll(Record):
    class_id: int
    email: str = Field(min_length=3, max_length=150)
    roll: Name


class Promotion(Record):
    source: int
    destination: int
    students: list[int] = Field(min_length=1, max_length=500)


class Transaction(Record):
    enrollment_id: int
    kind: Literal["Charge", "Payment", "Issue", "Return"]
    reference: str = Field(min_length=1, max_length=120)
    amount: int = Field(default=0, ge=0, le=100000000)


@router.get("/office")
def office(actor=Depends(administrator)):
    with connect() as db:

        def rows(sql):
            return db.execute(sql).fetchall()

        return {
            "fees": rows("SELECT * FROM fee_rules"),
            "awards": rows("SELECT * FROM fee_awards"),
            "payroll": rows("SELECT p.*,u.name FROM payroll p JOIN staff_users u ON u.id=p.teacher_id ORDER BY month DESC"),
            "years": rows("SELECT * FROM school_years ORDER BY id DESC"),
            "classes": rows(
                "SELECT * FROM school_classes ORDER BY year_id DESC,grade,section"
            ),
            "teachers": rows(
                "SELECT id,name,email FROM staff_users WHERE active AND role='teacher' ORDER BY name"
            ),
            "courses": rows(
                "SELECT c.*,u.name FROM courses c JOIN staff_users u ON u.id=c.teacher_id ORDER BY subject"
            ),
            "roster": rows("""SELECT e.*,u.name,u.email FROM enrollments e JOIN staff_users u ON u.id=e.student_id
                WHERE u.role='student' ORDER BY e.class_id,u.name"""),
            "ledger": rows("SELECT * FROM school_ledger ORDER BY id DESC"),
            "results": rows("""SELECT enrollment_id,count(*) FILTER(WHERE kind='Attendance') AS days,
                count(*) FILTER(WHERE kind='Attendance' AND title='Present') AS present,
                round(avg(score),2) AS average FROM school_entries WHERE enrollment_id IS NOT NULL GROUP BY enrollment_id"""),
        }


def write(actor, action, operation):
    try:
        with connect() as db:
            count = operation(db)
            if not count:
                raise HTTPException(
                    422, "Check the selected records and account roles."
                )
            audit(db, actor, action, "Academics", summary=str(count))
            return {"saved": count}
    except (UniqueViolation, ForeignKeyViolation) as exc:
        raise HTTPException(
            409, "Duplicate or unavailable record. No changes saved."
        ) from exc


@router.post("/year")
def year(data: Year, actor=Depends(administrator)):
    def save(db):
        db.execute("LOCK TABLE school_years IN SHARE ROW EXCLUSIVE MODE")
        db.execute("UPDATE school_years SET current_year=false WHERE current_year")
        return db.execute(
            """INSERT INTO school_years(label,current_year) VALUES(%s,true)
            ON CONFLICT(label) DO UPDATE SET current_year=true""",
            (data.label,),
        ).rowcount

    return write(actor, "Activated year", save)


@router.post("/class")
def add_class(data: Group, actor=Depends(administrator)):
    return write(
        actor,
        "Created class",
        lambda db: (
            db.execute(
                "INSERT INTO school_classes(year_id,grade,section) VALUES(%s,%s,%s)",
                (data.year_id, data.grade, data.section),
            ).rowcount
        ),
    )


@router.post("/course")
def course(data: Course, actor=Depends(administrator)):
    return write(
        actor,
        "Assigned teacher",
        lambda db: (
            db.execute(
                """INSERT INTO courses(class_id,teacher_id,subject)
        SELECT %s,id,%s FROM staff_users WHERE id=%s AND active AND role='teacher'
        ON CONFLICT(class_id,subject) DO UPDATE SET teacher_id=excluded.teacher_id""",
                (data.class_id, data.subject, data.teacher_id),
            ).rowcount
        ),
    )


def enroll(db, group, rows):
    for i, (email, roll) in enumerate(rows, 1):
        if not db.execute(
            """INSERT INTO enrollments(class_id,year_id,student_id,roll)
            SELECT c.id,c.year_id,u.id,%s FROM school_classes c,staff_users u
            WHERE c.id=%s AND u.email=%s AND u.role='student' AND u.active""",
            (roll, group, email),
        ).rowcount:
            raise HTTPException(
                422,
                f"Check class and active student email at row {i}. Nothing imported.",
            )
    return len(rows)


@router.post("/enroll")
def register(data: Enroll, actor=Depends(administrator)):
    return write(
        actor,
        "Enrolled",
        lambda db: enroll(db, data.class_id, [(data.email.lower(), data.roll)]),
    )


@router.post("/import/{group}")
def bulk(group: int, file: UploadFile, actor=Depends(administrator)):
    rows = read_rows(file)
    return write(actor, "Imported enrollments", lambda db: enroll(db, group, rows))


@router.post("/promote")
def promote(data: Promotion, actor=Depends(administrator)):
    def save(db):
        n = db.execute(
            """INSERT INTO enrollments(class_id,year_id,student_id,roll)
            SELECT c.id,c.year_id,e.student_id,e.roll FROM enrollments e
            JOIN school_classes c ON c.year_id<>e.year_id JOIN staff_users u ON u.id=e.student_id
            WHERE e.class_id=%s AND c.id=%s AND e.id=ANY(%s) AND u.role='student' AND u.active""",
            (data.source, data.destination, data.students),
        ).rowcount
        if n != len(data.students):
            raise HTTPException(
                422, "Choose active students and a class in a different academic year."
            )
        return n

    return write(actor, "Promoted students", save)


@router.post("/ledger")
def ledger(data: Transaction, actor=Depends(administrator)):
    def save(db):
        eid = data.enrollment_id
        if not db.execute(
            "SELECT id FROM enrollments WHERE id=%s FOR UPDATE", (eid,)
        ).fetchone():
            return 0
        if data.kind in ("Charge", "Payment"):
            if not data.amount:
                raise HTTPException(422, "Enter a positive amount in rupees.")
            balance = db.execute(
                """SELECT coalesce(sum(CASE WHEN kind='Charge' THEN amount ELSE -amount END),0) AS balance
                FROM school_ledger WHERE enrollment_id=%s""",
                (eid,),
            ).fetchone()["balance"]
            if data.kind == "Payment" and data.amount > balance:
                raise HTTPException(409, "Payment exceeds the outstanding balance.")
        else:
            if data.amount:
                raise HTTPException(422, "Library entries have no amount.")
            db.execute("SELECT pg_advisory_xact_lock(hashtext(%s))", (data.reference,))
            last = db.execute(
                """SELECT kind,enrollment_id FROM school_ledger WHERE reference=%s
                AND kind IN ('Issue','Return') ORDER BY id DESC LIMIT 1""",
                (data.reference,),
            ).fetchone()
            out = last and last["kind"] == "Issue"
            if (data.kind == "Issue" and out) or (
                data.kind == "Return" and (not out or last["enrollment_id"] != eid)
            ):
                raise HTTPException(
                    409, "Check the book copy number and current borrower."
                )
        return db.execute(
            "INSERT INTO school_ledger(enrollment_id,kind,amount,reference) VALUES(%s,%s,%s,%s)",
            (eid, data.kind, data.amount, data.reference),
        ).rowcount

    return write(actor, data.kind, save)
