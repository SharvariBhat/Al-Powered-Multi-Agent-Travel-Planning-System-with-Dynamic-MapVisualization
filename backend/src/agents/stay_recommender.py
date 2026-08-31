from src.agents.base_agent import BaseAgent
from src.config.index import get_settings


class StayRecommenderAgent(BaseAgent):
    """
    Groq-powered stay recommendation agent.
    Finds real accommodation matching the user's selected tourist spots.
    """

    def __init__(self):
        settings = get_settings()
        super().__init__(
            provider="groq",
            api_key=settings.groq_stay_api_key,
            model_name=settings.groq_stay_model,
        )

    @property
    def name(self):
        return "stay_recommender"

    def build_prompt(self, data):
        places = data["places"]
        places_text = "\n".join(
            [
                f'{i + 1}. {place["name"]} (lat: {place["coordinates"][1]}, lng: {place["coordinates"][0]})'
                for i, place in enumerate(places)
            ]
        )

        budget = data.get("budget_pref", "moderate")
        num_days = data.get("num_days", 3)
        num_people = data.get("num_people", 2)

        # MEC center and radius — always provided by the controller.
        center_lat = data["center_lat"]
        center_lng = data["center_lng"]
        radius_km = data["radius_km"]

        return f"""/no_think
You are an expert India travel and accommodation specialist.
Trip: {num_people} people, {num_days} days, budget: {budget}.

Selected tourist destinations:
{places_text}
Trip center: lat {center_lat:.4f}, lng {center_lng:.4f} (radius: {radius_km:.1f} km).

CRITICAL DISTRIBUTION RULES:
1. Provide 15 REAL, well-known accommodations (hotels, resorts, boutique stays, homestays).
2. DISTRIBUTE STAYS: Recommend 1-2 accommodations strategically close to EACH of the selected tourist places above (within 1-5 km of each individual place), plus 1-2 central stays along the connecting route.
3. Do NOT cluster all stays in a single spot. Every selected tourist destination MUST have nearby stay options.
4. Coordinates MUST be realistic and placed within the {radius_km:.1f} km area.

Output ONLY a JSON object with key "stays":
{{
  "stays": [
    {{
      "name": "Property Name",
      "lat": {center_lat:.4f},
      "lng": {center_lng:.4f},
      "type": "hotel",
      "price_per_night_inr": 3500,
      "rating": 4.5,
      "address": "Area, City",
      "reason": "1-sentence reason (e.g. Within 2km of [Place Name])"
    }}
  ]
}}

No explanations. Only valid JSON. /no_think"""

    def parse_response(self, raw_text, data):
        extracted = self.extract_json(raw_text)

        if isinstance(extracted, dict) and "stays" in extracted:
            stays = extracted["stays"]
        elif isinstance(extracted, list):
            stays = extracted
        else:
            raise ValueError("Stay recommender response must be a JSON object with 'stays' or an array")

        if not isinstance(stays, list):
            raise ValueError("Parsed 'stays' field must be a list")

        cleaned_stays = []
        seen_names = set()

        for item in stays:
            if not isinstance(item, dict):
                continue

            name = str(item.get("name", "")).strip()
            lat = item.get("lat") or item.get("latitude")
            lng = item.get("lng") or item.get("longitude")

            if not name or lat is None or lng is None:
                continue

            try:
                lat = float(lat)
                lng = float(lng)
            except (ValueError, TypeError):
                continue

            name_key = name.lower().strip()
            if name_key in seen_names:
                continue
            seen_names.add(name_key)

            cleaned_stays.append({
                "name": name,
                "lat": lat,
                "lng": lng,
                "type": item.get("type", "hotel"),
                "price_per_night_inr": item.get("price_per_night_inr", 2500),
                "rating": min(5.0, max(1.0, float(item.get("rating", 4.2)))),
                "address": item.get("address", ""),
                "reason": item.get("reason", "Convenient location for your itinerary"),
            })

        if not cleaned_stays:
            raise ValueError("No valid stay objects could be extracted from LLM response")

        return {"stays": cleaned_stays}