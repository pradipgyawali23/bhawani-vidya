import os
import smtplib
import ssl
from email.message import EmailMessage

from ..database.session import connect
from ..utils.fields import valid_email


def configured():
    return bool(os.getenv("SMTP_HOST") and valid_email(os.getenv("MAIL_FROM", "")))


def alert_address():
    address = os.getenv("SCHOOL_ALERT_EMAIL", "")
    return address if configured() and valid_email(address) else None


def queue(db, submission_id, kind, recipient, body):
    return db.execute(
        """INSERT INTO outgoing(submission_id,kind,recipient,body)
               VALUES (%s,%s,%s,%s) RETURNING id""",
        (submission_id, kind, recipient, body),
    ).fetchone()["id"]


def send(item):
    msg = EmailMessage()
    msg["Subject"] = (
        "New school enquiry"
        if item["kind"] == "alert"
        else "Your enquiry at Shree Bhawani Vidyapeeth Secondary School"
    )
    if item["kind"] == "reset":
        msg["Subject"] = "Bhawani Vidyapeeth password reset"
    msg["From"] = os.environ["MAIL_FROM"]
    msg["To"] = item["recipient"]
    msg.set_content(item["body"])
    context = ssl.create_default_context()
    port = int(os.getenv("SMTP_PORT", "587"))
    host = os.environ["SMTP_HOST"]
    client = (
        smtplib.SMTP_SSL(host, port, timeout=12, context=context)
        if port == 465
        else smtplib.SMTP(host, port, timeout=12)
    )
    with client:
        if port != 465:
            client.starttls(context=context)
        if os.getenv("SMTP_USER"):
            client.login(os.environ["SMTP_USER"], os.environ["SMTP_PASSWORD"])
        client.send_message(msg)


def deliver(mail_id):
    with connect() as db:
        item = db.execute(
            """SELECT m.* FROM outgoing m JOIN submissions s ON s.id=m.submission_id
            WHERE m.id=%s AND m.state='queued' AND s.deleted_at IS NULL FOR UPDATE OF m SKIP LOCKED""",
            (mail_id,),
        ).fetchone()
        if not item:
            return False
        try:
            send(item)
        except (OSError, smtplib.SMTPException, ValueError, KeyError):
            db.execute("UPDATE outgoing SET state='failed' WHERE id=%s", (mail_id,))
            return False
        db.execute("UPDATE outgoing SET state='sent',sent_at=now() WHERE id=%s", (mail_id,))
        if item["kind"] == "reply":
            db.execute(
                "UPDATE submissions SET reviewed=true,replied_at=now() WHERE id=%s",
                (item["submission_id"],),
            )
        return True
