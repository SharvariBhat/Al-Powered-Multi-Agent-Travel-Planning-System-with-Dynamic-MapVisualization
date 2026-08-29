# Fetches tourist POIs from OpenStreetMap Overpass API
# for a given city bounding box.
# Searches multiple categories (beach, fort, temple, etc.)

import httpx

from src.config.logger import logger
from src.models.place_model import PlaceResult
from src.utils.api_error import ApiError


OVERPASS_URL = "https://overpass-api.de/api/interpreter"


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


async def get_places(
    bbox: str,
    http_client: httpx.AsyncClient
):
    """Fetch tourist places within a bounding box."""

    try:
        # bbox format from our API:
        # west,south,east,north
        west, south, east, north = map(
            float,
            bbox.split(",")
        )

        query = f"""
        [out:json][timeout:25];

        (
          node["tourism"](
            {south},{west},{north},{east}
          );

          way["tourism"](
            {south},{west},{north},{east}
          );

          relation["tourism"](
            {south},{west},{north},{east}
          );

          node["historic"](
            {south},{west},{north},{east}
          );

          way["historic"](
            {south},{west},{north},{east}
          );

          node["natural"="beach"](
            {south},{west},{north},{east}
          );

          way["natural"="beach"](
            {south},{west},{north},{east}
          );

          node["leisure"="park"](
            {south},{west},{north},{east}
          );

          way["leisure"="park"](
            {south},{west},{north},{east}
          );
        );

        out center tags;
        """

        response = await http_client.post(
            OVERPASS_URL,
            data=query,
            headers={
                "User-Agent": "TripCraft/1.0"
            },
        )

        response.raise_for_status()
        data = response.json()

    except (
        httpx.HTTPError,
        ValueError
    ) as e:
        logger.error(
            f"Overpass API failed: {e}"
        )
        raise ApiError(
            502,
            "Could not fetch tourist places"
        )

    results = []
    seen_ids = set()

    for element in data.get("elements", []):
        tags = element.get("tags", {})
        name = tags.get("name")

        # Skip places without names
        if not name:
            continue

        element_id = (
            f"{element.get('type', 'unknown')}"
            f"_{element.get('id', '')}"
        )

        if element_id in seen_ids:
            continue

        seen_ids.add(element_id)

        # Node coordinates
        if element.get("type") == "node":
            lat = element.get("lat")
            lon = element.get("lon")

        # Way/relation center coordinates
        else:
            center = element.get("center", {})
            lat = center.get("lat")
            lon = center.get("lon")

        if lat is None or lon is None:
            continue

        category = _guess_category(tags)

        address_parts = []

        for key in [
            "addr:street",
            "addr:city",
            "addr:state",
        ]:
            if tags.get(key):
                address_parts.append(tags[key])

        address = (
            ", ".join(address_parts)
            if address_parts
            else None
        )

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

    logger.info(
        f"Found {len(results)} places in bbox"
    )

    return results


async def search_place(
    query: str,
    bbox: str,
    http_client: httpx.AsyncClient
):
    """Search for a specific place within the city bbox."""

    try:
        west, south, east, north = map(
            float,
            bbox.split(",")
        )

        # Search names containing the query
        query_lower = query.lower()

        overpass_query = f"""
        [out:json][timeout:25];

        (
          node["name"~"{query_lower}",i](
            {south},{west},{north},{east}
          );

          way["name"~"{query_lower}",i](
            {south},{west},{north},{east}
          );

          relation["name"~"{query_lower}",i](
            {south},{west},{north},{east}
          );
        );

        out center tags;
        """

        response = await http_client.post(
            OVERPASS_URL,
            data=overpass_query,
            headers={
                "User-Agent": "TripCraft/1.0"
            },
        )

        response.raise_for_status()
        data = response.json()

    except (
        httpx.HTTPError,
        ValueError
    ) as e:
        logger.error(
            f"Overpass search failed: {e}"
        )
        raise ApiError(
            502,
            "Could not search for place"
        )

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

    if historic in {
        "castle",
        "fort",
        "fortification",
    } or "fort" in name:
        return "fort"

    if amenity == "place_of_worship" or "temple" in name:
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