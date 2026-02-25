"""Development Settings — extends base.py"""
from .base import *  # noqa
import dj_database_url
import os

DEBUG = True
ALLOWED_HOSTS = ["*"]

# Use SQLite for quick local dev (swap DATABASE_URL in .env for PostgreSQL)
# DATABASES = {
#     "default": {
#         "ENGINE": "django.db.backends.sqlite3",
#         "NAME": BASE_DIR / "db.sqlite3",
#     }
# }


DATABASES = {
    'default': dj_database_url.config(
        default=os.environ.get('DATABASE_URL'),
        conn_max_age=600,
    )
}

# Disable caching in dev
CACHES = {"default": {"BACKEND": "django.core.cache.backends.dummy.DummyCache"}}

# Email to console
EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"

# Allow all CORS origins in dev
CORS_ALLOW_ALL_ORIGINS = True

# Django Debug Toolbar (optional, install separately)
INSTALLED_APPS += ["django_extensions"]  # noqa: F405

INTERNAL_IPS = ["127.0.0.1"]
