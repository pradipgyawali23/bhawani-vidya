from fastapi import (
    APIRouter,
    BackgroundTasks,
    Depends,
    Form,
    HTTPException,
    Request,
    Response,
    UploadFile,
)
from pydantic import ValidationError

from ...core.dependencies import staff
from ...core.security import throttle
from ...database.session import connect, query
from ...modules.audit.service import audit
from ...modules.messages.schema import Reply, Review, Submission
from ...services import email as mail
from ...services.storage import MAX_BYTES, prepare
from ...utils.fields import valid_email

router = APIRouter()


@router.post("/api/alumni", status_code=201)
@router.post("/api/apply", status_code=201)
@router.post("/api/enquiries", status_code=201)
@router.post("/api/messages", status_code=201)
def submit(
    request: Request,
    tasks: BackgroundTasks,
    name: str = Form(),
    contact: str = Form(),
    message: str = Form(),
    category: str = Form(""),
    website: str = Form(""),
    batch: str = Form(""),
    consent: bool = Form(False),
    parent_name: str = Form(""),
    grade: int | None = Form(None),
    email: str = Form(""),
    subject: str = Form(""),
    file: UploadFile | None = None,
):
    throttle(request, "forms", 15)
    if website:
        raise HTTPException(422, "Invalid fields")
    category = {"enquiries": "Admissions", "messages": "Contact", "alumni": "Alumni"}.get(
        request.url.path.split("/")[-1], category
    )
    try:
        row = Submission(
            category=category,
            batch=batch,
            consent=consent,
            name=name,
            contact=contact,
            message=message,
            parent_name=parent_name,
            grade=grade,
            email=email,
            subject=subject,
        )
    except ValidationError:
        raise HTTPException(422, "Check your contact and admission details.")
    ext = content = None
    if file and file.filename:
        if category not in {"Admissions", "Career"} or not file.filename.lower().endswith(".pdf"):
            raise HTTPException(422, "Choose a PDF for the admission or career form.")
        kind, content, _, _ = prepare(file.filename, file.file.read(MAX_BYTES + 1))
        if kind != "pdf":
            raise HTTPException(422, "Choose a PDF file.")
        ext = "pdf"
    with connect() as db:
        sid = db.execute(
            """INSERT INTO submissions(category,name,contact,message,extension,attachment,
                    parent_name,grade,email,subject,batch,consent) VALUES (%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s,%s) RETURNING id""",
            (
                row.category,
                row.name,
                row.contact,
                row.message,
                ext,
                content,
                row.parent_name,
                row.grade,
                row.email,
                row.subject,
                row.batch,
                row.consent,
            ),
        ).fetchone()["id"]
        recipient = mail.alert_address()
        if recipient:
            mid = mail.queue(
                db,
                sid,
                "alert",
                recipient,
                f"New {row.category} enquiry #{sid}. Open the staff portal inbox to review it.",
            )
            tasks.add_task(mail.deliver, mid)
    return {"received": True}


@router.get("/api/admin/inbox")
@router.get("/api/submissions")
def inbox(actor=Depends(staff)):
    return query("""SELECT s.id,category,name,contact,message,reviewed,s.created,extension,parent_name,grade,
                 email,subject,batch,consent,note,replied_at,CASE WHEN replied_at IS NOT NULL THEN 'replied'
                 WHEN reviewed THEN 'seen' ELSE 'new' END AS status,
                 COALESCE((SELECT json_agg(json_build_object('id',m.id,'kind',m.kind,'state',m.state,
                   'body',CASE WHEN kind='reply' THEN body END,'created',m.created) ORDER BY m.id DESC)
                   FROM outgoing m WHERE m.submission_id=s.id),'[]') AS history
                 FROM submissions s WHERE deleted_at IS NULL ORDER BY s.id DESC""")


@router.get("/api/submissions/{id}/file")
def document(id: int, actor=Depends(staff)):
    with connect() as db:
        row = db.execute(
            """SELECT attachment,extension FROM submissions WHERE id=%s
                    AND deleted_at IS NULL AND attachment IS NOT NULL""",
            (id,),
        ).fetchone()
        if not row:
            raise HTTPException(404)
        audit(db, actor, "Downloaded file", "Enquiry", id)
    ext = row["extension"] if row["extension"] in {"pdf", "docx", "doc"} else "bin"
    return Response(
        row["attachment"],
        media_type="application/octet-stream",
        headers={"Content-Disposition": f'attachment; filename="document-{id}.{ext}"'},
    )


@router.patch("/api/submissions/{id}")
def review(id: int, data: Review | None = None, actor=Depends(staff)):
    with connect() as db:
        row = db.execute(
            "SELECT reviewed,note FROM submissions WHERE id=%s AND deleted_at IS NULL FOR UPDATE", (id,)
        ).fetchone()
        if not row:
            raise HTTPException(404, "Enquiry not found.")
        status = data.status if data else "new" if row["reviewed"] else "seen"
        audit(db, actor, "Marked " + status, "Enquiry", id)
        return db.execute(
            """UPDATE submissions SET reviewed=%s,note=%s,
                replied_at=CASE WHEN %s THEN coalesce(replied_at,now()) ELSE NULL END
                WHERE id=%s RETURNING reviewed""",
            (status != "new", data.note if data else row["note"], status == "replied", id),
        ).fetchall()


@router.post("/api/submissions/{id}/reply")
def reply(id: int, data: Reply, actor=Depends(staff)):
    if not mail.configured():
        raise HTTPException(503, "School email is not configured. No message was sent.")
    with connect() as db:
        row = db.execute(
            "SELECT email,contact FROM submissions WHERE id=%s AND deleted_at IS NULL", (id,)
        ).fetchone()
        if not row:
            raise HTTPException(404, "Enquiry not found.")
        recipient = row["email"] or row["contact"]
        if not valid_email(recipient):
            raise HTTPException(422, "This enquiry has no email address.")
        mid = mail.queue(db, id, "reply", recipient, data.body)
        audit(db, actor, "Requested email reply", "Enquiry", id)
    return {"sent": mail.deliver(mid)}


@router.post("/api/admin/outgoing/{mail_id}/retry")
def retry(mail_id: int, actor=Depends(staff)):
    if not mail.configured():
        raise HTTPException(503, "School email is not configured.")
    with connect() as db:
        item = db.execute(
            """UPDATE outgoing SET state='queued' WHERE id=%s AND
            (state='failed' OR (state='queued' AND created<now()-interval '5 minutes'))
            AND submission_id IN (SELECT id FROM submissions WHERE deleted_at IS NULL)
            RETURNING submission_id""",
            (mail_id,),
        ).fetchone()
        if not item:
            raise HTTPException(409, "Check delivery status before retrying.")
        audit(db, actor, "Retried email", "Enquiry", item["submission_id"])
    return {"sent": mail.deliver(mail_id)}


@router.delete("/api/submissions/{id}")
def discard(id: int, actor=Depends(staff)):
    with connect() as db:
        rows = db.execute(
            "UPDATE submissions SET deleted_at=now() WHERE id=%s AND deleted_at IS NULL RETURNING id",
            (id,),
        ).fetchall()
        if not rows:
            raise HTTPException(404, "Enquiry not found.")
        audit(db, actor, "Moved to bin", "Enquiry", id)
        return rows
