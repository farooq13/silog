"""Service layer for creating and managing notifications."""

import logging
from typing import Any
from .models import Notification

logger = logging.getLogger(__name__)


class NotificationService:
    """Static helpers for creating notifications."""

    @staticmethod
    def create(user, notification_type: str, title: str, body: str = "", data: dict | None = None) -> Notification:
        """Create and persist a notification for a user."""
        notification = Notification.objects.create(
            user=user,
            notification_type=notification_type,
            title=title,
            body=body,
            data=data or {},
        )
        logger.debug("Notification created: %s → %s", notification_type, user.email)
        return notification
