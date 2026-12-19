from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException
from PIL import Image, ImageOps
from pypdf import PdfReader

MAX_BYTES = 5 * 1024 * 1024

IMAGE_SECTIONS = {"Gallery", "News", "Event", "Notices", "Staff", "Banner", "Principal message"}

DOCUMENT_SECTIONS = {"Notices", "Downloads", "News", "Event", "Calendar PDF"}


def webp(image, width):
    output = BytesIO()
    copy = image.copy()
    copy.thumbnail((width, width), Image.Resampling.LANCZOS)
    copy.save(output, "WEBP", quality=82, method=4, exif=b"", icc_profile=None)
    return output.getvalue()


def prepare(name, data):
    if not data or len(data) > MAX_BYTES:
        raise HTTPException(413, "Choose a nonempty file of up to 5 MB.")
    try:
        if name.lower().endswith(".pdf") and data.startswith(b"%PDF-"):
            pdf = PdfReader(BytesIO(data), strict=True)
            if pdf.is_encrypted or not 1 <= len(pdf.pages) <= 300:
                raise ValueError()
            root = pdf.root_object
            names = root["/Names"] if "/Names" in root else {}  # noqa: SIM401 - [] resolves indirect PDF objects
            open_action = root["/OpenAction"] if "/OpenAction" in root else None  # noqa: SIM401 - resolve indirect actions
            if (
                isinstance(open_action, dict)
                or "/AA" in root
                or "/JavaScript" in names
                or "/EmbeddedFiles" in names
            ):
                raise ValueError()
            if any("/AA" in page for page in pdf.pages):
                raise ValueError()
            return "pdf", data, None, None
        with Image.open(BytesIO(data), formats=["JPEG", "PNG", "WEBP"]) as raw:
            if raw.width * raw.height > 24_000_000 or getattr(raw, "is_animated", False):
                raise ValueError()
            image = ImageOps.exif_transpose(raw).convert("RGB")
            return "image", webp(image, 1600), webp(image, 840), webp(image, 400)
    except Exception as exc:
        raise HTTPException(
            422, "Choose a valid JPG, PNG, WebP (up to 24 MP) or unlocked PDF (up to 300 pages)."
        ) from exc


def store(db, name, prepared):
    kind, data, medium, thumb = prepared
    label = "".join(ch for ch in Path(name).stem if ch.isprintable())[:110] or "school"
    filename = label + (".webp" if kind == "image" else ".pdf")
    return db.execute(
        """INSERT INTO media(id, name, kind, content, medium, thumb, bytes)
           VALUES (%s,%s,%s,%s,%s,%s,%s) RETURNING id,name,kind,bytes""",
        (uuid4(), filename, kind, data, medium, thumb, len(data)),
    ).fetchone()


def attach(db, post_id, section, files):
    """Claim staged files and replace metadata in the post's transaction."""
    if files is None:
        return
    for index, item in enumerate(files):
        row = db.execute(
            """UPDATE media SET post_id=%s, position=%s, alt=%s, caption=%s
               WHERE id=%s AND (post_id IS NULL OR post_id=%s) RETURNING kind""",
            (post_id, index, item.alt, item.caption, item.id, post_id),
        ).fetchone()
        if not row:
            raise HTTPException(409, "Attachment expired or already belongs to another post.")
        if row["kind"] == "image" and (not item.alt or section not in IMAGE_SECTIONS):
            raise HTTPException(422, "Choose a photo section and add alternative text.")
        if row["kind"] == "pdf" and section not in DOCUMENT_SECTIONS:
            raise HTTPException(422, "PDF not supported for this section.")
    db.execute(
        "DELETE FROM media WHERE post_id=%s AND NOT (id=ANY(%s::uuid[]))",
        (post_id, [item.id for item in files]),
    )

