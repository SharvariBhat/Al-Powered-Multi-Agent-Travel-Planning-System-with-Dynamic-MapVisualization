# Validates input, calls service, wraps response

import httpx

from src.services import place_service
from src.models.place_model import PlacesResponse
from src.utils.api_error import ApiError


async def get_places(
    bbox: str,
    http_client: httpx.AsyncClient
):
    results = await place_service.get_places(
        bbox,
        http_client
    )

    return PlacesResponse(
        bbox=bbox,
        results=results,
        count=len(results),
    )


async def search_place(
    query: str,
    bbox: str,
    http_client: httpx.AsyncClient
):
    if len(query.strip()) < 2:
        raise ApiError(
            400,
            "Query must be at least 2 characters"
        )

    results = await place_service.search_place(
        query.strip(),
        bbox,
        http_client
    )

    return PlacesResponse(
        bbox=bbox,
        results=results,
        count=len(results),
    )