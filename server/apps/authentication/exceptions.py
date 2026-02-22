"""Custom exception handler for consistent error response format."""

import logging
from rest_framework.views import exception_handler
from rest_framework.response import Response
from rest_framework import status

logger = logging.getLogger(__name__)


def custom_exception_handler(exc, context):
    """
    Returns all errors in a consistent { "error": { "code": ..., "message": ..., "details": ... } } envelope.
    """
    response = exception_handler(exc, context)

    if response is not None:
        # Flatten DRF validation errors into a readable structure
        error_data = {
            "error": {
                "code": response.status_code,
                "message": _extract_message(response.data),
                "details": response.data,
            }
        }
        response.data = error_data

    return response


def _extract_message(data) -> str:
    if isinstance(data, dict):
        for key in ("detail", "non_field_errors"):
            if key in data:
                val = data[key]
                return str(val[0]) if isinstance(val, list) else str(val)
        # Return first field error
        first_key = next(iter(data))
        val = data[first_key]
        msg = val[0] if isinstance(val, list) else val
        return f"{first_key}: {msg}"
    if isinstance(data, list):
        return str(data[0])
    return str(data)
