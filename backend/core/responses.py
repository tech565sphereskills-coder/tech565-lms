from rest_framework import status
from rest_framework.response import Response


def api_response(
    data=None,
    message: str = "Request completed successfully",
    success: bool = True,
    status_code: int = status.HTTP_200_OK,
) -> Response:
    """Consistent JSON envelope matching TECH565 Section 27 contract."""
    return Response(
        {
            "success": success,
            "message": message,
            "data": data,
        },
        status=status_code,
    )
