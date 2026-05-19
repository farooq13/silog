import logging
from django.contrib.auth import get_user_model
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.throttling import AnonRateThrottle
from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import SupervisorAssignment
from .serializers import (
    UserRegistrationSerializer,
    UserProfileSerializer,
    UserProfileUpdateSerializer,
    ChangePasswordSerializer,
    CustomTokenObtainPairSerializer,
    SupervisorAssignmentSerializer,
)
from .permissions import IsStudent

User = get_user_model()
logger = logging.getLogger(__name__)


class LoginRateThrottle(AnonRateThrottle):
    rate = "10/minute"
    scope = "login"


class RegisterView(generics.CreateAPIView):
    """
    POST /api/v1/auth/register/

    Creates a new user account (student or supervisor).
    Public endpoint — no authentication required.
    """

    serializer_class = UserRegistrationSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Issue tokens immediately after registration
        refresh = RefreshToken.for_user(user)
        profile = UserProfileSerializer(user, context={"request": request}).data

        return Response(
            {
                "message": "Account created successfully.",
                "user": profile,
                "tokens": {
                    "access": str(refresh.access_token),
                    "refresh": str(refresh),
                },
            },
            status=status.HTTP_201_CREATED,
        )


class LoginView(TokenObtainPairView):
    """
    POST /api/v1/auth/login/

    Returns JWT access + refresh tokens alongside the user profile.
    Rate-limited to 10 attempts per minute.
    """

    serializer_class = CustomTokenObtainPairSerializer
    throttle_classes = [LoginRateThrottle]

    def post(self, request, *args, **kwargs):
        response = super().post(request, *args, **kwargs)
        if response.status_code == 200:
            logger.info("User logged in: %s", request.data.get("email"))
        return response


class LogoutView(APIView):
    """
    POST /api/v1/auth/logout/

    Blacklists the refresh token, invalidating the session.
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        try:
            refresh_token = request.data.get("refresh")
            if not refresh_token:
                return Response(
                    {"error": "Refresh token is required."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            token = RefreshToken(refresh_token)
            token.blacklist()
            logger.info("User logged out: %s", request.user.email)
            return Response({"message": "Successfully logged out."}, status=status.HTTP_200_OK)
        except Exception as exc:
            logger.warning("Logout failed: %s", str(exc))
            return Response({"error": "Invalid or expired token."}, status=status.HTTP_400_BAD_REQUEST)


class MeView(generics.RetrieveUpdateAPIView):
    """
    GET  /api/v1/auth/me/  — retrieve authenticated user's profile
    PATCH /api/v1/auth/me/ — update profile fields
    """

    permission_classes = [permissions.IsAuthenticated]

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return UserProfileUpdateSerializer
        return UserProfileSerializer

    def get_object(self):
        return self.request.user

    def update(self, request, *args, **kwargs):
        kwargs["partial"] = True  # Always partial updates
        return super().update(request, *args, **kwargs)

    def perform_update(self, serializer):
        serializer.save()
        logger.info("Profile updated: %s", self.request.user.email)

class UserListView(generics.ListAPIView):
    """
    GET /api/v1/auth/users/
    List users, optionally filter by role (e.g. ?role=supervisor)
    """
    serializer_class = UserProfileSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        queryset = User.objects.filter(is_active=True)
        role = self.request.query_params.get("role")
        if role:
            queryset = queryset.filter(role=role)
        search = self.request.query_params.get("search")
        if search:
            queryset = queryset.filter(first_name__icontains=search) | queryset.filter(last_name__icontains=search)
        return queryset

class ChangePasswordView(APIView):
    """
    POST /api/v1/auth/change-password/

    Changes the authenticated user's password.
    Invalidates all existing refresh tokens.
    """

    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = request.user
        user.set_password(serializer.validated_data["new_password"])
        user.save(update_fields=["password", "updated_at"])
        logger.info("Password changed for: %s", user.email)
        return Response({"message": "Password updated successfully."}, status=status.HTTP_200_OK)


class SupervisorAssignmentView(generics.ListCreateAPIView):
    """
    GET  /api/v1/auth/assignments/ — list student's supervisor assignments
    POST /api/v1/auth/assignments/ — assign a supervisor to the current student
    """

    serializer_class = SupervisorAssignmentSerializer
    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def get_queryset(self):
        return SupervisorAssignment.objects.filter(
            student=self.request.user
        ).select_related("supervisor")

    def perform_create(self, serializer):
        assignment = serializer.save()

        # Email the supervisor (async via Celery, fallback to sync)
        try:
            from apps.notifications.tasks import send_student_assigned_email
            send_student_assigned_email.delay(
                str(self.request.user.id),
                str(assignment.supervisor.id),
                assignment.supervisor_type,
            )
        except Exception:
            from apps.notifications.email_service import notify_student_assigned
            notify_student_assigned(
                self.request.user,
                assignment.supervisor,
                assignment.supervisor_type,
            )


class SupervisorAssignmentDetailView(generics.DestroyAPIView):
    """
    DELETE /api/v1/auth/assignments/{id}/ — remove a supervisor assignment
    """

    serializer_class = SupervisorAssignmentSerializer
    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def get_queryset(self):
        return SupervisorAssignment.objects.filter(student=self.request.user)