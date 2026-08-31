# backend/src/routes/media_routes.py
# 100% Free API endpoints for photos, weather, and OpenStreetMap static preview (No Mapbox needed)

from fastapi import APIRouter, Query, Request
from src.controllers import media_controller

router = APIRouter()


@router.get("/photo")
async def get_photo(request: Request, q: str = Query(..., min_length=2)):
    """GET /api/media/photo?q=baga+beach"""
    return await media_controller.get_unsplash_photo(q, request.app.state.http_client)


@router.get("/weather")
async def get_weather(
    request: Request,
    city: str = Query(..., min_length=2),
    lat: float = Query(None),
    lng: float = Query(None),
):
    """GET /api/media/weather?city=goa&lat=15.49&lng=73.82"""
    return await media_controller.get_weather(city, lat, lng, request.app.state.http_client)


@router.get("/aerial")
async def get_aerial(lng: float = Query(...), lat: float = Query(...), zoom: int = 13):
    """GET /api/media/aerial?lng=73.75&lat=15.55&zoom=13"""
    return await media_controller.get_static_map_preview(lng, lat, zoom)
