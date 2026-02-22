import logging
from django.db.models import Count
from rest_framework import permissions
from rest_framework.views import APIView
from rest_framework.response import Response

from apps.logbook.models import SkillTag
from apps.authentication.permissions import IsStudent

logger = logging.getLogger(__name__)


class SkillsSummaryView(APIView):
    """
    GET /api/v1/skills/
    Returns aggregated skills for the authenticated student.
    """

    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def get(self, request):
        student = request.user

        skills = (
            SkillTag.objects.filter(
                entry__student=student,
                entry__deleted_at__isnull=True,
            )
            .values("skill_name", "category")
            .annotate(count=Count("id"))
            .order_by("-count")
        )

        by_category = (
            SkillTag.objects.filter(
                entry__student=student,
                entry__deleted_at__isnull=True,
            )
            .values("category")
            .annotate(count=Count("id"))
        )

        # Unique skill names for autocomplete
        unique_names = list(
            SkillTag.objects.filter(
                entry__student=student,
                entry__deleted_at__isnull=True,
            )
            .values_list("skill_name", flat=True)
            .distinct()
            .order_by("skill_name")
        )

        return Response({
            "skills": list(skills),
            "by_category": list(by_category),
            "unique_names": unique_names,
            "total_unique": len(unique_names),
        })


class SkillAutocompleteView(APIView):
    """
    GET /api/v1/skills/autocomplete/?q=react
    Returns skill names matching the query for tag input suggestions.
    """

    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def get(self, request):
        query = request.query_params.get("q", "").strip()
        if len(query) < 1:
            return Response({"suggestions": []})

        suggestions = list(
            SkillTag.objects.filter(
                entry__student=request.user,
                entry__deleted_at__isnull=True,
                skill_name__icontains=query,
            )
            .values_list("skill_name", flat=True)
            .distinct()
            .order_by("skill_name")[:10]
        )

        return Response({"suggestions": suggestions})
