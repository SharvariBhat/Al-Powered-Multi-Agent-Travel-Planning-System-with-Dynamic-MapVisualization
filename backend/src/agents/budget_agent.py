from src.agents.base_agent import BaseAgent
from src.config.index import get_settings


class BudgetAgent(BaseAgent):
    def __init__(self):
        settings = get_settings()
        super().__init__(provider="groq", api_key=settings.groq_api_key_2)

    @property
    def name(self):
        return "budget"
    def build_prompt(self, data):
        """
        data = {
            "destination": "Goa",
            "num_days": 3,
            "num_people": 2,
            "budget_pref": "moderate",
            "stay": {"name": ..., "pricePerNight": 2500},
            "transport": {"mode": "train", "price_range": "₹500-800"},
            "rental": {"name": "Activa", "pricePerDay": 400},
            "places": ["Baga Beach", "Aguada Fort", "Dudhsagar Falls"],
        }
        """
        dest = data.get("destination", "destination")
        days = data.get("num_days", 3)
        people = data.get("num_people", 2)
        budget = data.get("budget_pref", "moderate")
        stay = data.get("stay", {})
        transport = data.get("transport", {})
        rental = data.get("rental", {})
        places = data.get("places", [])
        places_text = ", ".join(places) if places else "various tourist spots"
        return f"""You are a trip budget calculator for India.
Trip details:
- Destination: {dest}
- Duration: {days} days / {days - 1} nights
- People: {people}
- Budget tier: {budget}
Chosen stay: {stay.get("name", "hotel")} at ₹{stay.get("pricePerNight", 2000)}/night
Transport: {transport.get("mode", "unknown")} — {transport.get("price_range", "unknown")}
Local rental: {rental.get("name", "none")} at ₹{rental.get("pricePerDay", 0)}/day
Places to visit: {places_text}
Calculate a DETAILED budget breakdown. Return a JSON object:
{{
  "stay": {{
    "name": "{stay.get("name", "hotel")}",
    "perNight": {stay.get("pricePerNight", 2000)},
    "nights": {days - 1},
    "total": <perNight * nights>
  }},
  "transport": {{
    "mode": "{transport.get("mode", "unknown")}",
    "perPerson": <estimated cost per person>,
    "total": <cost for all {people} people>
  }},
  "rental": {{
    "name": "{rental.get("name", "none")}",
    "perDay": {rental.get("pricePerDay", 0)},
    "days": {days},
    "total": <perDay * days>
  }},
  "food": {{
    "perDayPerPerson": <realistic for {budget} tier>,
    "total": <perDay * days * people>
  }},
  "activities": {{
    "items": [
      {{"name": "Dudhsagar jeep safari", "cost": 400}},
      {{"name": "Aguada Fort entry", "cost": 50}}
    ],
    "total": <sum of all activity costs * people>
  }},
  "miscellaneous": {{
    "description": "Tips, snacks, water, sunscreen, etc.",
    "total": <realistic estimate>
  }},
  "grandTotal": <sum of all totals>,
  "perPerson": <grandTotal / {people}>
}}
Be realistic with Indian prices for {budget} tier.
Return ONLY the JSON object."""
    def parse_response(self, raw_text, data):
        extracted = self.extract_json(raw_text)
        if isinstance(extracted, dict):
            budget = extracted.get("budget", extracted)
        else:
            budget = {}
        return {"budget": budget}
