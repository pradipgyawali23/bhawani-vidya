from fastapi import APIRouter, Depends, HTTPException
from psycopg.errors import UniqueViolation

from ...core.config import local_access
from ...core.dependencies import administrator
from ...core.security import password_hash
from ...database.session import connect, query
from ...modules.audit.service import audit
from ...modules.users.schema import Account

router = APIRouter()

COLUMNS = "id, name, email, role, active, last_login"


@router.get("/api/admin/users")
def accounts(actor=Depends(administrator)):
    return query(f"SELECT {COLUMNS} FROM staff_users ORDER BY name")


@router.post("/api/admin/users", status_code=201)
def create_user(data: Account, actor=Depends(administrator)):
    try:
        with connect() as db:
            row = db.execute(
                f"""INSERT INTO staff_users(name,email,role,active,password_hash,change_required)
                VALUES (%s,%s,%s,%s,%s,true) RETURNING {COLUMNS}""",
                (
                    data.name,
                    data.email,
                    data.role,
                    data.active,
                    password_hash(data.password),
                ),
            ).fetchone()
            audit(db, actor, "Created", "Account", row["id"], row["name"])
            return row
    except UniqueViolation:
        raise HTTPException(409, "That email address is already in use.")


@router.put("/api/admin/users/{user_id}")
def update_user(user_id: int, data: Account, actor=Depends(administrator)):
    if actor["id"] == user_id and (not data.active or data.role != "admin"):
        raise HTTPException(409, "You cannot remove your own administrator access.")
    hashed = password_hash(data.password) if data.password else None
    try:
        with connect() as db:
            db.execute("LOCK TABLE staff_users IN SHARE ROW EXCLUSIVE MODE")
            previous = db.execute(
                "SELECT role FROM staff_users WHERE id=%s", (user_id,)
            ).fetchone()
            if previous and previous["role"] != data.role:
                db.execute(
                    "DELETE FROM family_links WHERE parent_id=%s OR child_id=%s",
                    (user_id, user_id),
                )
            row = db.execute(
                f"""UPDATE staff_users SET name=%s,email=%s,role=%s,active=%s,
               reset_digest=NULL,reset_until=NULL,change_required=change_required OR %s,password_hash=coalesce(%s,password_hash) WHERE id=%s RETURNING {COLUMNS}""",
                (
                    data.name,
                    data.email,
                    data.role,
                    data.active,
                    bool(hashed),
                    hashed,
                    user_id,
                ),
            ).fetchone()
            if not row:
                raise HTTPException(404, "Account not found.")
            if (
                not db.execute(
                    "SELECT 1 FROM staff_users WHERE active AND role='admin'"
                ).fetchone()
                and not local_access()
            ):
                raise HTTPException(409, "Keep at least one active administrator.")
            if hashed or user_id != actor["id"]:
                db.execute("DELETE FROM staff_sessions WHERE user_id=%s", (user_id,))
            audit(db, actor, "Updated", "Account", user_id, data.name)
            return row
    except UniqueViolation:
        raise HTTPException(409, "That email address is already in use.")
