from django.urls import path
from .views import SkillsSummaryView, SkillAutocompleteView

urlpatterns = [
    path("", SkillsSummaryView.as_view(), name="skills-summary"),
    path("autocomplete/", SkillAutocompleteView.as_view(), name="skills-autocomplete"),
]
