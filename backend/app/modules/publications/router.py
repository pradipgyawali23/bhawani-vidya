import os
import re
from datetime import UTC, date
from email.utils import format_datetime
from xml.etree import ElementTree as ET

from fastapi import APIRouter, HTTPException, Query, Request, Response

from ...database.session import connect, query
from ...modules.cms.service import NOTICE_ORDER, ORDER, enrich

router = APIRouter()


@router.get("/api/notices")
@router.get("/api/news")
@router.get("/api/albums")
@router.get("/api/downloads")
def archive(
    request: Request,
    q: str = Query("", max_length=120),
    category: str = Query("", max_length=120),
    start: date | None = None,
    end: date | None = None,
    page: int = Query(1, ge=1, le=100000),
    limit: int = Query(9, ge=1, le=30),
):
    if start and end and start > end:
        raise HTTPException(422, "Choose an end date on or after the start date.")
    route = request.url.path.rsplit("/", 1)[-1]
    where = [
        {
            "notices": "section='Notices'",
            "news": "section IN ('News','Event')",
            "albums": "section='Gallery'",
            "downloads": """(section IN ('Downloads','Calendar PDF') OR
            EXISTS (SELECT 1 FROM media WHERE post_id=p.id AND kind='pdf'))""",
        }[route]
    ]
    args = []
    if category:
        field = "section" if route == "news" else "COALESCE(details->>'category','General')"
        where.append(field + "=%s")
        args.append(category)
    if q.strip():
        where.append("""strpos(lower(concat_ws(' ', title,body,details->>'titleNe',
            details->>'bodyNe',(SELECT string_agg(name,' ') FROM media WHERE post_id=p.id))),
            lower(%s))>0""")
        args.append(q.strip())
    for op, value in ((">=", start), ("<=", end)):
        if value:
            where.append(
                "COALESCE(event_date,(publish_at AT TIME ZONE 'Asia/Kathmandu')::date) " + op + " %s"
            )
            args.append(value)
    source = " FROM public_posts p WHERE " + " AND ".join(where)
    order = NOTICE_ORDER if route == "notices" else ORDER
    with connect() as db:
        total = db.execute("SELECT count(*) AS count" + source, args).fetchone()["count"]
        rows = db.execute(
            "SELECT *" + source + " ORDER BY " + order + " LIMIT %s OFFSET %s",
            (*args, limit, (page - 1) * limit),
        ).fetchall()
        return {"items": enrich(db, rows), "total": total}


@router.get("/api/notices/{slug}")
@router.get("/api/news/{slug}")
@router.get("/api/albums/{slug}")
def detail(request: Request, slug: int):
    sections = {"albums": ["Gallery"], "news": ["News", "Event"], "notices": ["Notices"]}[
        request.url.path.split("/")[2]
    ]
    with connect() as db:
        rows = db.execute(
            "SELECT * FROM public_posts WHERE section=ANY(%s) AND id=%s", (sections, slug)
        ).fetchall()
        if not rows:
            raise HTTPException(404, "Publication not found")
        return enrich(db, rows)[0]


@router.post("/api/notices/{slug}/view", status_code=204)
def count_view(slug: int):
    query(
        """UPDATE posts SET views=views+1 WHERE id=%s AND section='Notices'
             AND id IN (SELECT id FROM public_posts) RETURNING id""",
        (slug,),
    )
    return Response(status_code=204)


def element(parent, tag, value):
    child = ET.SubElement(parent, tag)
    child.text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", value)


@router.get("/rss.xml")
def feed(request: Request):
    root = ET.Element("rss", version="2.0")
    channel = ET.SubElement(root, "channel")
    base = os.getenv("PUBLIC_URL", str(request.base_url)).rstrip("/")
    element(channel, "title", "Shree Bhawani Vidyapeeth Secondary School")
    element(channel, "link", base + "/#Notices")
    element(channel, "description", "School notices from Khanigaun, Phalewas, Parbat")
    rows = query("""SELECT * FROM public_posts WHERE section='Notices' AND NOT demo
                    ORDER BY publish_at DESC,id DESC LIMIT 30""")
    for row in rows:
        item = ET.SubElement(channel, "item")
        url = base + "/#Notices/" + str(row["id"])
        for tag, value in (
            ("title", row["title"]),
            ("link", url),
            ("guid", url),
            ("category", row["details"].get("category", "General")),
            ("description", row["body"] or row["title"]),
            ("pubDate", format_datetime(row["publish_at"].astimezone(UTC), usegmt=True)),
        ):
            element(item, tag, value)
    return Response(
        ET.tostring(root, encoding="utf-8", xml_declaration=True), media_type="application/rss+xml"
    )
