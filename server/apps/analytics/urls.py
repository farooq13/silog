# apps/analytics/urls.py
from django.urls import path
from .views import StudentDashboardAnalyticsView, SupervisorAnalyticsView

urlpatterns = [
    path("dashboard/", StudentDashboardAnalyticsView.as_view(), name="analytics-dashboard"),
    path("supervisor/", SupervisorAnalyticsView.as_view(), name="analytics-supervisor"),
]
