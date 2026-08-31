# Fetches tourist POIs from OpenStreetMap Overpass API
# for a given city bounding box.
# Searches multiple categories (beach, fort, temple, etc.)

import httpx

from src.config.logger import logger
from src.models.place_model import PlaceResult
from src.utils.api_error import ApiError


# Overpass mirrors — ordered by recent reliability (public mirrors are often overloaded).
OVERPASS_ENDPOINTS = [
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]

# Simple in-memory cache to prevent repeated 429 rate limits
_PLACES_CACHE = {}
_SEARCH_CACHE = {}


# Tourist categories to search for
TOURISM_KEYWORDS = [
    "beach",
    "fort",
    "temple",
    "waterfall",
    "market",
    "museum",
    "park",
    "lake",
    "monument",
    "palace",
]


async def _execute_overpass_query(query: str, http_client: httpx.AsyncClient) -> dict:
    """Execute query with automatic failover across multiple Overpass mirrors + retry."""
    import asyncio

    headers = {
        "User-Agent": "TripCraft/1.0 (https://tripcraft.app; contact@tripcraft.app)",
        "Accept": "application/json",
    }

    # Try all mirrors, with a retry pass if first pass fails
    for attempt in range(2):
        if attempt > 0:
            logger.info("Retrying Overpass mirrors after 3s cooldown...")
            await asyncio.sleep(3)

        for endpoint in OVERPASS_ENDPOINTS:
            try:
                response = await http_client.post(
                    endpoint,
                    data={"data": query},
                    headers=headers,
                    timeout=35.0,
                )
                if response.status_code == 200:
                    data = response.json()
                    if "elements" in data:
                        return data
                elif response.status_code == 429:
                    logger.warning(f"Overpass mirror {endpoint} rate-limited (429), trying next...")
                else:
                    logger.warning(f"Overpass mirror {endpoint} returned status {response.status_code}")
            except Exception as e:
                logger.warning(f"Overpass mirror {endpoint} failed: {e}")

    logger.error("All Overpass mirrors failed after retries. Returning empty results.")
    return {"elements": []}


async def get_places(
    bbox: str,
    http_client: httpx.AsyncClient
):
    """Fetch tourist places within a bounding box with caching and failover."""
    if bbox in _PLACES_CACHE:
        logger.info(f"Returning {len(_PLACES_CACHE[bbox])} cached places for bbox {bbox}")
        return _PLACES_CACHE[bbox]

    try:
        west, south, east, north = map(float, bbox.split(","))

        query = f"""
        [out:json][timeout:15];
        (
          node["tourism"~"attraction|viewpoint|museum|theme_park|gallery"]({south},{west},{north},{east});
          way["tourism"~"attraction|viewpoint|museum|theme_park|gallery"]({south},{west},{north},{east});
          node["historic"~"castle|fort|monument|memorial|ruins|archaeological_site"]({south},{west},{north},{east});
          way["historic"~"castle|fort|monument|memorial|ruins"]({south},{west},{north},{east});
          node["natural"="beach"]({south},{west},{north},{east});
          way["natural"="beach"]({south},{west},{north},{east});
          node["leisure"="park"]({south},{west},{north},{east});
          node["amenity"="place_of_worship"]({south},{west},{north},{east});
        );
        out center tags 80;
        """

        data = await _execute_overpass_query(query, http_client)

    except ApiError:
        raise
    except Exception as e:
        logger.error(f"Overpass API failed: {e}")
        raise ApiError(502, "Could not fetch tourist places")

    results = []
    seen_ids = set()

    for element in data.get("elements", []):
        tags = element.get("tags", {})
        name = tags.get("name")

        # Skip places without names
        if not name:
            continue

        element_id = f"{element.get('type', 'unknown')}_{element.get('id', '')}"

        if element_id in seen_ids:
            continue

        seen_ids.add(element_id)

        # Node coordinates
        if element.get("type") == "node":
            lat = element.get("lat")
            lon = element.get("lon")
        else:
            center = element.get("center", {})
            lat = center.get("lat")
            lon = center.get("lon")

        if lat is None or lon is None:
            continue

        category = _guess_category(tags)

        address_parts = []
        for key in ["addr:street", "addr:city", "addr:state"]:
            if tags.get(key):
                address_parts.append(tags[key])

        address = ", ".join(address_parts) if address_parts else None

        results.append(
            PlaceResult(
                id=element_id,
                name=name,
                category=category,
                coordinates=[
                    float(lon),
                    float(lat),
                ],
                address=address,
            )
        )

    logger.info(f"Found {len(results)} places in bbox")
    if results:
        _PLACES_CACHE[bbox] = results

    return results


async def search_place(
    query: str,
    bbox: str,
    http_client: httpx.AsyncClient
):
    """Search for a specific place within the city bbox with caching and failover."""
    cache_key = f"{query.lower()}:{bbox}"
    if cache_key in _SEARCH_CACHE:
        return _SEARCH_CACHE[cache_key]

    try:
        west, south, east, north = map(float, bbox.split(","))
        query_lower = query.lower()

        overpass_query = f"""
        [out:json][timeout:15];
        (
          node["name"~"{query_lower}",i]({south},{west},{north},{east});
          way["name"~"{query_lower}",i]({south},{west},{north},{east});
          relation["name"~"{query_lower}",i]({south},{west},{north},{east});
        );
        out center tags 30;
        """

        data = await _execute_overpass_query(overpass_query, http_client)

    except ApiError:
        raise
    except Exception as e:
        logger.error(f"Overpass search failed: {e}")
        raise ApiError(502, "Could not search for place")

    results = []

    for element in data.get("elements", []):
        tags = element.get("tags", {})
        name = tags.get("name")

        if not name:
            continue

        if element.get("type") == "node":
            lat = element.get("lat")
            lon = element.get("lon")
        else:
            center = element.get("center", {})
            lat = center.get("lat")
            lon = center.get("lon")

        if lat is None or lon is None:
            continue

        results.append(
            PlaceResult(
                id=f"{element.get('type')}_{element.get('id')}",
                name=name,
                category=_guess_category(tags),
                coordinates=[
                    float(lon),
                    float(lat),
                ],
                address=(
                    tags.get("addr:city")
                    or tags.get("addr:state")
                ),
            )
        )

    if results:
        _SEARCH_CACHE[cache_key] = results

    return results


def _guess_category(tags):
    """Figure out what kind of place this is using OSM tags."""
    tourism = tags.get("tourism", "").lower()
    historic = tags.get("historic", "").lower()
    natural = tags.get("natural", "").lower()
    leisure = tags.get("leisure", "").lower()
    amenity = tags.get("amenity", "").lower()
    name = tags.get("name", "").lower()

    if natural == "beach" or "beach" in name:
        return "beach"

    if historic in {"castle", "fort", "fortification"} or "fort" in name:
        return "fort"

    if amenity == "place_of_worship" or "temple" in name or "church" in name or "cathedral" in name:
        return "temple"

    if natural == "waterfall" or "waterfall" in name:
        return "waterfall"

    if tourism == "museum" or "museum" in name:
        return "museum"

    if tourism == "marketplace" or "market" in name:
        return "market"

    if leisure == "park" or "park" in name:
        return "park"

    if natural == "water" or "lake" in name:
        return "lake"

    if historic == "monument" or "monument" in name:
        return "monument"

    if tourism == "attraction":
        return "attraction"

    if historic == "palace" or "palace" in name:
        return "palace"

    return "attraction"