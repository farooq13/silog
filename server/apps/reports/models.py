"""Generated report tracking model."""

import uuid
from django.db import models
from django.conf import settings


class GeneratedReport(models.Model):
    """Tracks a student-requested report generation job."""

    class Format(models.TextChoices):
        PDF  = "pdf",  "PDF"
        DOCX = "docx", "Word Document"

    class Status(models.TextChoices):
        PENDING    = "pending",    "Pending"
        PROCESSING = "processing", "Processing"
        READY      = "ready",      "Ready"
        FAILED     = "failed",     "Failed"

    id           = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student      = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="generated_reports")
    period_start = models.DateField()
    period_end   = models.DateField()
    format       = models.CharField(max_length=10, choices=Format.choices, default=Format.PDF)
    file         = models.FileField(upload_to="reports/generated/%Y/%m/", null=True, blank=True)
    status       = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    error_message = models.TextField(blank=True, default="")
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        db_table  = "generated_reports"
        ordering  = ["-created_at"]

    def __str__(self) -> str:
        return f"Report [{self.format}] {self.period_start}→{self.period_end} — {self.student.full_name} [{self.status}]"
