from rest_framework import serializers
from apps.authentication.serializers import UserProfileSerializer
from .models import RecommendationRequest, Recommendation, RecommendationShare, SupervisorLetterhead

class SupervisorLetterheadSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupervisorLetterhead
        fields = ['id', 'company_name', 'company_logo_url', 'supervisor_title', 'address_line', 'signature_url', 'updated_at']

class RecommendationSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = Recommendation
        fields = ['id', 'request', 'version', 'content_html', 'status', 'document_id', 'file_url', 'is_current', 'submitted_at', 'created_at']
        read_only_fields = ['document_id', 'file_url', 'submitted_at']

    def get_file_url(self, obj):
        request = self.context.get("request")
        if obj.file_url and request:
            return request.build_absolute_uri(obj.file_url)
        return obj.file_url

class RecommendationRequestSerializer(serializers.ModelSerializer):
    student_details = UserProfileSerializer(source='student', read_only=True)
    supervisor_details = UserProfileSerializer(source='supervisor', read_only=True)
    recommendations = RecommendationSerializer(many=True, read_only=True)

    class Meta:
        model = RecommendationRequest
        fields = ['id', 'student', 'student_details', 'supervisor', 'supervisor_details', 'purpose', 'deadline', 'student_note', 'status', 'decline_reason', 'created_at', 'updated_at', 'recommendations']
        read_only_fields = ['student', 'status', 'decline_reason']

class RecommendationShareSerializer(serializers.ModelSerializer):
    class Meta:
        model = RecommendationShare
        fields = ['id', 'recommendation', 'share_token', 'expires_at', 'view_count', 'created_at']
        read_only_fields = ['share_token', 'view_count']

class VerifyRecommendationSerializer(serializers.ModelSerializer):
    student_name = serializers.CharField(source='request.student.get_full_name')
    supervisor_name = serializers.CharField(source='request.supervisor.get_full_name')
    purpose = serializers.CharField(source='request.purpose')

    class Meta:
        model = Recommendation
        fields = ['document_id', 'student_name', 'supervisor_name', 'purpose', 'submitted_at', 'status']
