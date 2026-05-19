from django.utils import timezone
from rest_framework import viewsets, permissions, status, filters
from rest_framework.decorators import action
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from django.db.models import Q

from .models import JobListing, JobApplication, SavedJob, JobAlert
from .serializers import (
    JobListingSerializer, JobApplicationSerializer,
    SavedJobSerializer, JobAlertSerializer
)
from apps.authentication.models import User


class IsCompanyUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == User.Role.COMPANY)


class IsStudentUser(permissions.BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.role == User.Role.STUDENT)


class JobListingViewSet(viewsets.ModelViewSet):
    serializer_class = JobListingSerializer
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["job_type", "is_remote", "experience_level", "status"]
    search_fields = ["title", "company__company_name", "description"]
    ordering_fields = ["created_at", "application_deadline", "salary_max"]

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.COMPANY:
            return JobListing.objects.filter(company=user)
        # Students and other roles see only active or filled jobs
        return JobListing.objects.filter(status__in=[JobListing.Status.ACTIVE, JobListing.Status.FILLED])

    def get_permissions(self):
        if self.action in ["create", "update", "partial_update", "destroy", "publish"]:
            permission_classes = [IsCompanyUser]
        else:
            permission_classes = [permissions.IsAuthenticated]
        return [permission() for permission in permission_classes]

    @action(detail=True, methods=["post"])
    def publish(self, request, pk=None):
        job = self.get_object()
        if job.status == JobListing.Status.DRAFT:
            if not request.user.is_verified:
                return Response(
                    {"error": "Your company profile must be verified to publish jobs."},
                    status=status.HTTP_403_FORBIDDEN
                )
            job.status = JobListing.Status.ACTIVE
            job.published_at = timezone.now()
            job.save()
            return Response(JobListingSerializer(job).data)
        return Response({"error": "Job is already published."}, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=["post"])
    def close(self, request, pk=None):
        job = self.get_object()
        job.status = JobListing.Status.CLOSED
        job.save()
        return Response(JobListingSerializer(job).data)


class JobApplicationViewSet(viewsets.ModelViewSet):
    serializer_class = JobApplicationSerializer

    def get_queryset(self):
        user = self.request.user
        if user.role == User.Role.STUDENT:
            return JobApplication.objects.filter(applicant=user)
        elif user.role == User.Role.COMPANY:
            return JobApplication.objects.filter(job__company=user)
        return JobApplication.objects.none()

    def get_permissions(self):
        if self.action in ["create"]:
            permission_classes = [IsStudentUser]
        elif self.action in ["update", "partial_update"]:
            permission_classes = [IsCompanyUser]
        else:
            permission_classes = [permissions.IsAuthenticated]
        return [permission() for permission in permission_classes]

    def create(self, request, *args, **kwargs):
        job_id = request.data.get("job_id")
        try:
            job = JobListing.objects.get(id=job_id, status=JobListing.Status.ACTIVE)
        except JobListing.DoesNotExist:
            return Response({"error": "Active job listing not found."}, status=status.HTTP_404_NOT_FOUND)
        
        if JobApplication.objects.filter(job=job, applicant=request.user).exists():
            return Response({"error": "You have already applied for this job."}, status=status.HTTP_400_BAD_REQUEST)

        return super().create(request, *args, **kwargs)


class SavedJobViewSet(viewsets.ModelViewSet):
    serializer_class = SavedJobSerializer
    permission_classes = [IsStudentUser]

    def get_queryset(self):
        return SavedJob.objects.filter(user=self.request.user)


class JobAlertViewSet(viewsets.ModelViewSet):
    serializer_class = JobAlertSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        return JobAlert.objects.filter(user=self.request.user)
