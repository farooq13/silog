from rest_framework import viewsets, permissions, status, decorators
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from .models import RecommendationRequest, Recommendation, RecommendationShare, SupervisorLetterhead
from .serializers import (
    RecommendationRequestSerializer, RecommendationSerializer, 
    RecommendationShareSerializer, SupervisorLetterheadSerializer,
    VerifyRecommendationSerializer
)
from apps.authentication.models import User
import uuid
import datetime

class RecommendationRequestViewSet(viewsets.ModelViewSet):
    serializer_class = RecommendationRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'student':
            return RecommendationRequest.objects.filter(student=user)
        elif user.role == 'supervisor':
            return RecommendationRequest.objects.filter(supervisor=user)
        return RecommendationRequest.objects.none()

    def perform_create(self, serializer):
        serializer.save(student=self.request.user)

    @decorators.action(detail=True, methods=['patch'])
    def accept(self, request, pk=None):
        req = self.get_object()
        if req.supervisor != request.user:
            return Response({"detail": "Not authorized."}, status=status.HTTP_403_FORBIDDEN)
        req.status = RecommendationRequest.Status.ACCEPTED
        req.save()
        # Create a draft recommendation immediately
        Recommendation.objects.get_or_create(request=req)
        return Response(self.get_serializer(req).data)

    @decorators.action(detail=True, methods=['patch'])
    def decline(self, request, pk=None):
        req = self.get_object()
        if req.supervisor != request.user:
            return Response({"detail": "Not authorized."}, status=status.HTTP_403_FORBIDDEN)
        decline_reason = request.data.get('decline_reason', '')
        if not decline_reason:
            return Response({"detail": "Decline reason is required."}, status=status.HTTP_400_BAD_REQUEST)
        req.status = RecommendationRequest.Status.DECLINED
        req.decline_reason = decline_reason
        req.save()
        return Response(self.get_serializer(req).data)

    @decorators.action(detail=True, methods=['patch'])
    def withdraw(self, request, pk=None):
        req = self.get_object()
        if req.student != request.user:
            return Response({"detail": "Not authorized."}, status=status.HTTP_403_FORBIDDEN)
        if req.status != RecommendationRequest.Status.PENDING:
            return Response({"detail": "Only pending requests can be withdrawn."}, status=status.HTTP_400_BAD_REQUEST)
        req.status = RecommendationRequest.Status.WITHDRAWN
        req.save()
        return Response(self.get_serializer(req).data)

class RecommendationViewSet(viewsets.ModelViewSet):
    serializer_class = RecommendationSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == 'student':
            return Recommendation.objects.filter(request__student=user, status=Recommendation.Status.SUBMITTED)
        elif user.role == 'supervisor':
            return Recommendation.objects.filter(request__supervisor=user)
        return Recommendation.objects.none()

    @decorators.action(detail=True, methods=['post'])
    def submit(self, request, pk=None):
        rec = self.get_object()
        if rec.request.supervisor != request.user:
            return Response({"detail": "Not authorized."}, status=status.HTTP_403_FORBIDDEN)
        
        # Here we would generate the PDF, but for MVP we just mark it as submitted
        rec.status = Recommendation.Status.SUBMITTED
        rec.submitted_at = datetime.datetime.now(datetime.timezone.utc)
        rec.request.status = RecommendationRequest.Status.COMPLETED
        rec.request.save()
        rec.save()

        # Generate the PDF and save the URL
        try:
            from .services import generate_recommendation_pdf
            generate_recommendation_pdf(rec)
        except Exception as e:
            # Revert status if PDF generation fails
            rec.status = Recommendation.Status.DRAFT
            rec.submitted_at = None
            rec.request.status = RecommendationRequest.Status.IN_PROGRESS
            rec.request.save()
            rec.save()
            return Response({"detail": f"Failed to generate PDF: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        
        return Response(self.get_serializer(rec).data)

    @decorators.action(detail=True, methods=['post'])
    def share(self, request, pk=None):
        rec = self.get_object()
        if rec.request.student != request.user:
            return Response({"detail": "Only the student can share this recommendation."}, status=status.HTTP_403_FORBIDDEN)
        
        # Generate new token
        token = uuid.uuid4().hex
        share = RecommendationShare.objects.create(
            recommendation=rec,
            share_token=token,
            expires_at=datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=30)
        )
        return Response(RecommendationShareSerializer(share).data)

class SupervisorLetterheadViewSet(viewsets.ModelViewSet):
    serializer_class = SupervisorLetterheadSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        if self.request.user.role == 'supervisor':
            return SupervisorLetterhead.objects.filter(supervisor=self.request.user)
        return SupervisorLetterhead.objects.none()

    def perform_create(self, serializer):
        serializer.save(supervisor=self.request.user)

class PublicVerificationViewSet(viewsets.ViewSet):
    permission_classes = [permissions.AllowAny]

    def retrieve(self, request, pk=None):
        rec = get_object_or_404(Recommendation, document_id=pk, status=Recommendation.Status.SUBMITTED)
        serializer = VerifyRecommendationSerializer(rec)
        return Response(serializer.data)
