import logging
from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3)
def generate_report_task(self, report_id: str) -> None:
    """
    Generates a PDF or DOCX report for the given GeneratedReport record.

    Args:
        report_id: UUID string of the GeneratedReport to process.
    """
    from .models import GeneratedReport
    from .generators.pdf import generate_pdf_report

    try:
        report = GeneratedReport.objects.select_related("student").get(pk=report_id)
        report.status = GeneratedReport.Status.PROCESSING
        report.save(update_fields=["status", "updated_at"])

        logger.info("Generating %s report for %s (%s → %s)",
                    report.format, report.student.email, report.period_start, report.period_end)

        if report.format == "pdf":
            file_path = generate_pdf_report(report)
        else:
            from .generators.docx import generate_docx_report
            file_path = generate_docx_report(report)

        report.file   = file_path
        report.status = GeneratedReport.Status.READY
        report.save(update_fields=["file", "status", "updated_at"])

        logger.info("Report %s ready: %s", report_id, file_path)

    except Exception as exc:
        logger.error("Report generation failed for %s: %s", report_id, str(exc), exc_info=True)
        try:
            report = GeneratedReport.objects.get(pk=report_id)
            report.status        = GeneratedReport.Status.FAILED
            report.error_message = str(exc)
            report.save(update_fields=["status", "error_message", "updated_at"])
        except Exception:
            pass
        raise self.retry(exc=exc, countdown=60)
