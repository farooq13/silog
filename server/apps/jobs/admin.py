from django.contrib import admin
from .models import *

admin.site.register(JobListing)
admin.site.register(JobCategoryTag)
admin.site.register(JobApplication)
admin.site.register(SavedJob)
admin.site.register(JobAlert)
