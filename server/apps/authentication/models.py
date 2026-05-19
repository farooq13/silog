
import uuid
import logging
from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin, BaseUserManager
from django.db import models
from django.utils import timezone
from django.core.validators import RegexValidator

logger = logging.getLogger(__name__)


class UserManager(BaseUserManager):
    """Custom manager for the User model."""

    def create_user(self, email: str, password: str, **extra_fields) -> "User":
        """Create and return a regular user."""
        if not email:
            raise ValueError("Email address is required.")
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        logger.info("Created new user: %s (role=%s)", email, extra_fields.get("role"))
        return user

    def create_superuser(self, email: str, password: str, **extra_fields) -> "User":
        """Create and return a superuser."""
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", User.Role.SUPERVISOR)
        return self.create_user(email, password, **extra_fields)


class User(AbstractBaseUser, PermissionsMixin):
    """
    Supports two roles: Student and Supervisor.
    Uses email as the primary identifier.
    """

    class Role(models.TextChoices):
        STUDENT = "student", "Student"
        SUPERVISOR = "supervisor", "Supervisor"
        COMPANY = "company", "Company"
        SUPERUSER = "superuser", "Superuser"

    # Primary key
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)

    # Identity
    email = models.EmailField(unique=True, db_index=True)
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT)

    # Academic / professional context
    institution = models.CharField(max_length=255, blank=True, default="")
    department = models.CharField(max_length=255, blank=True, default="")
    matric_number = models.CharField(
        max_length=50, blank=True, default="",
        help_text="Applicable for students only.",
    )
    staff_id = models.CharField(
        max_length=50, blank=True, default="",
        help_text="Applicable for supervisors only.",
    )

    # Company specific fields
    company_name = models.CharField(max_length=255, blank=True, default="")
    company_website = models.URLField(max_length=500, blank=True, default="")
    company_size = models.CharField(max_length=50, blank=True, default="")
    industry = models.CharField(max_length=100, blank=True, default="")
    is_verified = models.BooleanField(default=False)

    # SIWES programme dates (students)
    siwes_start_date = models.DateField(null=True, blank=True)
    siwes_end_date = models.DateField(null=True, blank=True)

    # Profile
    avatar = models.ImageField(upload_to="avatars/", null=True, blank=True)
    bio = models.TextField(blank=True, default="")

    # Django internals
    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(default=timezone.now)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["first_name", "last_name", "role"]

    class Meta:
        db_table = "users"
        verbose_name = "User"
        verbose_name_plural = "Users"
        indexes = [
            models.Index(fields=["role"]),
            models.Index(fields=["email", "is_active"]),
        ]

    def __str__(self) -> str:
        return f"{self.full_name} <{self.email}>"

    @property
    def full_name(self) -> str:
        """Return user's full name."""
        return f"{self.first_name} {self.last_name}".strip()

    @property
    def is_student(self) -> bool:
        return self.role == self.Role.STUDENT

    @property
    def is_supervisor(self) -> bool:
        return self.role == self.Role.SUPERVISOR

    def get_avatar_url(self) -> str | None:
        """Return avatar URL or None."""
        if self.avatar:
            return self.avatar.url
        return None


class SupervisorAssignment(models.Model):
    """
    Links a student to their academic or industry supervisor.
    A student can have at most one of each type.
    """

    class SupervisorType(models.TextChoices):
        ACADEMIC = "academic", "Academic Supervisor"
        INDUSTRY = "industry", "Industry Supervisor"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    student = models.ForeignKey(
        User, on_delete=models.CASCADE,
        related_name="supervisor_assignments",
        limit_choices_to={"role": User.Role.STUDENT},
    )
    supervisor = models.ForeignKey(
        User, on_delete=models.CASCADE,
        related_name="student_assignments",
        limit_choices_to={"role": User.Role.SUPERVISOR},
    )
    supervisor_type = models.CharField(max_length=20, choices=SupervisorType.choices)
    assigned_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "supervisor_assignments"
        unique_together = [("student", "supervisor_type")]
        indexes = [
            models.Index(fields=["student"]),
            models.Index(fields=["supervisor"]),
        ]

    def __str__(self) -> str:
        return f"{self.supervisor.full_name} → {self.student.full_name} ({self.supervisor_type})"
