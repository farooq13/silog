import logging
from django.utils import timezone
from django.db.models import QuerySet
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import generics, filters, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser

from .models import LogbookEntry, Comment, Attachment, WeeklyReport
from .serializers import (
    LogbookEntryListSerializer,
    LogbookEntryDetailSerializer,
    LogbookEntryCreateUpdateSerializer,
    CommentSerializer,
    AttachmentSerializer,
    WeeklyReportSerializer,
    ReportReviewSerializer,
)
from .filters import LogbookEntryFilter
from apps.authentication.permissions import IsStudent, IsSupervisor
from apps.notifications.services import NotificationService

logger = logging.getLogger(__name__)


class LogbookEntryListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/logbook/entries/   — list current student's entries (paginated, filterable)
    POST /api/v1/logbook/entries/   — create a new entry
    """

    permission_classes = [permissions.IsAuthenticated, IsStudent]
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_class = LogbookEntryFilter
    search_fields = ["title", "description", "skill_tags__skill_name"]
    ordering_fields = ["entry_date", "created_at", "hours"]
    ordering = ["-entry_date"]

    def get_queryset(self) -> QuerySet:
        return (
            LogbookEntry.objects
            .filter(student=self.request.user, deleted_at__isnull=True)
            .prefetch_related("skill_tags", "attachments", "comments")
        )

    def get_serializer_class(self):
        if self.request.method == "POST":
            return LogbookEntryCreateUpdateSerializer
        return LogbookEntryListSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        entry = serializer.save()
        # Return full detail on creation
        output = LogbookEntryDetailSerializer(entry, context={"request": request})
        return Response(output.data, status=status.HTTP_201_CREATED)


class LogbookEntryDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/v1/logbook/entries/{id}/ — retrieve entry
    PATCH  /api/v1/logbook/entries/{id}/ — update entry
    DELETE /api/v1/logbook/entries/{id}/ — soft-delete entry
    """

    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self) -> QuerySet:
        user = self.request.user
        if user.is_student:
            # Students can only see their own entries
            return LogbookEntry.objects.filter(student=user, deleted_at__isnull=True)
        if user.is_supervisor:
            # Supervisors can see entries of their assigned students
            from apps.authentication.models import SupervisorAssignment
            student_ids = SupervisorAssignment.objects.filter(
                supervisor=user
            ).values_list("student_id", flat=True)
            return LogbookEntry.objects.filter(student_id__in=student_ids, deleted_at__isnull=True)
        return LogbookEntry.objects.none()

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return LogbookEntryCreateUpdateSerializer
        return LogbookEntryDetailSerializer

    def update(self, request, *args, **kwargs):
        # Only the entry's author can update
        entry = self.get_object()
        if entry.student != request.user:
            return Response({"error": {"message": "You cannot edit another student's entry."}}, status=403)
        kwargs["partial"] = True
        return super().update(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        entry = self.get_object()
        if entry.student != request.user:
            return Response({"error": {"message": "You cannot delete another student's entry."}}, status=403)
        entry.soft_delete()
        return Response({"message": "Entry deleted."}, status=status.HTTP_200_OK)


class CommentListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/logbook/entries/{entry_id}/comments/ — list comments
    POST /api/v1/logbook/entries/{entry_id}/comments/ — add a comment (supervisors only)
    """

    serializer_class = CommentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def _get_entry(self) -> LogbookEntry:
        from apps.authentication.models import SupervisorAssignment
        user = self.request.user
        entry_id = self.kwargs["entry_id"]

        try:
            entry = LogbookEntry.objects.get(pk=entry_id, deleted_at__isnull=True)
        except LogbookEntry.DoesNotExist:
            from rest_framework.exceptions import NotFound
            raise NotFound("Logbook entry not found.")

        # Students can only see comments on their own entries
        if user.is_student and entry.student != user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You cannot access this entry.")

        # Supervisors can only comment on their assigned students' entries
        if user.is_supervisor:
            is_assigned = SupervisorAssignment.objects.filter(
                supervisor=user, student=entry.student
            ).exists()
            if not is_assigned:
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied("You are not assigned to this student.")

        return entry

    def get_queryset(self) -> QuerySet:
        entry = self._get_entry()
        return Comment.objects.filter(entry=entry).select_related("author")

    def perform_create(self, serializer):
        if not self.request.user.is_supervisor:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("Only supervisors can leave comments.")
        entry = self._get_entry()
        comment = serializer.save(entry=entry)
        supervisor = self.request.user

        # In-app notification
        NotificationService.create(
            user=entry.student,
            notification_type="comment_added",
            title="New comment on your entry",
            body=f"{supervisor.full_name} commented on \"{entry.title}\"",
            data={"entry_id": str(entry.id), "comment_id": str(comment.id)},
        )

        # Email notification (async via Celery, fallback to sync)
        try:
            from apps.notifications.tasks import send_comment_notification_email
            send_comment_notification_email.delay(str(entry.id), str(comment.id), str(supervisor.id))
        except Exception:
            from apps.notifications.email_service import notify_supervisor_commented
            notify_supervisor_commented(entry, comment, supervisor)


class AttachmentUploadView(APIView):
    """POST /api/v1/logbook/entries/{entry_id}/attachments/ — upload a file attachment."""

    permission_classes = [permissions.IsAuthenticated, IsStudent]
    parser_classes = [MultiPartParser, FormParser]

    def post(self, request, entry_id):
        try:
            entry = LogbookEntry.objects.get(pk=entry_id, student=request.user, deleted_at__isnull=True)
        except LogbookEntry.DoesNotExist:
            return Response({"error": {"message": "Entry not found."}}, status=404)

        file = request.FILES.get("file")
        if not file:
            return Response({"error": {"message": "No file provided."}}, status=400)

        if file.size > 10 * 1024 * 1024:  # 10 MB limit
            return Response({"error": {"message": "File size exceeds 10 MB limit."}}, status=400)

        attachment = Attachment.objects.create(
            entry=entry,
            file=file,
            file_name=file.name,
            file_type=file.content_type,
            file_size_kb=file.size // 1024,
        )
        serializer = AttachmentSerializer(attachment, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class WeeklyReportListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/v1/logbook/weekly-reports/ — list student's weekly reports
    POST /api/v1/logbook/weekly-reports/ — submit a new weekly report
    """

    serializer_class = WeeklyReportSerializer
    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def get_queryset(self) -> QuerySet:
        return WeeklyReport.objects.filter(student=self.request.user).prefetch_related("reviews")

    def perform_create(self, serializer):
        report = serializer.save()
        student = self.request.user

        # Notify supervisors (in-app + email)
        from apps.authentication.models import SupervisorAssignment
        assignments = SupervisorAssignment.objects.filter(
            student=student
        ).select_related("supervisor")
        for assignment in assignments:
            NotificationService.create(
                user=assignment.supervisor,
                notification_type="report_submitted",
                title="New weekly report to review",
                body=f"{student.full_name} submitted their week {report.week_start} report.",
                data={"report_id": str(report.id)},
            )


class WeeklyReportReviewView(APIView):
    """POST /api/v1/logbook/weekly-reports/{id}/review/ — approve or request revision (supervisors)."""

    permission_classes = [permissions.IsAuthenticated, IsSupervisor]

    def post(self, request, pk):
        from apps.authentication.models import SupervisorAssignment

        try:
            report = WeeklyReport.objects.select_related("student").get(pk=pk)
        except WeeklyReport.DoesNotExist:
            return Response({"error": {"message": "Report not found."}}, status=404)

        # Verify supervisor is assigned to this student
        if not SupervisorAssignment.objects.filter(supervisor=request.user, student=report.student).exists():
            return Response({"error": {"message": "You are not assigned to this student."}}, status=403)

        serializer = ReportReviewSerializer(
            data=request.data,
            context={"request": request, "report": report},
        )
        serializer.is_valid(raise_exception=True)
        review = serializer.save()

        # In-app notification
        action_label = "approved" if review.action == "approved" else "revision requested on"
        NotificationService.create(
            user=report.student,
            notification_type="report_reviewed",
            title=f"Weekly report {action_label}",
            body=f"{request.user.full_name} {action_label} your week {report.week_start} report.",
            data={"report_id": str(report.id)},
        )

        # Email notification (async via Celery, fallback to sync)
        try:
            from apps.notifications.tasks import send_report_reviewed_email
            send_report_reviewed_email.delay(str(report.id), str(review.id), str(request.user.id))
        except Exception:
            from apps.notifications.email_service import notify_report_reviewed
            notify_report_reviewed(report, review, request.user)

        return Response(WeeklyReportSerializer(report, context={"request": request}).data)