# backend/src/agents/poi_explorer.py
# Discovers hidden gems and nearby attractions around the selected stay

from src.agents.base_agent import BaseAgent
from src.config.index import get_settings


class POIExplorerAgent(BaseAgent):

    def __init__(self):
        settings = get_settings()
        super().__init__(provider="groq", api_key=settings.groq_api_key_2)

    @property
    def name(self):
        return "poi_explorer"

    def build_prompt(self, data):
        """
        data = {
            "stay": {"name": "Hotel XYZ", "lat": 15.55, "lng": 73.75},
            "places": [{"name": "Baga Beach"}, {"name": "Aguada Fort"}],
            "destination": "Goa",
        }
        """
        stay = data.get("stay", {})
        places = data.get("places", [])
        destination = data.get("destination", "the destination")

        existing = ", ".join([p["name"] for p in places]) if places else "none selected"

        return f"""You are a local travel expert for {destination}, India.

The traveler is staying at: {stay.get("name", "a hotel")}
Location: lat {stay.get("lat", 0)}, lng {stay.get("lng", 0)}

Places already in their itinerary: {existing}

Suggest 6-8 NEARBY attractions, hidden gems, food spots, or activities
that are NOT already in their itinerary. Focus on:
- Local food joints and cafes
- Viewpoints and nature spots
- Markets and shopping areas
- Temples or cultural sites
- Adventure activities nearby

For each suggestion, return:
- "name": exact place name
- "category": one of: beach, food, nightlife, nature, temple, market, cafe, museum, park, attraction
- "lat": latitude (realistic for {destination})
- "lng": longitude (realistic for {destination})
- "description": 1-line description
- "travelTimeFromStay": e.g. "15 min drive"
- "bestTime": e.g. "Morning 6-9 AM"
- "entryFee": e.g. "Free" or "₹50"
- "highlights": list of 2-3 highlights

Return ONLY a JSON array of these objects. No other text."""

    def parse_response(self, raw_text, data):
        pois = self.extract_json(raw_text)
        return {"pois": pois}
