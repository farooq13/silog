from rest_framework import serializers
from .models import GeneratedReport


class GenerateReportSerializer(serializers.Serializer):
    """Request body for POST /api/v1/reports/generate/"""

    period_start = serializers.DateField()
    period_end   = serializers.DateField()
    format       = serializers.ChoiceField(choices=["pdf", "docx"], default="pdf")

    def validate(self, attrs):
        if attrs["period_start"] >= attrs["period_end"]:
            raise serializers.ValidationError({"period_end": "End date must be after start date."})
        return attrs


class GeneratedReportSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model  = GeneratedReport
        fields = ["id", "period_start", "period_end", "format", "status", "file_url", "created_at"]

    def get_file_url(self, obj):
        request = self.context.get("request")
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return None
