"""Custom DRF permission classes for role-based access control."""

from rest_framework.permissions import BasePermission


class IsStudent(BasePermission):
    """Allows access only to users with the 'student' role."""
    message = "Access restricted to students."

    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated and request.user.is_student)


class IsSupervisor(BasePermission):
    """Allows access only to users with the 'supervisor' role."""
    message = "Access restricted to supervisors."

    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated and request.user.is_supervisor)


class IsStudentOrSupervisor(BasePermission):
    """Allows access to either students or supervisors."""

    def has_permission(self, request, view) -> bool:
        return bool(request.user and request.user.is_authenticated)
