"""Logbook Serializers — request/response for entries, comments, and weekly reports."""

from rest_framework import serializers
from .models import LogbookEntry, SkillTag, Attachment, Comment, WeeklyReport, ReportReview
from apps.authentication.serializers import UserProfileSerializer


class SkillTagSerializer(serializers.ModelSerializer):
    class Meta:
        model = SkillTag
        fields = ["id", "skill_name", "category", "proficiency"]


class AttachmentSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = Attachment
        fields = ["id", "file_name", "file_type", "file_size_kb", "file_url", "uploaded_at"]

    def get_file_url(self, obj) -> str | None:
        request = self.context.get("request")
        if obj.file and request:
            return request.build_absolute_uri(obj.file.url)
        return None


class CommentSerializer(serializers.ModelSerializer):
    author = UserProfileSerializer(read_only=True)

    class Meta:
        model = Comment
        fields = ["id", "author", "content", "created_at", "updated_at"]
        read_only_fields = ["id", "author", "created_at", "updated_at"]

    def create(self, validated_data):
        validated_data["author"] = self.context["request"].user
        return super().create(validated_data)


class LogbookEntryListSerializer(serializers.ModelSerializer):
    """Lightweight serializer for list views."""

    skill_tags = SkillTagSerializer(many=True, read_only=True)
    attachment_count = serializers.IntegerField(source="attachments.count", read_only=True)
    comment_count = serializers.IntegerField(source="comments.count", read_only=True)
    short_description = serializers.SerializerMethodField()

    class Meta:
        model = LogbookEntry
        fields = [
            "id", "entry_date", "title", "short_description",
            "hours", "status", "skill_tags",
            "attachment_count", "comment_count",
            "created_at", "updated_at",
        ]

    def get_short_description(self, obj) -> str:
        return obj.description[:150] + "..." if len(obj.description) > 150 else obj.description


class LogbookEntryDetailSerializer(serializers.ModelSerializer):
    """Full detail serializer including nested relations."""

    skill_tags = SkillTagSerializer(many=True, read_only=True)
    attachments = AttachmentSerializer(many=True, read_only=True)
    comments = CommentSerializer(many=True, read_only=True)
    student = UserProfileSerializer(read_only=True)

    class Meta:
        model = LogbookEntry
        fields = [
            "id", "student", "entry_date", "title", "description",
            "hours", "status", "skill_tags", "attachments", "comments",
            "created_at", "updated_at",
        ]
        read_only_fields = ["id", "student", "created_at", "updated_at"]


class LogbookEntryCreateUpdateSerializer(serializers.ModelSerializer):
    """For creating and updating logbook entries with nested skill tags."""

    skill_tags = SkillTagSerializer(many=True, required=False)

    class Meta:
        model = LogbookEntry
        fields = ["entry_date", "title", "description", "hours", "status", "skill_tags"]

    def validate_description(self, value: str) -> str:
        if len(value.strip()) < 20:
            raise serializers.ValidationError("Description must be at least 20 characters.")
        return value

    def _handle_skill_tags(self, entry: LogbookEntry, skill_tags_data: list) -> None:
        """Replace all skill tags on an entry."""
        entry.skill_tags.all().delete()
        for tag_data in skill_tags_data:
            SkillTag.objects.create(entry=entry, **tag_data)

    def create(self, validated_data: dict) -> LogbookEntry:
        skill_tags_data = validated_data.pop("skill_tags", [])
        validated_data["student"] = self.context["request"].user
        entry = LogbookEntry.objects.create(**validated_data)
        self._handle_skill_tags(entry, skill_tags_data)
        return entry

    def update(self, instance: LogbookEntry, validated_data: dict) -> LogbookEntry:
        skill_tags_data = validated_data.pop("skill_tags", None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if skill_tags_data is not None:
            self._handle_skill_tags(instance, skill_tags_data)
        return instance


class WeeklyReportSerializer(serializers.ModelSerializer):
    student = UserProfileSerializer(read_only=True)
    entry_count = serializers.SerializerMethodField()
    total_hours = serializers.SerializerMethodField()
    latest_review = serializers.SerializerMethodField()

    class Meta:
        model = WeeklyReport
        fields = [
            "id", "student", "week_start", "week_end",
            "status", "entry_count", "total_hours",
            "latest_review", "submitted_at", "updated_at",
        ]
        read_only_fields = ["id", "student", "status", "submitted_at", "updated_at"]

    def get_entry_count(self, obj) -> int:
        return LogbookEntry.objects.filter(
            student=obj.student,
            entry_date__gte=obj.week_start,
            entry_date__lte=obj.week_end,
            deleted_at__isnull=True,
        ).count()

    def get_total_hours(self, obj) -> float:
        from django.db.models import Sum
        result = LogbookEntry.objects.filter(
            student=obj.student,
            entry_date__gte=obj.week_start,
            entry_date__lte=obj.week_end,
            deleted_at__isnull=True,
        ).aggregate(total=Sum("hours"))["total"]
        return float(result or 0)

    def get_latest_review(self, obj) -> dict | None:
        review = obj.reviews.order_by("-reviewed_at").first()
        if review:
            return ReportReviewSerializer(review).data
        return None

    def create(self, validated_data: dict) -> WeeklyReport:
        validated_data["student"] = self.context["request"].user
        return super().create(validated_data)


class ReportReviewSerializer(serializers.ModelSerializer):
    reviewer = UserProfileSerializer(read_only=True)

    class Meta:
        model = ReportReview
        fields = ["id", "reviewer", "action", "note", "reviewed_at"]
        read_only_fields = ["id", "reviewer", "reviewed_at"]

    def create(self, validated_data: dict) -> ReportReview:
        validated_data["reviewer"] = self.context["request"].user
        report = self.context["report"]

        # Update the weekly report status
        action = validated_data["action"]
        report.status = action
        report.save(update_fields=["status", "updated_at"])

        return ReportReview.objects.create(report=report, **validated_data)
