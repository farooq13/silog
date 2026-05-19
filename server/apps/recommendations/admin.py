from django.contrib import admin
from .models import *

admin.site.register(RecommendationRequest)
admin.site.register(Recommendation)
admin.site.register(RecommendationShare)
admin.site.register(RecommendationAccessLog)
admin.site.register(SupervisorLetterhead)
