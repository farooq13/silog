"""
All emails are sent asynchronously via Celery tasks.

Supported notifications:
  - Supervisor commented on a student's entry
  - Weekly report approved or revision requested
  - New student assigned to supervisor
  - SIWES deadline reminders (7 days and 1 day before end date)
"""

import logging
from django.core.mail import EmailMultiAlternatives
from django.template.loader import render_to_string
from django.conf import settings
from django.utils.html import strip_tags

logger = logging.getLogger(__name__)


def send_email(subject: str, to_email: str, template: str, context: dict) -> bool:
    """
    Core email sender — renders HTML template and sends with plain text fallback.

    Args:
        subject:  Email subject line
        to_email: Recipient email address
        template: Template path relative to templates/emails/
        context:  Template context variables

    Returns:
        True if sent successfully, False otherwise
    """
    try:
        context.setdefault("frontend_url", getattr(settings, "FRONTEND_URL", "http://localhost:5173"))
        context.setdefault("app_name", "Silog")

        html_content  = render_to_string(f"emails/{template}", context)
        text_content  = strip_tags(html_content)
        from_email    = getattr(settings, "DEFAULT_FROM_EMAIL", "Silog <fidbyte@gmail.com>")

        msg = EmailMultiAlternatives(
            subject=subject,
            body=text_content,
            from_email=from_email,
            to=[to_email],
        )
        msg.attach_alternative(html_content, "text/html")
        msg.send(fail_silently=False)

        logger.info("Email sent: %s → %s", subject, to_email)
        return True

    except Exception as exc:
        logger.error("Email failed: %s → %s | Error: %s", subject, to_email, str(exc), exc_info=True)
        return False


# Public notification functions 


def notify_supervisor_commented(entry, comment, supervisor) -> None:
    """Email student when supervisor comments on their logbook entry."""
    send_email(
        subject=f"New comment on your entry — {entry.title}",
        to_email=entry.student.email,
        template="comment_added.html",
        context={
            "student":entry.student,
            "supervisor":supervisor,
            "entry":entry,
            "comment":comment,
            "entry_url":f"{settings.FRONTEND_URL}/logbook/{entry.id}",
        },
    )


def notify_report_reviewed(report, review, supervisor) -> None:
    """Email student when supervisor approves or requests revision on their weekly report."""
    is_approved  = review.action == "approved"
    action_label = "approved" if is_approved else "needs revision"

    send_email(
        subject=f"Your weekly report has been {action_label}",
        to_email=report.student.email,
        template="report_reviewed.html",
        context={
            "student":report.student,
            "supervisor":supervisor,
            "report":report,
            "review":review,
            "is_approved":is_approved,
            "reports_url":f"{settings.FRONTEND_URL}/weekly-reports",
        },
    )


def notify_student_assigned(student, supervisor, assignment_type) -> None:
    """Email supervisor when a student assigns them."""
    send_email(
        subject=f"New student assigned — {student.full_name}",
        to_email=supervisor.email,
        template="student_assigned.html",
        context={
            "supervisor":supervisor,
            "student":student,
            "assignment_type":assignment_type,
            "dashboard_url":f"{settings.FRONTEND_URL}/supervisor",
        },
    )


def notify_siwes_deadline(student, days_remaining: int) -> None:
    """Email student with SIWES deadline reminder."""
    send_email(
        subject=f"SIWES ending in {days_remaining} day{'s' if days_remaining > 1 else ''} — complete your logbook",
        to_email=student.email,
        template="siwes_deadline.html",
        context={
            "student":student,
            "days_remaining":days_remaining,
            "siwes_end_date":student.siwes_end_date,
            "logbook_url":f"{settings.FRONTEND_URL}/logbook",
            "analytics_url":f"{settings.FRONTEND_URL}/analytics",
        },
    )