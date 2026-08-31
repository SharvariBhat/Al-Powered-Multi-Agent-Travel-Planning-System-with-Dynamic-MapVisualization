# Calls OSRM (free road routing API) to get the actual driving route
# Returns GeoJSON for drawing on the Leaflet map + distance + duration

import httpx

from src.config.index import get_settings
from src.config.logger import logger
from src.utils.api_error import ApiError


async def get_road_route(
    coordinates,
    http_client: httpx.AsyncClient
):
    """
    Get driving route between a list of [lng, lat] points.

    Args:
        coordinates:
            [
                [73.75, 15.55],
                [73.80, 15.50],
                ...
            ]

        http_client:
            Shared httpx client.

    Returns:
        dict with:
        - geojson
        - total_distance_km
        - total_duration_minutes
        - segments
    """

    if not coordinates or len(coordinates) < 2:
        raise ApiError(
            400,
            "At least 2 places are required for routing"
        )

    settings = get_settings()

    # Build coordinate string:
    # lng1,lat1;lng2,lat2;lng3,lat3
    coords_str = ";".join(
        f"{coord[0]},{coord[1]}"
        for coord in coordinates
    )

    url = (
        f"{settings.osrm_url}"
        f"/route/v1/driving/{coords_str}"
    )

    params = {
        "overview": "full",
        "geometries": "geojson",
        "steps": "false",
        "annotations": "distance,duration",
    }

    try:
        response = await http_client.get(
            url,
            params=params
        )

        response.raise_for_status()
        data = response.json()

    except httpx.HTTPError as e:
        logger.error(
            f"OSRM request failed: {e}"
        )

        raise ApiError(
            502,
            "Route calculation failed"
        )

    if (
        data.get("code") != "Ok"
        or not data.get("routes")
    ):
        raise ApiError(
            400,
            "Could not calculate route between these places"
        )

    route = data["routes"][0]

    # Build segments between each pair of stops
    legs = route.get("legs", [])

    segments = []

    for i, leg in enumerate(legs):
        segments.append({
            "from_index": i,
            "to_index": i + 1,
            "distance_km": round(
                leg["distance"] / 1000,
                1
            ),
            "duration_minutes": round(
                leg["duration"] / 60,
                1
            ),
        })

    result = {
        # GeoJSON LineString
        # Can be drawn directly on Leaflet
        "geojson": route["geometry"],

        "total_distance_km": round(
            route["distance"] / 1000,
            1
        ),

        "total_duration_minutes": round(
            route["duration"] / 60,
            1
        ),

        "segments": segments,
    }

    logger.info(
        f"Route: "
        f"{result['total_distance_km']}km, "
        f"{result['total_duration_minutes']}min, "
        f"{len(segments)} segments"
    )

    return result