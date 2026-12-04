import os
import smtplib
from email.message import EmailMessage
from db import run_query, run_change

DEFAULT_CHAIRPERSON_EMAIL = "chairperson.AI@duet.com"


def chairperson_email():
    """The chairperson's address, read from the database."""
    rows = run_query("SELECT email FROM chairperson_account LIMIT 1")
    return rows[0][0] if rows else DEFAULT_CHAIRPERSON_EMAIL


def send_email(to_addr, subject, body):
    """Send an email and always keep a copy in the email_log table.
    Real sending only happens if SMTP_HOST (and usually SMTP_USER / SMTP_PASSWORD)
    are set as environment variables. Otherwise the email is only logged,
    which is enough for a demo. Returns True if it was really delivered."""
    delivered = 0
    host = os.environ.get("SMTP_HOST")
    if host:
        try:
            msg = EmailMessage()
            msg["From"] = os.environ.get("SMTP_FROM", "portal@duet.com")
            msg["To"] = to_addr
            msg["Subject"] = subject
            msg.set_content(body)
            with smtplib.SMTP(host, int(os.environ.get("SMTP_PORT", "587")), timeout=10) as server:
                server.starttls()
                if os.environ.get("SMTP_USER"):
                    server.login(os.environ["SMTP_USER"], os.environ.get("SMTP_PASSWORD", ""))
                server.send_message(msg)
            delivered = 1
        except Exception as error:
            print("Email could not be sent:", error)
    run_change(
        "INSERT INTO email_log (to_addr, subject, body, delivered) VALUES (%s, %s, %s, %s)",
        (to_addr, subject, body, delivered))
    return bool(delivered)
