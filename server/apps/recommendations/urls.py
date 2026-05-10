from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    RecommendationRequestViewSet, RecommendationViewSet, 
    SupervisorLetterheadViewSet, PublicVerificationViewSet
)

router = DefaultRouter()
router.register(r'requests', RecommendationRequestViewSet, basename='recommendation-request')
router.register(r'letterhead', SupervisorLetterheadViewSet, basename='supervisor-letterhead')
router.register(r'', RecommendationViewSet, basename='recommendation')

urlpatterns = [
    path('verify/<uuid:pk>/', PublicVerificationViewSet.as_view({'get': 'retrieve'}), name='verify-recommendation'),
    path('', include(router.urls)),
]
