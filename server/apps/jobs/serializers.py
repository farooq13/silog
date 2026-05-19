from rest_framework import serializers
from apps.authentication.serializers import UserProfileSerializer
from .models import JobListing, JobCategoryTag, JobApplication, SavedJob, JobAlert


class JobCategoryTagSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobCategoryTag
        fields = ["id", "tag"]


class JobListingSerializer(serializers.ModelSerializer):
    tags = JobCategoryTagSerializer(many=True, read_only=True)
    tags_input = serializers.ListField(
        child=serializers.CharField(max_length=50), write_only=True, required=False
    )
    company = UserProfileSerializer(read_only=True)

    class Meta:
        model = JobListing
        fields = [
            "id", "company", "title", "job_type", "location", "is_remote",
            "salary_min", "salary_max", "salary_currency", "description",
            "requirements", "responsibilities", "experience_level",
            "application_deadline", "application_method", "external_apply_url",
            "status", "views_count", "published_at", "expires_at",
            "created_at", "updated_at", "tags", "tags_input"
        ]
        read_only_fields = [
            "id", "company", "views_count", "published_at", "expires_at",
            "created_at", "updated_at"
        ]

    def create(self, validated_data):
        tags_data = validated_data.pop("tags_input", [])
        validated_data["company"] = self.context["request"].user
        job = super().create(validated_data)
        
        for tag_name in tags_data:
            JobCategoryTag.objects.create(job=job, tag=tag_name)
        
        return job

    def update(self, instance, validated_data):
        tags_data = validated_data.pop("tags_input", None)
        job = super().update(instance, validated_data)
        
        if tags_data is not None:
            job.tags.all().delete()
            for tag_name in tags_data:
                JobCategoryTag.objects.create(job=job, tag=tag_name)
                
        return job


class JobApplicationSerializer(serializers.ModelSerializer):
    applicant = UserProfileSerializer(read_only=True)
    job = JobListingSerializer(read_only=True)
    job_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = JobApplication
        fields = [
            "id", "job", "job_id", "applicant", "cv_url", "cover_letter_url",
            "custom_answers", "status", "internal_notes", "applied_at", "updated_at"
        ]
        read_only_fields = ["id", "job", "applicant", "applied_at", "updated_at"]

    def create(self, validated_data):
        validated_data["applicant"] = self.context["request"].user
        return super().create(validated_data)


class SavedJobSerializer(serializers.ModelSerializer):
    job = JobListingSerializer(read_only=True)
    job_id = serializers.UUIDField(write_only=True)

    class Meta:
        model = SavedJob
        fields = ["id", "job", "job_id", "note", "saved_at"]
        read_only_fields = ["id", "job", "saved_at"]

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)


class JobAlertSerializer(serializers.ModelSerializer):
    class Meta:
        model = JobAlert
        fields = [
            "id", "name", "keywords", "job_type", "location", "category",
            "frequency", "is_active", "created_at"
        ]
        read_only_fields = ["id", "created_at"]

    def create(self, validated_data):
        validated_data["user"] = self.context["request"].user
        return super().create(validated_data)
