"""Supervisor-specific views for student monitoring."""

import logging
from rest_framework import generics, permissions
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.authentication.models import SupervisorAssignment
from apps.authentication.permissions import IsSupervisor
from apps.logbook.models import LogbookEntry, WeeklyReport
from apps.logbook.serializers import LogbookEntryListSerializer, WeeklyReportSerializer

logger = logging.getLogger(__name__)


class SupervisorStudentListView(generics.ListAPIView):
    """GET /api/v1/supervisor/students/ — list all students assigned to this supervisor."""

    permission_classes = [permissions.IsAuthenticated, IsSupervisor]

    def get(self, request):
        from django.db.models import Count, Sum, Max
        assignments = (
            SupervisorAssignment.objects
            .filter(supervisor=request.user)
            .select_related("student")
        )

        students = []
        for assignment in assignments:
            student = assignment.student
            entries_qs = LogbookEntry.objects.filter(student=student, deleted_at__isnull=True)
            agg = entries_qs.aggregate(count=Count("id"), hours=Sum("hours"), last=Max("entry_date"))

            students.append({
                "assignment_id": str(assignment.id),
                "supervisor_type": assignment.supervisor_type,
                "student": {
                    "id": str(student.id),
                    "full_name": student.full_name,
                    "email": student.email,
                    "institution": student.institution,
                    "department": student.department,
                    "matric_number": student.matric_number,
                    "siwes_start": str(student.siwes_start_date) if student.siwes_start_date else None,
                    "siwes_end": str(student.siwes_end_date) if student.siwes_end_date else None,
                    "avatar_url": student.get_avatar_url(),
                },
                "stats": {
                    "total_entries": agg["count"] or 0,
                    "total_hours": float(agg["hours"] or 0),
                    "last_entry_date": str(agg["last"]) if agg["last"] else None,
                },
            })

        return Response({"students": students, "count": len(students)})


class SupervisorStudentLogbookView(generics.ListAPIView):
    """GET /api/v1/supervisor/students/{student_id}/logbook/ — view a student's logbook."""

    serializer_class = LogbookEntryListSerializer
    permission_classes = [permissions.IsAuthenticated, IsSupervisor]

    def get_queryset(self):
        student_id = self.kwargs["student_id"]
        # Verify assignment
        if not SupervisorAssignment.objects.filter(
            supervisor=self.request.user, student_id=student_id
        ).exists():
            return LogbookEntry.objects.none()

        return (
            LogbookEntry.objects
            .filter(student_id=student_id, deleted_at__isnull=True)
            .prefetch_related("skill_tags", "attachments", "comments")
        )


class SupervisorPendingReportsView(generics.ListAPIView):
    """GET /api/v1/supervisor/reports/pending/ — reports awaiting supervisor review."""

    serializer_class = WeeklyReportSerializer
    permission_classes = [permissions.IsAuthenticated, IsSupervisor]

    def get_queryset(self):
        student_ids = SupervisorAssignment.objects.filter(
            supervisor=self.request.user
        ).values_list("student_id", flat=True)
        return WeeklyReport.objects.filter(
            student_id__in=student_ids, status="pending"
        ).select_related("student")
