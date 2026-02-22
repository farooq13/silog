from django.urls import path
from .views import GenerateReportView, GeneratedReportListView, GeneratedReportDownloadView

urlpatterns = [
    path("generate/",GenerateReportView.as_view(),name="reports-generate"),
    path("generated/",GeneratedReportListView.as_view(),name="reports-list"),
    path("generated/<uuid:pk>/download/", GeneratedReportDownloadView.as_view(), name="reports-download"),
]
