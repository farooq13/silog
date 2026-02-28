"""
Celery Tasks — Email Notifications
All email sending is done asynchronously to avoid blocking API responses.
Deadline reminder task runs on a schedule via Celery Beat.
"""

import logging
from celery import shared_task
from django.utils import timezone
from datetime import timedelta

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_comment_notification_email(self, entry_id: str, comment_id: str, supervisor_id: str) -> None:
    """Send email to student when supervisor adds a comment."""
    try:
        from apps.logbook.models import LogbookEntry, Comment
        from django.contrib.auth import get_user_model
        from .email_service import notify_supervisor_commented

        User = get_user_model()
        entry = LogbookEntry.objects.select_related("student").get(pk=entry_id)
        comment = Comment.objects.get(pk=comment_id)
        supervisor = User.objects.get(pk=supervisor_id)

        notify_supervisor_commented(entry, comment, supervisor)

    except Exception as exc:
        logger.error("Comment email task failed: %s", str(exc), exc_info=True)
        raise self.retry(exc=exc)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_report_reviewed_email(self, report_id: str, review_id: str, supervisor_id: str) -> None:
    """Send email to student when supervisor reviews their weekly report."""
    try:
        from apps.logbook.models import WeeklyReport, ReportReview
        from django.contrib.auth import get_user_model
        from .email_service import notify_report_reviewed

        User = get_user_model()
        report = WeeklyReport.objects.select_related("student").get(pk=report_id)
        review = ReportReview.objects.get(pk=review_id)
        supervisor = User.objects.get(pk=supervisor_id)

        notify_report_reviewed(report, review, supervisor)

    except Exception as exc:
        logger.error("Report review email task failed: %s", str(exc), exc_info=True)
        raise self.retry(exc=exc)


@shared_task(bind=True, max_retries=3, default_retry_delay=60)
def send_student_assigned_email(self, student_id: str, supervisor_id: str, assignment_type: str) -> None:
    """Send email to supervisor when a student assigns them."""
    try:
        from django.contrib.auth import get_user_model
        from .email_service import notify_student_assigned

        User = get_user_model()
        student = User.objects.get(pk=student_id)
        supervisor = User.objects.get(pk=supervisor_id)

        notify_student_assigned(student, supervisor, assignment_type)

    except Exception as exc:
        logger.error("Student assigned email task failed: %s", str(exc), exc_info=True)
        raise self.retry(exc=exc)


@shared_task
def send_siwes_deadline_reminders() -> None:
    """
    Scheduled task — runs daily via Celery Beat.
    Sends deadline reminder emails to students whose SIWES ends in 7 or 1 day.
    """
    from django.contrib.auth import get_user_model
    from .email_service import notify_siwes_deadline

    User  = get_user_model()
    today = timezone.now().date()

    reminder_days = [7, 1]

    for days in reminder_days:
        target_date = today + timedelta(days=days)

        students = User.objects.filter(
            role="student",
            siwes_end_date=target_date,
            is_active=True,
        )

        for student in students:
            try:
                notify_siwes_deadline(student, days_remaining=days)
                logger.info(
                    "SIWES deadline reminder sent: %s (%d days remaining)",
                    student.email, days
                )
            except Exception as exc:
                logger.error(
                    "Failed to send deadline reminder to %s: %s",
                    student.email, str(exc), exc_info=True
                )

    logger.info("SIWES deadline reminder task completed for %s", today)