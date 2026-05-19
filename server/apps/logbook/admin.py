from django.contrib import admin
from .models import *

admin.site.register(LogbookEntry)
admin.site.register(SkillTag)
admin.site.register(Attachment)
admin.site.register(Comment)
admin.site.register(WeeklyReport)
admin.site.register(ReportReview)
