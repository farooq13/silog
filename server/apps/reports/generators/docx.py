# apps/reports/generators/docx.py
"""
DOCX Report Generator
=====================
Generates an editable Word document from the student's logbook entries.
"""

import logging
from pathlib import Path
from datetime import date
from django.conf import settings

logger = logging.getLogger(__name__)


def generate_docx_report(report) -> str:
    """
    Args:
        report: A GeneratedReport instance.
    Returns:
        Relative file path for FileField assignment.
    """
    try:
        from docx import Document
        from docx.shared import Pt, RGBColor, Inches
        from docx.enum.text import WD_ALIGN_PARAGRAPH
    except ImportError:
        raise RuntimeError("python-docx is not installed. Run: pip install python-docx")

    from apps.logbook.models import LogbookEntry, SkillTag
    from django.db.models import Sum, Count

    student = report.student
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

    total_hours   = float(entries.aggregate(h=Sum("hours"))["h"] or 0)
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

    doc = Document()

    # ── Styles ──
    style = doc.styles["Normal"]
    style.font.name = "Calibri"
    style.font.size = Pt(11)

    # ── Title ──
    title_para = doc.add_paragraph()
    title_para.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = title_para.add_run("SIWES Logbook Report")
    run.bold = True
    run.font.size = Pt(22)
    run.font.color.rgb = RGBColor(22, 101, 52)

    doc.add_paragraph()

    # ── Student info ──
    info_lines = [
        f"Name:         {student.full_name}",
        f"Matric No:    {student.matric_number or '—'}",
        f"Department:   {student.department or '—'}",
        f"Institution:  {student.institution or '—'}",
        f"Period:       {report.period_start} to {report.period_end}",
        f"Generated:    {date.today()}",
    ]
    for line in info_lines:
        p = doc.add_paragraph(line)
        p.style.font.size = Pt(11)

    doc.add_page_break()

    # ── Summary ──
    doc.add_heading("Programme Summary", level=1)
    table = doc.add_table(rows=2, cols=3)
    table.style = "Light Shading Accent 6"
    headers = ["Total Entries", "Total Hours", "Unique Skills"]
    values  = [str(total_entries), str(total_hours), str(len(list(top_skills)))]
    for i, (h, v) in enumerate(zip(headers, values)):
        table.rows[0].cells[i].text = h
        table.rows[1].cells[i].text = v

    doc.add_paragraph()

    # ── Skills ──
    if top_skills:
        doc.add_heading("Skills Acquired", level=1)
        skill_table = doc.add_table(rows=1, cols=3)
        skill_table.style = "Light Shading Accent 6"
        hdr = skill_table.rows[0].cells
        hdr[0].text = "Skill"
        hdr[1].text = "Category"
        hdr[2].text = "Frequency"
        for skill in top_skills:
            row = skill_table.add_row().cells
            row[0].text = skill["skill_name"]
            row[1].text = skill["category"].replace("_", " ").title()
            row[2].text = f"{skill['count']} entries"
        doc.add_paragraph()

    doc.add_page_break()

    # ── Daily entries ──
    doc.add_heading("Daily Activity Log", level=1)
    for entry in entries:
        p = doc.add_paragraph()
        p.add_run(f"{entry.entry_date}  —  ").bold = False
        p.add_run(entry.title).bold = True
        p.add_run(f"  [{entry.hours} hrs]")

        body = doc.add_paragraph(entry.description)
        body.paragraph_format.left_indent = Inches(0.3)

        if entry.skill_tags.exists():
            skills_text = "Skills: " + ", ".join(
                [t.skill_name for t in entry.skill_tags.all()]
            )
            sp = doc.add_paragraph(skills_text)
            sp.paragraph_format.left_indent = Inches(0.3)
            for run in sp.runs:
                run.font.color.rgb = RGBColor(22, 101, 52)
                run.font.size      = Pt(9)

        doc.add_paragraph()

    # ── Output ──
    output_dir = Path(settings.MEDIA_ROOT) / "reports" / "generated" / str(student.id)
    output_dir.mkdir(parents=True, exist_ok=True)
    filename    = f"silog_report_{report.period_start}_{report.period_end}_{report.id}.docx"
    output_path = output_dir / filename

    doc.save(str(output_path))
    logger.info("DOCX saved: %s", output_path)

    return str(output_path.relative_to(settings.MEDIA_ROOT))
