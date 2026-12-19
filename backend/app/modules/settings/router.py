from fastapi import APIRouter, Depends

from ...core.dependencies import administrator
from ...database.session import connect, query
from ...modules.audit.service import audit
from ...modules.settings.schema import Settings

router = APIRouter()


@router.get("/api/settings/public")
def settings():
    return query("SELECT site_title,description,theme FROM preview_settings")[0]


@router.put("/api/admin/settings")
def save_settings(data: Settings, actor=Depends(administrator)):
    with connect() as db:
        db.execute(
            "UPDATE preview_settings SET site_title=%s,description=%s",
            (data.site_title, data.description),
        )
        audit(db, actor, "Edited", "Site settings")
    return data


@router.put("/api/admin/demo")
def demo(enabled: bool, actor=Depends(administrator)):
    with connect() as db:
        audit(db, actor, "Enabled" if enabled else "Disabled", "Demo")
        return db.execute(
            "UPDATE preview_settings SET show_demo=%s RETURNING show_demo", (enabled,)
        ).fetchone()
