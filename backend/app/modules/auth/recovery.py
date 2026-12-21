from hashlib import sha256
from secrets import token_urlsafe

from fastapi import APIRouter, BackgroundTasks, HTTPException, Request
from pydantic import Field, SecretStr

from ...core.security import password_hash, throttle
from ...database.session import connect
from ...services import email
from ...utils.fields import Record
from ..audit.service import audit

router = APIRouter(prefix="/api/auth")


class Address(Record):
    email: str = Field(min_length=3, max_length=150)


class Reset(Address):
    code: SecretStr
    password: SecretStr


def digest(value):
    return sha256(value.encode()).hexdigest()


def issue(address):
    code = token_urlsafe(24)
    with connect() as db:
        row = db.execute(
            """UPDATE staff_users SET reset_digest=%s,reset_until=now()+interval '15 minutes'
            WHERE email=%s AND active AND (reset_until IS NULL OR reset_until < now()+interval '14 minutes')
            RETURNING email""",
            (digest(code), address),
        ).fetchone()
    if row:
        email.send(
            {
                "kind": "reset",
                "recipient": row["email"],
                "body": f"Enter this code on the school sign-in page within 15 minutes.\n\n{code}\n\nIf you did not request this, ignore this email.",
            }
        )


@router.post("/forgot", status_code=202)
def forgot(data: Address, request: Request, tasks: BackgroundTasks):
    throttle(request, "forgot", 5)
    if not email.configured():
        raise HTTPException(
            503, "Email recovery is unavailable. Contact the school office."
        )
    tasks.add_task(issue, data.email.strip().lower())
    return {"accepted": True}


@router.post("/reset", status_code=204)
def reset(data: Reset, request: Request):
    throttle(request, "reset", 8)
    with connect() as db:
        row = db.execute(
            """SELECT id,name,email FROM staff_users WHERE email=%s AND active
            AND reset_digest=%s AND reset_until>now() FOR UPDATE""",
            (data.email.strip().lower(), digest(data.code.get_secret_value().strip())),
        ).fetchone()
        if not row:
            raise HTTPException(400, "Invalid or expired recovery code.")
        db.execute(
            """UPDATE staff_users SET password_hash=%s,change_required=false,
            reset_digest=NULL,reset_until=NULL WHERE id=%s""",
            (password_hash(data.password), row["id"]),
        )
        db.execute("DELETE FROM staff_sessions WHERE user_id=%s", (row["id"],))
        audit(db, row, "Reset password", "Account", row["id"])
