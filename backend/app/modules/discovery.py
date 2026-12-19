"""Public HTML publication previews and sitemap."""

from html import escape
from xml.etree import ElementTree as ET

from fastapi import APIRouter, HTTPException, Request, Response
from fastapi.responses import HTMLResponse

from ..core.config import PUBLIC_URL
from ..database.session import query

router = APIRouter(include_in_schema=False)


def base_url(request):
    return (PUBLIC_URL or str(request.base_url)).rstrip("/")


@router.get("/publication/{post_id}", response_class=HTMLResponse)
def publication(post_id: int, request: Request):
    rows = query(
        """SELECT title, body, section FROM public_posts
        WHERE id=%s AND section IN ('News','Event','Notices')""",
        (post_id,),
    )
    if not rows:
        raise HTTPException(404, "Publication not found")
    post = rows[0]
    title = escape(post["title"])
    body = escape(post["body"])
    description = escape(" ".join(post["body"].split())[:200] or post["title"])
    base = escape(base_url(request), quote=True)
    path = "Notices" if post["section"] == "Notices" else "News"
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Bhawani Vidyapeeth</title><meta name="description" content="{description}">
<link rel="canonical" href="{base}/publication/{post_id}">
<meta property="og:type" content="article"><meta property="og:title" content="{title}">
<meta property="og:description" content="{description}"><meta property="og:image" content="{base}/assembly.png">
<meta property="og:url" content="{base}/publication/{post_id}">
<style>body{{margin:0;background:#f6f8fb;color:#102d4d;font:1.1rem/1.6 system-ui}}
main{{max-width:44rem;margin:auto;padding:clamp(1rem,5vw,4rem);overflow-wrap:anywhere}}
h1{{font: bold clamp(2rem,5vw,3rem) Georgia}}article p{{white-space:pre-line}}
a{{color:#15578b}}</style></head><body><main><a href="/">Bhawani Vidyapeeth Secondary School</a>
<article><h1>{title}</h1><p>{body}</p></article>
<a href="/#{path}/{post_id}">Open full publication and attachments</a></main></body></html>"""


@router.get("/sitemap.xml")
def sitemap(request: Request):
    root = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    base = base_url(request)
    paths = ["/"] + [
        f"/publication/{row['id']}"
        for row in query(
            """SELECT id FROM public_posts WHERE NOT demo
            AND section IN ('News','Event','Notices') ORDER BY id"""
        )
    ]
    for path in paths:
        ET.SubElement(ET.SubElement(root, "url"), "loc").text = base + path
    return Response(
        ET.tostring(root, encoding="utf-8", xml_declaration=True),
        media_type="application/xml",
    )


@router.get("/robots.txt")
def robots(request: Request):
    rules = "User-agent: *\nDisallow: /api/\nDisallow: /admin\n"
    return Response(rules + f"Sitemap: {base_url(request)}/sitemap.xml\n", media_type="text/plain")
