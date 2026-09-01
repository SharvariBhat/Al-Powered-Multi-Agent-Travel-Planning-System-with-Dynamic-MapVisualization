from src.agents.base_agent import BaseAgent
from src.config.index import get_settings


class TravelRouteAgent(BaseAgent):
    def __init__(self):
        settings = get_settings()
        super().__init__(provider="groq", api_key=settings.groq_api_key_2)

    @property
    def name(self):
        return "travel_route"
    def build_prompt(self, data):
        """
        data = {
            "origin": "Bangalore",
            "destination": "Goa",
            "distance_km": 560,
            "origin_coords": {"lat": 12.97, "lng": 77.59},
            "dest_coords": {"lat": 15.49, "lng": 73.83},
        }
        """
        distance = data["distance_km"]
        origin = data["origin"]
        destination = data["destination"]
        # Distance-based instructions
        if distance < 300:
            mode_hint = """Distance is SHORT (under 300km).
Show these transport modes: car, KSRTC/state bus, cab.
Do NOT show flights. Trains are optional."""
        elif distance < 800:
            mode_hint = """Distance is MEDIUM (300-800km).
Show these transport modes: train, bus, flight.
Show popular trains with real train names/numbers if possible."""
        else:
            mode_hint = """Distance is LONG (over 800km).
Show these transport modes: flight (PRIMARY), train (secondary).
Do NOT show bus. Show popular airlines and routes."""
        return f"""You are an Indian travel transport expert.
Origin: {origin}
Destination: {destination}
Straight-line distance: {distance} km
{mode_hint}
Return a JSON object with:
{{
  "distance_km": {distance},
  "distance_category": "short" or "medium" or "long",
  "recommended_entry_point": "nearest airport/station to destination",
  "options": [
    {{
      "mode": "train" / "flight" / "bus" / "car" / "cab",
      "name": "Rajdhani Express 12345" or "IndiGo" or "KSRTC Airavat",
      "duration": "8 hours" or "1.5 hours",
      "price_range": "₹500-800" or "₹3000-5000",
      "frequency": "Daily" or "3 per day",
      "booking_platform": "IRCTC" or "MakeMyTrip" or "RedBus",
      "tip": "Book 2 weeks in advance for best prices"
    }}
  ]
}}
Include 4-6 realistic options ranked by convenience.
Return ONLY the JSON object."""
    def parse_response(self, raw_text, data):
        result = self.extract_json(raw_text)
        return {"transport": result}
