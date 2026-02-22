"""DRF filter backend for logbook entries."""

import django_filters
from .models import LogbookEntry


class LogbookEntryFilter(django_filters.FilterSet):
    date_from = django_filters.DateFilter(field_name="entry_date", lookup_expr="gte")
    date_to = django_filters.DateFilter(field_name="entry_date", lookup_expr="lte")
    status = django_filters.CharFilter(field_name="status")

    class Meta:
        model = LogbookEntry
        fields = ["status", "date_from", "date_to"]
