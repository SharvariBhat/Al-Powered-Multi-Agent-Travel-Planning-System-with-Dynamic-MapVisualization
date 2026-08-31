# backend/src/controllers/poi_controller.py
# Finds REAL nearby POIs using the Overpass API (OpenStreetMap)
# No more AI-hallucinated coordinates in the ocean!

from src.services import overpass_service
from src.utils.api_error import ApiError
from src.config.logger import logger


# Search radius in km around the selected stay
_POI_SEARCH_RADIUS_KM = 5


async def get_nearby_pois(stay, places, destination, http_client):
    """
    Discover nearby POIs around the selected stay using real OSM data.

    stay = {"name": "Hotel XYZ", "lat": 15.55, "lng": 73.75}
    places = [{"name": "Baga Beach", "coordinates": [73.75, 15.55]}, ...]
    destination = "Goa"
    """
    if not stay:
        raise ApiError(400, "Stay information is required")

    lat = stay.get("lat")
    lng = stay.get("lng")

    if lat is None or lng is None:
        raise ApiError(400, "Stay must have lat and lng coordinates")

    logger.info(
        f"Searching for POIs within {_POI_SEARCH_RADIUS_KM} km of "
        f"{stay.get('name', 'stay')} ({lat}, {lng})"
    )

    # Fetch real POIs from OpenStreetMap via Overpass
    pois = await overpass_service.find_pois_near(
        lat, lng, _POI_SEARCH_RADIUS_KM, http_client
    )

    # Filter out any POIs that share the same name as already-selected places
    existing_names = {p.get("name", "").lower().strip() for p in places}
    filtered = [
        poi for poi in pois
        if poi["name"].lower().strip() not in existing_names
    ]

    # Limit to 15 most interesting POIs (diverse categories)
    # Prioritize: attractions > nature > food > temple > cafe > market > park
    priority = {
        "attraction": 0, "nature": 1, "beach": 2, "museum": 3,
        "temple": 4, "food": 5, "cafe": 6, "market": 7, "park": 8,
    }

    filtered.sort(key=lambda p: priority.get(p.get("category", ""), 99))

    result = filtered[:15]

    logger.info(
        f"Returning {len(result)} POIs near {stay.get('name', 'stay')} "
        f"in {destination}"
    )

    return result
