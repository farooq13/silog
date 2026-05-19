import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'silog.settings.development')
django.setup()

from django.apps import apps

local_app_labels = [
    "authentication",
    "logbook",
    "skills",
    "supervisor",
    "reports",
    "analytics",
    "notifications",
    "jobs",
    "recommendations"
]

for app_label in local_app_labels:
    app_config = apps.get_app_config(app_label)
    models = app_config.get_models()
    
    admin_content = f"from django.contrib import admin\nfrom .models import *\n\n"
    has_models = False
    for model in models:
        has_models = True
        model_name = model.__name__
        if model_name == "User":
            admin_content += f"""@admin.register({model_name})
class {model_name}Admin(admin.ModelAdmin):
    list_display = ('email', 'first_name', 'last_name', 'role', 'is_active', 'is_verified')
    list_filter = ('role', 'is_active', 'is_verified')
    search_fields = ('email', 'first_name', 'last_name', 'company_name')

"""
        else:
            admin_content += f"admin.site.register({model_name})\n"
            
    if has_models:
        admin_file_path = os.path.join(app_config.path, 'admin.py')
        with open(admin_file_path, 'w') as f:
            f.write(admin_content)
        print(f"Created/Updated {admin_file_path}")

