import os
from django.core.asgi import get_asgi_application


settings_module = 'silog.settings.production' if 'RENDER_EXTERNAL_HOSTNAME' in os.environ else 'silog.settings.development'
os.environ.setdefault("DJANGO_SETTINGS_MODULE", settings_module)

application = get_asgi_application()
