from fastapi import APIRouter

from ...core.dependencies import protected
from ...database.session import connect
from ...services.email import alert_address, configured

router = APIRouter()


@router.get("/api/admin/stats", dependencies=protected)
def stats():
    with connect() as db:
        totals = db.execute("""SELECT
            count(*) FILTER(WHERE NOT draft AND publish_at<=now()) AS published,
            count(*) FILTER(WHERE draft) AS drafts,
            count(*) FILTER(WHERE NOT draft AND publish_at>now()) AS scheduled,
            (SELECT count(*) FROM submissions WHERE deleted_at IS NULL AND NOT reviewed) AS unread
            FROM posts WHERE deleted_at IS NULL""").fetchone()
        mail = db.execute("""SELECT count(*) FILTER (WHERE state='queued') AS queued,
            count(*) FILTER (WHERE state='failed') AS failed,
            count(*) FILTER (WHERE state='sent') AS sent FROM outgoing""").fetchone()
        mail.update(configured=configured(), alerts=bool(alert_address()))
        readership = db.execute("""SELECT coalesce(sum(views),0)::bigint AS views,
            coalesce(sum(downloads),0)::bigint AS downloads FROM public_posts WHERE NOT demo""").fetchone()
        top = db.execute("""SELECT id,title,views,downloads FROM public_posts WHERE section='Notices'
                            ORDER BY views DESC,downloads DESC,publish_at DESC LIMIT 5""").fetchall()
        latest = db.execute("""SELECT id,category,name,reviewed,created FROM submissions
            WHERE deleted_at IS NULL ORDER BY created DESC LIMIT 5""").fetchall()
    return {
        **totals,
        "top": top,
        "latest": latest,
        "mail": mail,
        "readership": readership,
    }
