from django.urls import path
from .views import (
    LogbookEntryListCreateView, LogbookEntryDetailView,
    CommentListCreateView, AttachmentUploadView,
    WeeklyReportListCreateView, WeeklyReportReviewView,
)

urlpatterns = [
    path("entries/", LogbookEntryListCreateView.as_view(), name="logbook-list"),
    path("entries/<uuid:pk>/", LogbookEntryDetailView.as_view(), name="logbook-detail"),
    path("entries/<uuid:entry_id>/comments/", CommentListCreateView.as_view(), name="logbook-comments"),
    path("entries/<uuid:entry_id>/attachments/", AttachmentUploadView.as_view(), name="logbook-attachments"),
    path("weekly-reports/", WeeklyReportListCreateView.as_view(), name="weekly-reports-list"),
    path("weekly-reports/<uuid:pk>/review/", WeeklyReportReviewView.as_view(), name="weekly-report-review"),
]
