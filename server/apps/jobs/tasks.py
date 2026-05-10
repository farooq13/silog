import logging
from datetime import timedelta
from django.utils import timezone
from django.core.mail import send_mail
from django.conf import settings
from celery import shared_task
from django.db.models import Q
from apps.jobs.models import JobAlert, JobListing

logger = logging.getLogger(__name__)

@shared_task
def send_job_alerts(frequency):
    """
    Send job alert emails for a specific frequency ("daily" or "weekly").
    """
    logger.info(f"Starting {frequency} job alerts processing.")
    
    now = timezone.now()
    if frequency == JobAlert.Frequency.DAILY:
        time_threshold = now - timedelta(days=1)
    elif frequency == JobAlert.Frequency.WEEKLY:
        time_threshold = now - timedelta(days=7)
    else:
        logger.error(f"Invalid frequency: {frequency}")
        return

    active_alerts = JobAlert.objects.filter(is_active=True, frequency=frequency).select_related("user")
    
    for alert in active_alerts:
        # Build query for jobs
        query = Q(status=JobListing.Status.ACTIVE, published_at__gte=time_threshold)
        
        if alert.job_type:
            query &= Q(job_type=alert.job_type)
        if alert.location:
            query &= Q(location__icontains=alert.location)
        if alert.category:
            query &= Q(tags__tag__icontains=alert.category)
        if alert.keywords:
            keyword_query = Q(title__icontains=alert.keywords) | Q(description__icontains=alert.keywords)
            query &= keyword_query
            
        matching_jobs = JobListing.objects.filter(query).distinct()
        
        if matching_jobs.exists():
            job_list_text = "\n".join([f"- {job.title} at {job.company.company_name} ({job.location or 'Remote'})" for job in matching_jobs])
            
            subject = f"New jobs matching your alert: {alert.name}"
            message = (
                f"Hello {alert.user.first_name},\n\n"
                f"We found {matching_jobs.count()} new job(s) matching your alert '{alert.name}'.\n\n"
                f"{job_list_text}\n\n"
                f"Log in to Silog to apply:\n"
                f"{settings.FRONTEND_URL}/jobs\n\n"
                f"Best,\nThe Silog Team"
            )
            
            try:
                send_mail(
                    subject,
                    message,
                    settings.DEFAULT_FROM_EMAIL,
                    [alert.user.email],
                    fail_silently=False,
                )
                logger.info(f"Sent {frequency} job alert to {alert.user.email} (Found {matching_jobs.count()} jobs)")
            except Exception as e:
                logger.error(f"Failed to send job alert email to {alert.user.email}: {e}")
