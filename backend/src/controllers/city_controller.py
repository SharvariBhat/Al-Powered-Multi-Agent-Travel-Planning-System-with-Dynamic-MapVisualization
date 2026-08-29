import httpx

from src.services import city_service
from src.models.city_model import CitySearchResponse
from src.utils.api_error import ApiError


async def search(
    query: str,
    http_client: httpx.AsyncClient
):
    """Validate and delegate to service."""

    if len(query.strip()) < 2:
        raise ApiError(
            400,
            "Search query must be at least 2 characters"
        )

    results = await city_service.search_destinations(
        query.strip(),
        http_client
    )

    return CitySearchResponse(
        query=query,
        results=results,
        count=len(results),
    )