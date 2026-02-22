from django.urls import path
from .views import SupervisorStudentListView, SupervisorStudentLogbookView, SupervisorPendingReportsView

urlpatterns = [
    path("students/", SupervisorStudentListView.as_view(), name="supervisor-students"),
    path("students/<uuid:student_id>/logbook/", SupervisorStudentLogbookView.as_view(), name="supervisor-student-logbook"),
    path("reports/pending/", SupervisorPendingReportsView.as_view(), name="supervisor-pending-reports"),
]
