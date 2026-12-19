from fastapi import Depends, HTTPException, Request

from ..core.config import local_access
from ..core.security import LOCAL, local_key, session_id
from ..database.session import query


def identity(request: Request):
    header = request.headers.get("authorization", "")
    if header.startswith("Bearer ") and local_key(header[7:]):
        return LOCAL
    sid = session_id(request)
    if sid:
        rows = query(
            """SELECT u.id,u.name,u.email,u.role FROM staff_sessions s
             LEFT JOIN staff_users u ON u.id=s.user_id
             WHERE s.id=%s AND s.expires>now() AND (u.active OR s.user_id IS NULL)""",
            (sid,),
        )
        if rows:
            if rows[0]["id"]:
                return rows[0]
            if local_access():
                return LOCAL
    return None


def staff(request: Request):
    actor = identity(request)
    if not actor:
        raise HTTPException(401, "Sign in again to continue.")
    if actor["role"] not in {"admin", "editor"}:
        raise HTTPException(403, "Staff access required.")
    return actor


def administrator(actor=Depends(staff)):
    if actor["role"] != "admin":
        raise HTTPException(403, "Administrator access required.")
    return actor


protected = [Depends(staff)]
