from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import JobListingViewSet, JobApplicationViewSet, SavedJobViewSet, JobAlertViewSet

router = DefaultRouter()
router.register(r"listings", JobListingViewSet, basename="job-listing")
router.register(r"applications", JobApplicationViewSet, basename="job-application")
router.register(r"saved", SavedJobViewSet, basename="saved-job")
router.register(r"alerts", JobAlertViewSet, basename="job-alert")

urlpatterns = [
    path("", include(router.urls)),
]
