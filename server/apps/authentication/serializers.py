import logging
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import SupervisorAssignment

User = get_user_model()
logger = logging.getLogger(__name__)


class UserRegistrationSerializer(serializers.ModelSerializer):
    """Validates and creates a new user account."""

    password = serializers.CharField(
        write_only=True, min_length=8,
        style={"input_type": "password"},
        help_text="Minimum 8 characters.",
    )
    password_confirm = serializers.CharField(
        write_only=True,
        style={"input_type": "password"},
        help_text="Must match password.",
    )

    class Meta:
        model = User
        fields = [
            "email", "password", "password_confirm",
            "first_name", "last_name", "role",
            "institution", "department",
            "matric_number", "staff_id",
            "siwes_start_date", "siwes_end_date",
            "company_name", "company_website", "company_size", "industry"
        ]

    def validate_email(self, value: str) -> str:
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value.lower()

    def validate_password(self, value: str) -> str:
        validate_password(value)
        return value

    def validate(self, attrs: dict) -> dict:
        if attrs["password"] != attrs.pop("password_confirm"):
            raise serializers.ValidationError({"password_confirm": "Passwords do not match."})

        role = attrs.get("role")
        if role == User.Role.STUDENT:
            if not attrs.get("institution"):
                raise serializers.ValidationError({"institution": "Institution is required for students."})
            if attrs.get("siwes_start_date") and attrs.get("siwes_end_date"):
                if attrs["siwes_start_date"] >= attrs["siwes_end_date"]:
                    raise serializers.ValidationError(
                        {"siwes_end_date": "End date must be after start date."}
                    )
        elif role == User.Role.COMPANY:
            if not attrs.get("company_name"):
                raise serializers.ValidationError({"company_name": "Company name is required for companies."})
            if not attrs.get("industry"):
                raise serializers.ValidationError({"industry": "Industry is required for companies."})

        return attrs

    def create(self, validated_data: dict) -> User:
        password = validated_data.pop("password")
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        logger.info("Registered new user: %s", user.email)
        return user


class UserProfileSerializer(serializers.ModelSerializer):
    """Full user profile for GET /auth/me/ responses."""

    full_name = serializers.ReadOnlyField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "email", "first_name", "last_name", "full_name",
            "role", "institution", "department",
            "matric_number", "staff_id",
            "siwes_start_date", "siwes_end_date",
            "company_name", "company_website", "company_size", "industry", "is_verified",
            "avatar", "avatar_url", "bio",
            "date_joined", "created_at",
        ]
        read_only_fields = ["id", "email", "role", "date_joined", "created_at"]

    def get_avatar_url(self, obj: User) -> str | None:
        request = self.context.get("request")
        if obj.avatar and request:
            return request.build_absolute_uri(obj.avatar.url)
        return None


class UserProfileUpdateSerializer(serializers.ModelSerializer):
    """For PATCH /auth/me/ — updates allowed profile fields."""

    class Meta:
        model = User
        fields = [
            "first_name", "last_name",
            "institution", "department",
            "matric_number", "staff_id",
            "siwes_start_date", "siwes_end_date",
            "company_name", "company_website", "company_size", "industry",
            "avatar", "bio",
        ]


class ChangePasswordSerializer(serializers.Serializer):
    """Validates current and new password for password change."""

    current_password = serializers.CharField(write_only=True, style={"input_type": "password"})
    new_password = serializers.CharField(write_only=True, min_length=8, style={"input_type": "password"})
    new_password_confirm = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate_current_password(self, value: str) -> str:
        user = self.context["request"].user
        if not user.check_password(value):
            raise serializers.ValidationError("Current password is incorrect.")
        return value

    def validate(self, attrs: dict) -> dict:
        if attrs["new_password"] != attrs["new_password_confirm"]:
            raise serializers.ValidationError({"new_password_confirm": "Passwords do not match."})
        validate_password(attrs["new_password"])
        return attrs


class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    """Extends the default JWT serializer to include user data in the login response."""

    def validate(self, attrs: dict) -> dict:
        data = super().validate(attrs)
        # Attach user profile to the token response
        data["user"] = UserProfileSerializer(self.user, context=self.context).data
        return data


class SupervisorAssignmentSerializer(serializers.ModelSerializer):
    """Represents a student-supervisor link."""

    supervisor_email = serializers.EmailField(write_only=True)
    supervisor = UserProfileSerializer(read_only=True)

    class Meta:
        model = SupervisorAssignment
        fields = ["id", "supervisor_email", "supervisor", "supervisor_type", "assigned_at"]
        read_only_fields = ["id", "supervisor", "assigned_at"]

    def validate_supervisor_email(self, value: str) -> str:
        try:
            supervisor = User.objects.get(email__iexact=value, role=User.Role.SUPERVISOR)
        except User.DoesNotExist:
            raise serializers.ValidationError("No supervisor found with this email address.")
        self._supervisor = supervisor
        return value

    def validate(self, attrs: dict) -> dict:
        student = self.context["request"].user
        supervisor_type = attrs["supervisor_type"]
        if SupervisorAssignment.objects.filter(student=student, supervisor_type=supervisor_type).exists():
            raise serializers.ValidationError(
                f"You already have an {supervisor_type} supervisor assigned."
            )
        return attrs

    def create(self, validated_data: dict) -> SupervisorAssignment:
        validated_data.pop("supervisor_email")
        return SupervisorAssignment.objects.create(
            student=self.context["request"].user,
            supervisor=self._supervisor,
            **validated_data,
        )
