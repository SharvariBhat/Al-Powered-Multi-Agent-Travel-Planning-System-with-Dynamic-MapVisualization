
from src.agents.itinerary_builder import ItineraryBuilderAgent
from src.utils.api_error import ApiError


async def build_itinerary(places, pois, num_days, stay_name):
    """
    Build a day-wise itinerary from selected places and POIs.
    places = [{"name": ..., "category": ...}, ...]
    pois = [{"name": ..., "category": ...}, ...]  (extra stops user added)
    num_days = 3
    stay_name = "Hotel Calangute"
    """
    if not places or len(places) == 0:
        raise ApiError(400, "At least 1 place is required")
    if num_days < 1 or num_days > 14:
        raise ApiError(400, "Number of days must be between 1 and 14")
    agent = ItineraryBuilderAgent()
    result = await agent.execute({
        "places": places,
        "pois": pois or [],
        "num_days": num_days,
        "stay_name": stay_name or "the hotel",
    })
    return result["itinerary"]