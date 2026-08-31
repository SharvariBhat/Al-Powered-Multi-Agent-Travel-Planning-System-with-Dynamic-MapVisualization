import httpx

from src.config.index import get_settings
from src.config.logger import logger
from src.models.city_model import CitySearchResult
from src.utils.api_error import ApiError


async def search_destinations(
    query: str,
    http_client: httpx.AsyncClient
):
    """
    Search for Indian cities and destinations using
    OpenStreetMap Nominatim (geocoding only — not map tiles).

    Example:
        query="goa"
        → Goa, Goa Velha, Panaji, etc.
    """

    settings = get_settings()
    nominatim_search_url = f"{settings.nominatim_url.rstrip('/')}/search"

    params = {
        "q": query,
        "format": "json",
        "countrycodes": "in",
        "limit": 5,
        "addressdetails": 1,
        "accept-language": "en",
    }

    # Nominatim requires an identifying User-Agent (usage policy).
    headers = {
        "User-Agent": "TripCraft/1.0 (https://tripcraft.app; contact@tripcraft.app)",
        "Accept": "application/json",
    }

    try:
        response = await http_client.get(
            nominatim_search_url,
            params=params,
            headers=headers,
        )

        response.raise_for_status()
        data = response.json()

    except httpx.HTTPError as e:
        logger.error(f"Nominatim API failed: {e}")
        raise ApiError(
            502,
            "Could not search destinations"
        )

    results = []

    for item in data:
        try:
            lat = float(item["lat"])
            lon = float(item["lon"])

            # Nominatim bbox:
            # [south, north, west, east]
            #
            # Our API format:
            # [west, south, east, north]

            bbox = None

            if item.get("boundingbox"):
                south = float(item["boundingbox"][0])
                north = float(item["boundingbox"][1])
                west = float(item["boundingbox"][2])
                east = float(item["boundingbox"][3])

                bbox = [
                    west,
                    south,
                    east,
                    north,
                ]

            address = item.get("address", {})

            state = (
                address.get("state")
                or address.get("state_district")
            )

            results.append(
                CitySearchResult(
                    place_name=item.get(
                        "display_name",
                        query
                    ),

                    # [longitude, latitude]
                    center=[
                        lon,
                        lat,
                    ],

                    bbox=bbox,

                    state=state,
                )
            )

        except (
            KeyError,
            TypeError,
            ValueError
        ) as e:
            logger.warning(
                f"Skipping invalid Nominatim result: {e}"
            )

    logger.info(
        f"Search '{query}' → {len(results)} results"
    )

    return results