# Takes selected places → asks LLM for optimal visit order → returns ordered list

from src.agents.base_agent import BaseAgent
from src.config.index import get_settings


class RoutePlannerAgent(BaseAgent):

    def __init__(self):
        settings = get_settings()
        super().__init__(provider="groq", api_key=settings.groq_api_key_1)

    @property
    def name(self):
        return "route_planner"

    def build_prompt(self, data):
        """
        data = {
            "places": [
                {
                    "name": "Baga Beach",
                    "coordinates": [73.75, 15.55]
                },
                ...
            ]
        }
        """

        places_text = ""

        for i, place in enumerate(data["places"]):
            places_text += (
                f'{i + 1}. {place["name"]} '
                f'(lng: {place["coordinates"][0]}, '
                f'lat: {place["coordinates"][1]})\n'
            )

        return f"""
You are a travel route optimizer for India.

Given these tourist places, find the best visit order
to minimize total travel distance.

Places:
{places_text}

Return ONLY a JSON array of the places in optimal order.

Each item must have:
- "name": place name
- "coordinates": [longitude, latitude]
- "order": visit order number (1, 2, 3...)

Example:
[
  {{
    "name": "Place A",
    "coordinates": [73.75, 15.55],
    "order": 1
  }},
  {{
    "name": "Place B",
    "coordinates": [73.80, 15.50],
    "order": 2
  }}
]

Return ONLY the JSON array.
Do not include markdown.
Do not include explanations.
"""

    def parse_response(self, raw_text, data):
        """Parse LLM response into ordered places list."""

        from src.config.logger import logger

        try:
            ordered = self.extract_json(raw_text)
        except Exception as e:
            logger.error(
                f"Route planner JSON parse failed. "
                f"Raw response: {raw_text[:500]}"
            )
            raise

        if not isinstance(ordered, list) or len(ordered) == 0:
            logger.error(
                f"Route planner returned non-list or empty: {type(ordered)}"
            )
            raise ValueError("Route planner must return a non-empty JSON array")

        return {
            "optimal_order": ordered
        }