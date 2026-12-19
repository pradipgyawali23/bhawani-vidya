from fastapi import APIRouter

from ...core.dependencies import protected
from ...database.session import query

router = APIRouter()


@router.get("/api/admin/activity", dependencies=protected)
def activity():
    return query("SELECT * FROM activity ORDER BY id DESC LIMIT 250")
