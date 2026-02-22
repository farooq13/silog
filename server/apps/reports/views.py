import logging
from django.http import FileResponse, Http404
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import GeneratedReport
from .serializers import GenerateReportSerializer, GeneratedReportSerializer
from apps.authentication.permissions import IsStudent

logger = logging.getLogger(__name__)


class GenerateReportView(APIView):
    """
    POST /api/v1/reports/generate/
    Triggers async PDF or DOCX generation.
    Returns the report record immediately (status=pending).
    """

    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def post(self, request):
        serializer = GenerateReportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        report = GeneratedReport.objects.create(
            student=request.user,
            period_start=serializer.validated_data["period_start"],
            period_end=serializer.validated_data["period_end"],
            format=serializer.validated_data["format"],
        )

        # Kick off async generation
        try:
            from .tasks import generate_report_task
            generate_report_task.delay(str(report.id))
        except Exception as exc:
            logger.warning("Celery unavailable — running report generation synchronously. Error: %s", exc)
            # Fallback: generate synchronously (dev without Redis)
            try:
                from .generators.pdf import generate_pdf_report
                from .generators.docx import generate_docx_report
                if report.format == "pdf":
                    report.file = generate_pdf_report(report)
                else:
                    report.file = generate_docx_report(report)
                report.status = GeneratedReport.Status.READY
                report.save(update_fields=["file", "status", "updated_at"])
            except Exception as gen_exc:
                logger.error("Synchronous generation also failed: %s", gen_exc)
                report.status = GeneratedReport.Status.FAILED
                report.error_message = str(gen_exc)
                report.save(update_fields=["status", "error_message", "updated_at"])

        output = GeneratedReportSerializer(report, context={"request": request})
        return Response(output.data, status=status.HTTP_202_ACCEPTED)


class GeneratedReportListView(generics.ListAPIView):
    """GET /api/v1/reports/generated/ — list student's generated reports."""

    serializer_class = GeneratedReportSerializer
    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def get_queryset(self):
        return GeneratedReport.objects.filter(student=self.request.user)


class GeneratedReportDownloadView(APIView):
    """GET /api/v1/reports/generated/{id}/download/ — stream report file."""

    permission_classes = [permissions.IsAuthenticated, IsStudent]

    def get(self, request, pk):
        try:
            report = GeneratedReport.objects.get(pk=pk, student=request.user)
        except GeneratedReport.DoesNotExist:
            raise Http404

        if report.status != GeneratedReport.Status.READY or not report.file:
            return Response(
                {"error": {"message": "Report is not ready yet. Please check back shortly."}},
                status=status.HTTP_202_ACCEPTED,
            )

        content_type = "application/pdf" if report.format == "pdf" else "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        filename = f"silog_report_{report.period_start}_{report.period_end}.{report.format}"

        try:
            response = FileResponse(report.file.open("rb"), content_type=content_type)
            response["Content-Disposition"] = f'attachment; filename="{filename}"'
            return response
        except FileNotFoundError:
            raise Http404
