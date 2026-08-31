import math
import httpx
from src.config.logger import logger
async def geocode_city(city_name, http_client):
    """
    Convert a city name to lat/lng using Nominatim.
    Example: "Bangalore" → {"lat": 12.97, "lng": 77.59}
    """
    url = "https://nominatim.openstreetmap.org/search"
    params = {
        "q": f"{city_name}, India",
        "format": "json",
        "limit": 1,
        "countrycodes": "in",
    }
    headers = {
        "User-Agent": "TripCraft/1.0 (student-project)",  # Nominatim requires this
    }
    try:
        response = await http_client.get(url, params=params, headers=headers)
        response.raise_for_status()
        data = response.json()
        if not data:
            return None
        return {
            "lat": float(data[0]["lat"]),
            "lng": float(data[0]["lon"]),
            "display_name": data[0].get("display_name", city_name),
        }
    except Exception as e:
        logger.error(f"Nominatim geocoding failed for '{city_name}': {e}")
        return None
def calculate_distance_km(lat1, lng1, lat2, lng2):
    """
    Calculate straight-line distance between two points using Haversine formula.
    Returns distance in kilometers.
    """
    R = 6371  # Earth's radius in km
    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lng = math.radians(lng2 - lng1)
    a = (math.sin(delta_lat / 2) ** 2 +
         math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lng / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return round(R * c, 1)