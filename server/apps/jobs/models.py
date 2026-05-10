import uuid
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()


class JobListing(models.Model):
    class JobType(models.TextChoices):
        FULL_TIME = "full_time", "Full-time"
        PART_TIME = "part_time", "Part-time"
        INTERNSHIP = "internship", "Internship"
        CONTRACT = "contract", "Contract"
        REMOTE = "remote", "Remote"

    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        ACTIVE = "active", "Active"
        FILLED = "filled", "Filled"
        CLOSED = "closed", "Closed"
        EXPIRED = "expired", "Expired"
        ARCHIVED = "archived", "Archived"

    class ExperienceLevel(models.TextChoices):
        ENTRY = "entry", "Entry-level (0-1 yr)"
        JUNIOR = "junior", "Junior (1-3 yrs)"
        MID = "mid", "Mid-level (3-5 yrs)"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    company = models.ForeignKey(
        User, on_delete=models.CASCADE,
        related_name="job_listings",
        limit_choices_to={"role": User.Role.COMPANY}
    )
    title = models.CharField(max_length=255)
    job_type = models.CharField(max_length=30, choices=JobType.choices)
    location = models.CharField(max_length=255, blank=True, null=True)
    is_remote = models.BooleanField(default=False)
    
    salary_min = models.IntegerField(blank=True, null=True)
    salary_max = models.IntegerField(blank=True, null=True)
    salary_currency = models.CharField(max_length=3, default="NGN")
    
    description = models.TextField()
    requirements = models.TextField(blank=True)
    responsibilities = models.TextField(blank=True)
    
    experience_level = models.CharField(max_length=30, choices=ExperienceLevel.choices, blank=True, null=True)
    application_deadline = models.DateField(blank=True, null=True)
    
    application_method = models.CharField(max_length=20, default="platform", choices=[("platform", "Platform"), ("external", "External")])
    external_apply_url = models.URLField(max_length=500, blank=True, null=True)
    
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    views_count = models.IntegerField(default=0)
    
    published_at = models.DateTimeField(blank=True, null=True)
    expires_at = models.DateTimeField(blank=True, null=True)
    
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "job_listings"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} at {self.company.company_name}"


class JobCategoryTag(models.Model):
    job = models.ForeignKey(JobListing, on_delete=models.CASCADE, related_name="tags")
    tag = models.CharField(max_length=50)

    class Meta:
        db_table = "job_category_tags"
        unique_together = ("job", "tag")

    def __str__(self):
        return self.tag


class JobApplication(models.Model):
    class Status(models.TextChoices):
        SUBMITTED = "submitted", "Submitted"
        UNDER_REVIEW = "under_review", "Under Review"
        SHORTLISTED = "shortlisted", "Shortlisted"
        REJECTED = "rejected", "Rejected"
        OFFER_EXTENDED = "offer_extended", "Offer Extended"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    job = models.ForeignKey(JobListing, on_delete=models.CASCADE, related_name="applications")
    applicant = models.ForeignKey(
        User, on_delete=models.CASCADE,
        related_name="job_applications",
        limit_choices_to={"role": User.Role.STUDENT}
    )
    cv_url = models.URLField(max_length=500, blank=True, null=True)
    cover_letter_url = models.URLField(max_length=500, blank=True, null=True)
    custom_answers = models.JSONField(blank=True, null=True)
    
    status = models.CharField(max_length=30, choices=Status.choices, default=Status.SUBMITTED)
    internal_notes = models.TextField(blank=True)
    
    applied_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "job_applications"
        unique_together = ("job", "applicant")
        ordering = ["-applied_at"]

    def __str__(self):
        return f"{self.applicant.full_name} -> {self.job.title}"


class SavedJob(models.Model):
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="saved_jobs")
    job = models.ForeignKey(JobListing, on_delete=models.CASCADE, related_name="saved_by")
    note = models.TextField(blank=True)
    saved_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "saved_jobs"
        unique_together = ("user", "job")
        ordering = ["-saved_at"]

    def __str__(self):
        return f"{self.user.email} saved {self.job.title}"


class JobAlert(models.Model):
    class Frequency(models.TextChoices):
        INSTANT = "instant", "Instant"
        DAILY = "daily", "Daily"
        WEEKLY = "weekly", "Weekly"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="job_alerts")
    name = models.CharField(max_length=100, blank=True)
    keywords = models.TextField(blank=True)
    job_type = models.CharField(max_length=30, blank=True, null=True)
    location = models.CharField(max_length=100, blank=True, null=True)
    category = models.CharField(max_length=50, blank=True, null=True)
    
    frequency = models.CharField(max_length=20, choices=Frequency.choices, default=Frequency.DAILY)
    is_active = models.BooleanField(default=True)
    
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "job_alerts"
        ordering = ["-created_at"]

    def __str__(self):
        return f"Alert '{self.name}' for {self.user.email}"
