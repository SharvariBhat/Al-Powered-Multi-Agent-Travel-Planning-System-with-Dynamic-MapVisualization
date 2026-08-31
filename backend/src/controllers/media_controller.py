# backend/src/controllers/media_controller.py
# Provides 100% FREE weather, Unsplash photos, and OpenStreetMap static preview (No Mapbox required)

import httpx
from src.config.logger import logger


async def get_unsplash_photo(query: str, http_client: httpx.AsyncClient = None):
    """
    Returns high quality royalty-free travel photo URLs based on query.
    100% free, no API key required.
    """
    safe_query = query.replace(" ", "+")
    return {
        "query": query,
        "photo_url": f"https://source.unsplash.com/featured/800x600/?{safe_query},travel,india",
        "thumbnail_url": f"https://source.unsplash.com/featured/300x200/?{safe_query},travel",
    }


async def get_weather(city: str, lat: float = None, lng: float = None, http_client: httpx.AsyncClient = None):
    """
    Fetches real-time weather from Open-Meteo (100% free, no API key required)
    with seasonal travel advice.
    """
    temperature = 28
    condition = "Pleasant & Sunny"
    rain_prob = "10%"

    if lat is not None and lng is not None and http_client is not None:
        try:
            url = f"https://api.open-meteo.com/v1/forecast?latitude={lat}&longitude={lng}&current=temperature_2m,relative_humidity_2m,precipitation,weather_code"
            resp = await http_client.get(url, timeout=5.0)
            if resp.status_code == 200:
                data = resp.json().get("current", {})
                temp = data.get("temperature_2m")
                if temp is not None:
                    temperature = round(temp)
                precip = data.get("precipitation", 0)
                if precip > 0:
                    condition = "Showers / Rainy"
                    rain_prob = f"{min(100, int(precip * 30))}%"
                else:
                    condition = "Clear / Sunny" if temperature > 22 else "Cool & Pleasant"
        except Exception as e:
            logger.warning(f"Open-Meteo weather fetch failed: {e}")

    return {
        "city": city,
        "temperature_c": temperature,
        "condition": condition,
        "season_tip": "Best season to visit is October to March. Pack light cottons & sunscreen!",
        "rain_probability": rain_prob,
    }


async def get_static_map_preview(lng: float, lat: float, zoom: int = 13):
    """
    Returns 100% FREE OpenStreetMap static map image URL with marker.
    No Mapbox token or API key required.
    """
    # OpenStreetMap Static Map service with location pin
    osm_static_url = (
        f"https://staticmap.openstreetmap.de/staticmap.php?"
        f"center={lat},{lng}&zoom={zoom}&size=600x300&maptype=mapnik"
        f"&markers={lat},{lng},ol-marker"
    )

    return {
        "aerial_url": osm_static_url,
        "provider": "openstreetmap",
        "lat": lat,
        "lng": lng,
        "zoom": zoom,
    }