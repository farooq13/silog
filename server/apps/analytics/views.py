# apps/analytics/views.py
"""
Analytics Views
===============
Aggregated data for student dashboards and supervisor overview.
"""

import logging
from datetime import timedelta, date
from django.db.models import Count, Sum, Avg
from django.db.models.functions import TruncWeek, TruncDate
from rest_framework import permissions
from rest_framework.views import APIView
from rest_framework.response import Response

from apps.logbook.models import LogbookEntry, SkillTag
from apps.authentication.models import SupervisorAssignment
from apps.authentication.permissions import IsStudent, IsSupervisor

logger = logging.getLogger(__name__)


class StudentDashboardAnalyticsView(APIView):
    """GET /api/v1/analytics/dashboard/ — student analytics data for charts."""

    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def get(self, request):
        student = request.user
        entries = LogbookEntry.objects.filter(student=student, deleted_at__isnull=True)

        # --- Summary Stats ---
        total_entries = entries.count()
        total_hours = float(entries.aggregate(h=Sum("hours"))["h"] or 0)
        published_entries = entries.filter(status__in=["published", "approved"]).count()

        # SIWES progress percentage
        progress_pct = 0
        if student.siwes_start_date and student.siwes_end_date:
            total_days = (student.siwes_end_date - student.siwes_start_date).days or 1
            elapsed_days = min((date.today() - student.siwes_start_date).days, total_days)
            progress_pct = round((elapsed_days / total_days) * 100, 1)

        # --- Entries Over Time (last 90 days) ---
        ninety_days_ago = date.today() - timedelta(days=90)
        entries_timeline = (
            entries.filter(entry_date__gte=ninety_days_ago)
            .values("entry_date")
            .annotate(count=Count("id"))
            .order_by("entry_date")
        )

        # --- Hours Per Week (last 12 weeks) ---
        twelve_weeks_ago = date.today() - timedelta(weeks=12)
        hours_per_week = (
            entries.filter(entry_date__gte=twelve_weeks_ago)
            .annotate(week=TruncWeek("entry_date"))
            .values("week")
            .annotate(total_hours=Sum("hours"))
            .order_by("week")
        )

        # --- Top Skills ---
        top_skills = (
            SkillTag.objects.filter(entry__student=student, entry__deleted_at__isnull=True)
            .values("skill_name", "category")
            .annotate(count=Count("id"))
            .order_by("-count")[:15]
        )

        # --- Skills by Category ---
        skills_by_category = (
            SkillTag.objects.filter(entry__student=student, entry__deleted_at__isnull=True)
            .values("category")
            .annotate(count=Count("id"))
        )

        return Response({
            "summary": {
                "total_entries": total_entries,
                "total_hours": total_hours,
                "published_entries": published_entries,
                "progress_pct": progress_pct,
                "siwes_start": student.siwes_start_date,
                "siwes_end": student.siwes_end_date,
            },
            "entries_timeline": list(entries_timeline),
            "hours_per_week": [
                {
                    "week": item["week"].strftime("%Y-%m-%d") if item["week"] else None,
                    "total_hours": float(item["total_hours"] or 0),
                }
                for item in hours_per_week
            ],
            "top_skills": list(top_skills),
            "skills_by_category": list(skills_by_category),
        })


class SupervisorAnalyticsView(APIView):
    """GET /api/v1/analytics/supervisor/ — supervisor's student overview."""

    permission_classes = [permissions.IsAuthenticated, IsSupervisor]

    def get(self, request):
        supervisor = request.user
        assignments = SupervisorAssignment.objects.filter(
            supervisor=supervisor
        ).select_related("student")

        students_data = []
        for assignment in assignments:
            student = assignment.student
            entries = LogbookEntry.objects.filter(student=student, deleted_at__isnull=True)

            last_entry = entries.order_by("-entry_date").first()
            days_since_last = None
            needs_attention = False
            if last_entry:
                days_since_last = (date.today() - last_entry.entry_date).days
                needs_attention = days_since_last > 7
            else:
                needs_attention = True

            students_data.append({
                "student": {
                    "id": str(student.id),
                    "full_name": student.full_name,
                    "email": student.email,
                    "institution": student.institution,
                    "siwes_start": student.siwes_start_date,
                    "siwes_end": student.siwes_end_date,
                    "avatar_url": student.get_avatar_url(),
                },
                "supervisor_type": assignment.supervisor_type,
                "stats": {
                    "total_entries": entries.count(),
                    "total_hours": float(entries.aggregate(h=Sum("hours"))["h"] or 0),
                    "last_entry_date": last_entry.entry_date if last_entry else None,
                    "days_since_last_entry": days_since_last,
                    "needs_attention": needs_attention,
                },
            })

        return Response({"students": students_data, "total_assigned": len(students_data)})
