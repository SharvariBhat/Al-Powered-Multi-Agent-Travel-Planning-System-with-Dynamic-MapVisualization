from src.agents.base_agent import BaseAgent
from src.config.index import get_settings


class ItineraryBuilderAgent(BaseAgent):
    def __init__(self):
        settings = get_settings()
        super().__init__(provider="groq", api_key=settings.groq_api_key_1)

    @property
    def name(self):
        return "itinerary_builder"
    def build_prompt(self, data):
        """
        data = {
            "places": [{"name": ..., "category": ...}, ...],
            "pois": [{"name": ..., "category": ...}, ...],   # optional added POIs
            "num_days": 3,
            "stay_name": "Hotel XYZ",
        }
        """
        # Combine places + any extra POIs into one list
        all_stops = []
        for p in data.get("places", []):
            all_stops.append(f'- {p["name"]} ({p.get("category", "attraction")})')
        for p in data.get("pois", []):
            all_stops.append(f'- {p["name"]} ({p.get("category", "attraction")})')
        stops_text = "\n".join(all_stops)
        num_days = data.get("num_days", 3)
        stay = data.get("stay_name", "the hotel")
        return f"""You are an expert Indian trip itinerary planner.
The traveler is staying at: {stay}
Trip duration: {num_days} days
All stops to visit:
{stops_text}
Create a balanced day-wise itinerary. Rules:
1. Maximum 4-5 stops per day
2. Group nearby stops on the same day
3. Waterfalls, treks, long drives = full day or half day activity
4. Beaches are best in morning or evening (1-2 hours)
5. Markets and food streets are evening activities (1-2 hours)
6. Temples and forts are morning activities (1-2 hours)
7. Nightlife is obviously at night (2-3 hours)
8. Start each day from the hotel, end at the hotel
9. Include lunch and dinner breaks
Return ONLY a JSON array where each item is one day:
[
  {{
    "day": 1,
    "title": "North Goa Beaches",
    "stops": [
      {{
        "name": "Baga Beach",
        "time": "8:00 AM",
        "duration": "2 hours",
        "activity": "Swimming and sunbathing",
        "tip": "Arrive early to avoid crowds"
      }}
    ]
  }}
]
Return ONLY the JSON array, no other text."""
    def parse_response(self, raw_text, data):
        itinerary = self.extract_json(raw_text)
        return {"itinerary": itinerary}