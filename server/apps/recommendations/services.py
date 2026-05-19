import os
import uuid
from io import BytesIO
from xhtml2pdf import pisa
from django.conf import settings
from django.template.loader import render_to_string
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage

def generate_recommendation_pdf(recommendation):
    """
    Generates a PDF for a recommendation and returns the URL.
    Uses xhtml2pdf as a pure Python solution without system dependencies.
    """
    request = recommendation.request
    supervisor = request.supervisor
    student = request.student
    
    # Try to get supervisor letterhead
    letterhead = getattr(supervisor, 'letterhead', None)
    
    # Context for the template
    context = {
        'recommendation': recommendation,
        'request': request,
        'supervisor': supervisor,
        'student': student,
        'letterhead': letterhead,
        'document_id': recommendation.document_id,
        'verify_url': f"{settings.FRONTEND_URL}/verify/{recommendation.document_id}",
    }
    
    # Render HTML
    # We will need to create this template at `templates/recommendations/pdf.html`
    html_string = render_to_string('recommendations/pdf.html', context)
    
    # Generate PDF
    pdf_file = BytesIO()
    pisa_status = pisa.CreatePDF(BytesIO(html_string.encode('utf-8')), dest=pdf_file)
    
    if pisa_status.err:
        raise Exception("Failed to generate PDF")
        
    # Save the PDF
    pdf_file.seek(0)
    filename = f"recommendations/{recommendation.document_id}.pdf"
    
    # For MVP we use default_storage which could be local or cloudinary depending on settings
    file_path = default_storage.save(filename, ContentFile(pdf_file.read()))
    file_url = default_storage.url(file_path)
    
    recommendation.file_url = file_url
    recommendation.save(update_fields=['file_url'])
    
    return file_url
