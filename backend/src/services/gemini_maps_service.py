import json
import re

from google import genai

from src.config.index import get_settings
from src.config.logger import logger
from src.utils.api_error import ApiError


class GeminiMapsService:
    def __init__(self):
        settings = get_settings()

        self.client = genai.Client(
            api_key=settings.gemini_api_key
        )

        self.model = settings.gemini_maps_model

    async def find_stays(
        self,
        places,
        center_lat,
        center_lng,
        max_results=15,
    ):
        """
        Find real hotels/hostels/guest houses using
        Gemini + Google Maps Grounding.

        Gemini discovers the places.
        Python later calculates exact distances.
        """

        places_text = "\n".join(
            [
                f'{i + 1}. {p["name"]}: '
                f'latitude={p["coordinates"][1]}, '
                f'longitude={p["coordinates"][0]}'
                for i, p in enumerate(places)
            ]
        )

        prompt = f"""
You are helping a travel application find accommodation.

The user selected these tourist places:

{places_text}

The geographic center of the selected places is:

latitude: {center_lat}
longitude: {center_lng}

Using Google Maps, find real accommodation options near this area.

Look specifically for:
- hotels
- hostels
- guest houses
- resorts

Prefer places that are reasonably central to ALL of the selected
tourist places.

Return up to {max_results} real accommodation options.

For each place return ONLY these fields:

{{
    "name": "exact place name",
    "latitude": 15.1234,
    "longitude": 73.1234,
    "type": "hotel",
    "address": "full address if available"
}}

IMPORTANT:
- Only return real places found through Google Maps.
- Do NOT invent hotels.
- Do NOT make up coordinates.
- Do NOT return tourist attractions.
- Do NOT return restaurants.
- Do NOT return booking websites as hotels.

Return ONLY a JSON array.
"""

        try:
            chat = self.client.aio.chats.create(
                model=self.model,
                config={
                    "tools": [
                        {
                            "google_maps": {}
                        }
                    ]
                },
            )

            response = await chat.send_message(prompt)

            raw_text = response.text or ""

            logger.info(
                f"Gemini Maps returned accommodation candidates"
            )

            return self._parse_response(raw_text)

        except Exception as e:
            logger.warning(f"Gemini Maps discovery unavailable (fallback will be used): {e}")
            return []


    @staticmethod
    def _parse_response(raw_text):
        """
        Safely extract JSON from Gemini response.
        """

        text = raw_text.strip()

        # Remove markdown code block if Gemini returns one.
        text = re.sub(
            r"^```(?:json)?\s*",
            "",
            text,
            flags=re.IGNORECASE,
        )

        text = re.sub(
            r"\s*```$",
            "",
            text,
        )

        try:
            data = json.loads(text)
        except json.JSONDecodeError as e:
            logger.error(
                f"Could not parse Gemini Maps response: {e}"
            )
            raise ApiError(
                502,
                "Invalid accommodation data returned by Gemini"
            )

        if not isinstance(data, list):
            raise ApiError(
                502,
                "Invalid accommodation response"
            )

        cleaned = []

        for item in data:

            try:
                name = str(item["name"]).strip()

                lat = float(item["latitude"])
                lng = float(item["longitude"])

                if not name:
                    continue

                if not (-90 <= lat <= 90):
                    continue

                if not (-180 <= lng <= 180):
                    continue

                cleaned.append(
                    {
                        "name": name,
                        "lat": lat,
                        "lng": lng,
                        "type": item.get(
                            "type",
                            "hotel"
                        ),
                        "address": item.get(
                            "address"
                        ),
                    }
                )

            except (KeyError, TypeError, ValueError):
                continue

        return cleaned
