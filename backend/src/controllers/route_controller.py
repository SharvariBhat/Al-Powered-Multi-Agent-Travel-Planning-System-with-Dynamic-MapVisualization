# 1. Calls Route Planner Agent to get optimal order
# 2. Calls OSRM to get the actual road route
# 3. Returns both to frontend

import httpx

from src.agents.route_planner import RoutePlannerAgent
from src.services import osrm_service
from src.utils.api_error import ApiError


async def plan_route(
    places,
    http_client: httpx.AsyncClient
):
    """
    places = [
        {
            "name": "Baga Beach",
            "coordinates": [73.75, 15.55]
        },
        ...
    ]

    Returns:
        optimal order + road route GeoJSON
    """

    # At least 2 places are required
    if len(places) < 2:
        raise ApiError(
            400,
            "Need at least 2 places to plan a route"
        )

    # ---------------------------------------------------------
    # Step 1: Ask AI for optimal visit order
    # ---------------------------------------------------------

    agent = RoutePlannerAgent()

    try:
        agent_result = await agent.execute({
            "places": places
        })
    except Exception as e:
        raise ApiError(
            502,
            f"Route planning AI failed: {str(e)}"
        )

    optimal_order = agent_result[
        "optimal_order"
    ]

    if len(optimal_order) < 2:
        raise ApiError(
            400,
            "Could not determine a valid route order"
        )

    # ---------------------------------------------------------
    # Step 2: Get actual road route from OSRM
    # ---------------------------------------------------------

    ordered_coords = [
        place["coordinates"]
        for place in optimal_order
    ]

    road_route = await osrm_service.get_road_route(
        ordered_coords,
        http_client
    )

    # ---------------------------------------------------------
    # Step 3: Combine AI + OSRM results
    # ---------------------------------------------------------

    return {
        "optimal_order": optimal_order,

        # GeoJSON LineString
        # Used by Leaflet to draw the route
        "geojson": road_route["geojson"],

        "total_distance_km": (
            road_route["total_distance_km"]
        ),

        "total_duration_minutes": (
            road_route["total_duration_minutes"]
        ),

        "segments": road_route["segments"],
    }
