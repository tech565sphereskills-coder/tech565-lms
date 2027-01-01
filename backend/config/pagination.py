from rest_framework.pagination import PageNumberPagination


class StandardResultsSetPagination(PageNumberPagination):
    """Matches PaginatedResponse<T> expected by src/services/api.ts."""

    page_size = 60
    page_size_query_param = "page_size"
    max_page_size = 200
