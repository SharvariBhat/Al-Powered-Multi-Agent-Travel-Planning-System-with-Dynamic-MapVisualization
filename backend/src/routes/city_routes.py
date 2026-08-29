from fastapi import APIRouter, Query, Request, HTTPException

from src.controllers import city_controller
from src.controllers import place_controller
from src.utils.api_error import ApiError


router = APIRouter()


# ============================================================
# CITY SEARCH
# GET /api/city/search?q=goa
# ============================================================

@router.get("/search")
async def search_destinations(
    request: Request,
    q: str = Query(
        ...,
        min_length=2,
        description="City name to search",
    ),
):
    """
    Search Indian destinations.

    Example:
    GET /api/city/search?q=goa
    """

    try:
        return await city_controller.search(
            q,
            request.app.state.http_client,
        )

    except ApiError as e:
        raise HTTPException(
            status_code=e.status_code,
            detail=e.message,
        )


# ============================================================
# TOURIST PLACES
# GET /api/city/places?bbox=...
# ============================================================

@router.get("/places")
async def get_places(
    request: Request,
    bbox: str = Query(
        ...,
        description="Bounding box: sw_lng,sw_lat,ne_lng,ne_lat",
    ),
):
    """
    Get tourist places in a city.

    Example:
    GET /api/city/places?bbox=73.5,14.5,74.5,15.8
    """

    try:
        return await place_controller.get_places(
            bbox,
            request.app.state.http_client,
        )

    except ApiError as e:
        raise HTTPException(
            status_code=e.status_code,
            detail=e.message,
        )


# ============================================================
# PLACE SEARCH
# GET /api/city/places/search?q=baga+beach&bbox=...
# ============================================================

@router.get("/places/search")
async def search_place_in_city(
    request: Request,
    q: str = Query(
        ...,
        min_length=2,
        description="Place name",
    ),
    bbox: str = Query(
        ...,
        description="City bounding box",
    ),
):
    """
    Search for a specific place within a city.

    Example:
    GET /api/city/places/search?q=baga+beach&bbox=73.5,14.5,74.5,15.8
    """

    try:
        return await place_controller.search_place(
            q,
            bbox,
            request.app.state.http_client,
        )

    except ApiError as e:
        raise HTTPException(
            status_code=e.status_code,
            detail=e.message,
        )