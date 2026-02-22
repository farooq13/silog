"""Celery application instance for Silog."""
import os
from celery import Celery

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "silog.settings.development")

app = Celery("silog")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
