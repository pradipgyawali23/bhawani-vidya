from datetime import UTC, datetime, timedelta
from uuid import uuid4

import bcrypt
import jwt
from fastapi import APIRouter, HTTPException, Request, Response

from ...core.config import JWT_ALGORITHM, local_access, production, signing_key
from ...core.dependencies import identity
from ...core.security import (
    COOKIE,
    DUMMY,
    LIFETIME,
    LOCAL,
    local_key,
    password_hash,
    session_id,
    throttle,
)
from ...database.session import connect, query
from ...modules.audit.service import audit
from ...modules.auth.schema import Login

router = APIRouter()


@router.get("/api/auth/me")
def me(request: Request):
    return {"user": identity(request), "local": local_access()}


@router.post("/api/auth/login")
def login(data: Login, request: Request, response: Response):
    throttle(request, "login", 12)
    password = data.password.get_secret_value()
    actor = None
    expires = datetime.now(UTC) + timedelta(seconds=LIFETIME)
    sid = uuid4()
    with connect() as db:
        if not data.email and local_key(password):
            actor = LOCAL
        elif data.email and len(password.encode()) <= 72:
            row = db.execute(
                """SELECT id,name,email,role,password_hash,change_required FROM staff_users
                                WHERE email=%s AND active FOR UPDATE""",
                (data.email.lower(),),
            ).fetchone()
            if (
                bcrypt.checkpw(
                    password.encode(),
                    row.pop("password_hash").encode() if row else DUMMY,
                )
                and row
            ):
                actor = row

        if actor and data.portal:
            expected = "admin" if actor["role"] == "editor" else actor["role"]
            if expected != data.portal:
                raise HTTPException(401, "Check your account and selected portal.")
        if not actor:
            raise HTTPException(401, "Check your sign-in details.")
        if actor["id"]:
            if actor.pop("change_required"):
                if not data.new_password:
                    raise HTTPException(
                        428, "Choose a new password to finish signing in."
                    )
                if data.new_password == data.password:
                    raise HTTPException(422, "Choose a different password.")
                db.execute(
                    """UPDATE staff_users SET password_hash=%s,change_required=false,
                    reset_digest=NULL,reset_until=NULL WHERE id=%s""",
                    (password_hash(data.new_password), actor["id"]),
                )
                db.execute(
                    "DELETE FROM staff_sessions WHERE user_id=%s", (actor["id"],)
                )
            db.execute(
                "UPDATE staff_users SET last_login=now() WHERE id=%s", (actor["id"],)
            )
        db.execute("DELETE FROM staff_sessions WHERE id=%s", (session_id(request),))
        db.execute(
            "INSERT INTO staff_sessions(id,user_id,expires) VALUES (%s,%s,%s)",
            (sid, actor["id"], expires),
        )
        audit(db, actor, "Signed in", "Account", actor["id"])
    token = jwt.encode(
        {"jti": str(sid), "exp": expires},
        signing_key(),
        algorithm=JWT_ALGORITHM,
    )
    response.set_cookie(
        COOKIE,
        token,
        max_age=LIFETIME,
        httponly=True,
        secure=production() or request.url.scheme == "https",
        samesite="strict",
        path="/api",
    )
    return actor


@router.post("/api/auth/logout", status_code=204)
def logout(request: Request, response: Response):
    query("DELETE FROM staff_sessions WHERE id=%s RETURNING id", (session_id(request),))
    response.delete_cookie(
        COOKIE, path="/api", httponly=True, samesite="strict", secure=production()
    )
