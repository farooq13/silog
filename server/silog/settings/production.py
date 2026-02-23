import os
from .base import *
import environ


ALLOWED_HOSTS = [os.environ.get['RENDER_EXTERNAL_HOSTNAME']]
CSRF_TRUSTED_ORIGINS = ['https://'+os.environ.get['RENDER_EXTERNAL_HOSTNAME']]
DEBUG = False
SECRET_KEY = os.environ.get['SECRET_KEY']

# Middleware
MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "whitenoise.middleware.WhiteNoiseMiddleware",
    "corsheaders.middleware.CorsMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

# CORS
# CORS_ALLOWED_ORIGINS = [
#   "http://localhost:5173""
#  ],

STORAGES = [
  "default" : {
    "BACKEND" : "django.core.files.storage.FileSystemStorage",
  },

  "staticfiles" : {
    "BACKEND" : "whitenoise.storage.CompressedStaticFilesStorage",
  },
]

# Database
DATABASES = {
    "default": env.db("DATABASE_URL", default="sqlite:///db.sqlite3")
}
