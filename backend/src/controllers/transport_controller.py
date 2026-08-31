import httpx
from src.agents.travel_route import TravelRouteAgent
from src.services import nominatim_service
from src.utils.api_error import ApiError
async def get_transport_options(origin, dest_lat, dest_lng, destination_name, http_client):
    """
    Get distance-intelligent transport options from origin to destination.
    origin = "Bangalore"
    dest_lat, dest_lng = destination coordinates
    destination_name = "Goa"
    """
    # Step 1: Geocode the origin city
    origin_coords = await nominatim_service.geocode_city(origin, http_client)
    if not origin_coords:
        raise ApiError(400, f"Could not find city: {origin}")
    # Step 2: Calculate distance
    distance_km = nominatim_service.calculate_distance_km(
        origin_coords["lat"], origin_coords["lng"],
        dest_lat, dest_lng,
    )
    # Step 3: Ask AI for transport options
    agent = TravelRouteAgent()
    result = await agent.execute({
        "origin": origin,
        "destination": destination_name,
        "distance_km": distance_km,
        "origin_coords": origin_coords,
        "dest_coords": {"lat": dest_lat, "lng": dest_lng},
    })
    transport = result["transport"]
    transport["origin_coords"] = origin_coords
    return transport
