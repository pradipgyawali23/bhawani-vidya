from datetime import date

from fastapi import APIRouter, Depends, HTTPException
from pydantic import Field

from ...core.dependencies import administrator
from ...database.session import connect
from ...utils.fields import Record
from ..teachers.router import teacher
from .office import write

router = APIRouter(prefix="/api/academics")


class Amount(Record):
    amount: int = Field(ge=0, le=10000000)


class Award(Amount):
    reason: str = Field(min_length=1, max_length=160)


class Month(Record):
    month: date


class Payroll(Month):
    teacher_id: int
    gross: int = Field(gt=0, le=10000000)
    deduction: int = Field(ge=0)
    reference: str = Field(min_length=1, max_length=120)


@router.post("/fees/{group}")
def fees(group: int, data: Amount, actor=Depends(administrator)):
    return write(
        actor,
        "Set monthly fee",
        lambda db: (
            db.execute(
                """INSERT INTO fee_rules VALUES(%s,%s)
        ON CONFLICT(class_id) DO UPDATE SET amount=excluded.amount""",
                (group, data.amount),
            ).rowcount
        ),
    )


@router.post("/award/{enrollment}")
def award(enrollment: int, data: Award, actor=Depends(administrator)):
    return write(
        actor,
        "Set scholarship",
        lambda db: (
            db.execute(
                """INSERT INTO fee_awards VALUES(%s,%s,%s)
        ON CONFLICT(enrollment_id) DO UPDATE SET amount=excluded.amount,reason=excluded.reason""",
                (enrollment, data.amount, data.reason),
            ).rowcount
        ),
    )


@router.post("/invoice/{group}")
def generate(group: int, data: Month, actor=Depends(administrator)):
    month = data.month.strftime("%Y-%m")

    def charge(db):
        rule = db.execute(
            "SELECT amount FROM fee_rules WHERE class_id=%s FOR SHARE", (group,)
        ).fetchone()
        if not rule:
            raise HTTPException(422, "Set the monthly fee first.")
        rows = db.execute(
            """INSERT INTO school_ledger(enrollment_id,kind,amount,reference)
            SELECT e.id,'Charge',greatest(0,%s-coalesce(a.amount,0)),%s FROM enrollments e
            LEFT JOIN fee_awards a ON a.enrollment_id=e.id WHERE e.class_id=%s ON CONFLICT DO NOTHING""",
            (rule["amount"], "Tuition " + month, group),
        ).rowcount
        return {"generated": rows}

    return write(actor, "Generated tuition", charge)


@router.post("/payroll")
def payroll(data: Payroll, actor=Depends(administrator)):
    if data.deduction > data.gross:
        raise HTTPException(422, "Deductions exceed gross pay.")
    return write(
        actor,
        "Recorded payroll",
        lambda db: (
            db.execute(
                """INSERT INTO payroll(teacher_id,month,gross,deduction,reference)
        SELECT id,%s,%s,%s,%s FROM staff_users WHERE id=%s AND role='teacher' AND active""",
                (
                    data.month.replace(day=1),
                    data.gross,
                    data.deduction,
                    data.reference,
                    data.teacher_id,
                ),
            ).rowcount
        ),
    )


@router.get("/payslips")
def payslips(uid=Depends(teacher)):
    with connect() as db:
        return db.execute(
            "SELECT * FROM payroll WHERE teacher_id=%s ORDER BY month DESC", (uid,)
        ).fetchall()
