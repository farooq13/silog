# apps/reports/generators/pdf.py
"""
PDF Report Generator
====================
Generates a professional SIWES logbook report as a PDF file using WeasyPrint.
"""

import os
import logging
from pathlib import Path
from datetime import date
from django.template.loader import render_to_string
from django.conf import settings

logger = logging.getLogger(__name__)


def generate_pdf_report(report) -> str:
    """
    Generates a PDF report from the student's logbook entries.

    Args:
        report: A GeneratedReport instance with student, period_start, period_end.

    Returns:
        Relative file path (suitable for model FileField assignment).
    """
    try:
        from weasyprint import HTML, CSS
    except ImportError:
        raise RuntimeError("WeasyPrint is not installed. Run: pip install WeasyPrint")

    from apps.logbook.models import LogbookEntry, SkillTag
    from django.db.models import Sum, Count

    student = report.student

    # Fetch logbook entries for the period
    entries = (
        LogbookEntry.objects.filter(
            student=student,
            entry_date__gte=report.period_start,
            entry_date__lte=report.period_end,
            deleted_at__isnull=True,
        )
        .prefetch_related("skill_tags")
        .order_by("entry_date")
    )

    # Aggregates
    total_hours  = float(entries.aggregate(h=Sum("hours"))["h"] or 0)
    total_entries = entries.count()

    top_skills = (
        SkillTag.objects.filter(
            entry__student=student,
            entry__entry_date__gte=report.period_start,
            entry__entry_date__lte=report.period_end,
            entry__deleted_at__isnull=True,
        )
        .values("skill_name", "category")
        .annotate(count=Count("id"))
        .order_by("-count")[:15]
    )

    # Render HTML template
    context = {
        "student":        student,
        "report":         report,
        "entries":        entries,
        "total_hours":    total_hours,
        "total_entries":  total_entries,
        "top_skills":     list(top_skills),
        "generated_date": date.today(),
    }

    html_string = render_to_string("reports/report_template.html", context)

    # Output path
    output_dir = Path(settings.MEDIA_ROOT) / "reports" / "generated" / str(student.id)
    output_dir.mkdir(parents=True, exist_ok=True)
    filename    = f"silog_report_{report.period_start}_{report.period_end}_{report.id}.pdf"
    output_path = output_dir / filename

    # Generate PDF
    HTML(string=html_string, base_url=settings.MEDIA_ROOT).write_pdf(str(output_path))

    logger.info("PDF saved: %s", output_path)

    # Return relative path for FileField
    return str(output_path.relative_to(settings.MEDIA_ROOT))
