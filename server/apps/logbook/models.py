import uuid
import logging
from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator

logger = logging.getLogger(__name__)


class LogbookEntry(models.Model):
    """
    A single daily logbook entry created by a student.

    Students log their activities, hours worked, and skills acquired each day.
    Entries move through a lifecycle: draft → published → approved.
    """

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        PUBLISHED = "published", "Published"
        APPROVED = "approved", "Approved"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="logbook_entries",
        limit_choices_to={"role": "student"},
    )
    entry_date = models.DateField(db_index=True)
    title = models.CharField(max_length=255)
    description = models.TextField(help_text="Detailed description of activities performed.")
    hours = models.DecimalField(
        max_digits=4, decimal_places=2,
        validators=[MinValueValidator(0.5), MaxValueValidator(24.0)],
        help_text="Hours worked (0.5–24.0).",
    )
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT, db_index=True)
    deleted_at = models.DateTimeField(null=True, blank=True)  # Soft delete
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "logbook_entries"
        ordering = ["-entry_date", "-created_at"]
        indexes = [
            models.Index(fields=["student", "entry_date"]),
            models.Index(fields=["student", "status"]),
            models.Index(fields=["deleted_at"]),
        ]

    def __str__(self) -> str:
        return f"[{self.entry_date}] {self.title} — {self.student.full_name}"

    @property
    def is_deleted(self) -> bool:
        return self.deleted_at is not None

    def soft_delete(self) -> None:
        from django.utils import timezone
        self.deleted_at = timezone.now()
        self.save(update_fields=["deleted_at", "updated_at"])
        logger.info("Soft-deleted logbook entry: %s", self.id)


class SkillTag(models.Model):
    """A skill tag attached to a logbook entry."""

    class Category(models.TextChoices):
        TECHNICAL = "technical", "Technical"
        SOFT_SKILL = "soft_skill", "Soft Skill"
        TOOL = "tool", "Tool"
        LANGUAGE_FRAMEWORK = "language_framework", "Language / Framework"

    class Proficiency(models.TextChoices):
        BEGINNER = "beginner", "Beginner"
        INTERMEDIATE = "intermediate", "Intermediate"
        ADVANCED = "advanced", "Advanced"
        EXPERT = "expert", "Expert"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    entry = models.ForeignKey(LogbookEntry, on_delete=models.CASCADE, related_name="skill_tags")
    skill_name = models.CharField(max_length=100, db_index=True)
    category = models.CharField(max_length=30, choices=Category.choices, default=Category.TECHNICAL)
    proficiency = models.CharField(max_length=20, choices=Proficiency.choices, default=Proficiency.BEGINNER)

    class Meta:
        db_table = "skill_tags"
        indexes = [models.Index(fields=["skill_name"])]

    def __str__(self) -> str:
        return f"{self.skill_name} ({self.category})"


class Attachment(models.Model):
    """A file attached to a logbook entry (photos, documents)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    entry = models.ForeignKey(LogbookEntry, on_delete=models.CASCADE, related_name="attachments")
    file = models.FileField(upload_to="logbook/attachments/%Y/%m/")
    file_name = models.CharField(max_length=255)
    file_type = models.CharField(max_length=50, blank=True)
    file_size_kb = models.PositiveIntegerField(null=True, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "logbook_attachments"

    def __str__(self) -> str:
        return f"{self.file_name} → Entry {self.entry_id}"


class Comment(models.Model):
    """A comment left by a supervisor on a student's logbook entry."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    entry = models.ForeignKey(LogbookEntry, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="logbook_comments",
    )
    content = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "logbook_comments"
        ordering = ["created_at"]
        indexes = [models.Index(fields=["entry", "created_at"])]

    def __str__(self) -> str:
        return f"Comment by {self.author.full_name} on {self.entry}"


class WeeklyReport(models.Model):
    """
    A weekly summary submitted by a student for supervisor approval.
    Groups logbook entries from Monday to Sunday.
    """

    class Status(models.TextChoices):
        PENDING = "pending", "Pending Review"
        APPROVED = "approved", "Approved"
        REVISION_REQUESTED = "revision_requested", "Revision Requested"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="weekly_reports",
    )
    week_start = models.DateField()
    week_end = models.DateField()
    status = models.CharField(max_length=30, choices=Status.choices, default=Status.PENDING, db_index=True)
    submitted_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "weekly_reports"
        unique_together = [("student", "week_start")]
        ordering = ["-week_start"]

    def __str__(self) -> str:
        return f"Week {self.week_start} report — {self.student.full_name} [{self.status}]"


class ReportReview(models.Model):
    """Audit record for each supervisor action on a weekly report."""

    class Action(models.TextChoices):
        APPROVED = "approved", "Approved"
        REVISION_REQUESTED = "revision_requested", "Revision Requested"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    report = models.ForeignKey(WeeklyReport, on_delete=models.CASCADE, related_name="reviews")
    reviewer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE)
    action = models.CharField(max_length=30, choices=Action.choices)
    note = models.TextField(blank=True, default="")
    reviewed_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "report_reviews"
        ordering = ["-reviewed_at"]

    def __str__(self) -> str:
        return f"{self.action} by {self.reviewer.full_name} — Report {self.report_id}"
