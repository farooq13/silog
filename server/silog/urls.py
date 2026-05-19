from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView, SpectacularRedocView
from django.http import JsonResponse

def health_check(request):
    return JsonResponse({"status": "ok", "message": "Silog API is running"})

urlpatterns = [
    path('', health_check, name='health_check'),
    # Admin
    path('admin/', admin.site.urls),

    # API v1
    path("api/v1/auth/", include("apps.authentication.urls")),
    path("api/v1/logbook/", include("apps.logbook.urls")),
    path("api/v1/skills/", include("apps.skills.urls")),
    path("api/v1/recommendations/", include("apps.recommendations.urls")),
    path("api/v1/jobs/", include("apps.jobs.urls")),
    path("api/v1/supervisor/", include("apps.supervisor.urls")),
    path("api/v1/reports/", include("apps.reports.urls")),
    path("api/v1/analytics/", include("apps.analytics.urls")),
    path("api/v1/notifications/", include("apps.notifications.urls")),
    path("api/v1/recommendations/", include("apps.recommendations.urls")),

    # OpenAPI docs
    path("api/v1/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/v1/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/v1/redoc/", SpectacularRedocView.as_view(url_name="schema"), name="redoc"),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
