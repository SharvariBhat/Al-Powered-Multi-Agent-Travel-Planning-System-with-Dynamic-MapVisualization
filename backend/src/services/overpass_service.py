import httpx

from src.config.logger import logger


# ── Overpass mirrors — ordered by reliability ──
# Same list used by place_service so all OSM queries share the failover pool.
OVERPASS_ENDPOINTS = [
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]


async def _execute_overpass_query(query, http_client):
    """
    Execute an Overpass query with automatic failover across mirrors.

    Tries each endpoint in order; skips 429 (rate-limited) mirrors and
    returns the first successful JSON response with 'elements'.
    """
    headers = {
        "User-Agent": "TripCraft/1.0 (https://tripcraft.app; contact@tripcraft.app)",
        "Accept": "application/json",
    }

    last_err = None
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
                logger.warning(
                    f"Overpass mirror {endpoint} rate-limited (429), "
                    f"trying next mirror..."
                )
            else:
                logger.warning(
                    f"Overpass mirror {endpoint} returned "
                    f"status {response.status_code}"
                )

        except Exception as e:
            logger.warning(f"Overpass mirror {endpoint} failed: {e}")
            last_err = e

    logger.error(f"All Overpass mirrors failed. Last error: {last_err}")
    return {"elements": []}


async def find_hotels_near(
    lat,
    lng,
    radius_km,
    http_client,
):
    """
    Find real accommodation from OpenStreetMap.

    Searches nodes, ways and relations so hotels represented
    as buildings/areas are also included.  Uses multi-mirror
    failover to survive rate limits on any single endpoint.
    """

    radius_m = int(radius_km * 1000)

    query = f"""
    [out:json][timeout:30];

    (
        nwr["tourism"="hotel"]
            (around:{radius_m},{lat},{lng});

        nwr["tourism"="resort"]
            (around:{radius_m},{lat},{lng});

        nwr["tourism"="hostel"]
            (around:{radius_m},{lat},{lng});

        nwr["tourism"="guest_house"]
            (around:{radius_m},{lat},{lng});

        nwr["tourism"="motel"]
            (around:{radius_m},{lat},{lng});

        nwr["tourism"="apartment"]
            (around:{radius_m},{lat},{lng});
    );

    out center tags;
    """

    data = await _execute_overpass_query(query, http_client)

    hotels = []
    seen = set()

    for element in data.get("elements", []):

        tags = element.get("tags", {})

        name = tags.get("name")

        # Ignore unnamed accommodation
        if not name:
            continue

        # -----------------------------------------
        # Get coordinates
        # -----------------------------------------

        if element["type"] == "node":

            hotel_lat = element.get("lat")
            hotel_lng = element.get("lon")

        else:

            center = element.get("center", {})

            hotel_lat = center.get("lat")
            hotel_lng = center.get("lon")

        if hotel_lat is None or hotel_lng is None:
            continue

        # -----------------------------------------
        # Remove duplicates
        # -----------------------------------------

        key = (
            name.strip().lower(),
            round(hotel_lat, 5),
            round(hotel_lng, 5),
        )

        if key in seen:
            continue

        seen.add(key)

        hotels.append({
            "name": name.strip(),
            "lat": hotel_lat,
            "lng": hotel_lng,
            "type": tags.get("tourism", "hotel"),
            "stars": tags.get("stars"),
            "phone": tags.get("phone"),
            "website": tags.get("website"),
        })

    logger.info(
        f"Found {len(hotels)} accommodations "
        f"within {radius_km} km of "
        f"({lat}, {lng})"
    )

    return hotels


async def find_hotels_near_places(
    places,
    per_place_radius_km,
    http_client,
):
    """
    Find real accommodation near MULTIPLE places in a single Overpass query.

    Instead of searching from one center point (which clusters results),
    this builds a union query that searches around EACH selected place
    with a per-place radius.  Results are naturally spread along the
    entire route.

    Args:
        places: list of dicts with "coordinates": [lng, lat]
        per_place_radius_km: search radius around each place in km
        http_client: shared httpx client
    """

    radius_m = int(per_place_radius_km * 1000)

    # Build one `around` clause per place.
    # Using regex for tourism types keeps the query compact.
    tourism_regex = "hotel|resort|hostel|guest_house|motel|apartment"

    around_clauses = []
    for place in places:
        lng, lat = place["coordinates"]
        around_clauses.append(
            f'nwr["tourism"~"{tourism_regex}"]'
            f"(around:{radius_m},{lat},{lng});"
        )

    union_body = "\n        ".join(around_clauses)

    query = f"""
    [out:json][timeout:30];
    (
        {union_body}
    );
    out center tags;
    """

    data = await _execute_overpass_query(query, http_client)

    hotels = []
    seen = set()

    for element in data.get("elements", []):

        tags = element.get("tags", {})
        name = tags.get("name")

        if not name:
            continue

        if element["type"] == "node":
            hotel_lat = element.get("lat")
            hotel_lng = element.get("lon")
        else:
            center = element.get("center", {})
            hotel_lat = center.get("lat")
            hotel_lng = center.get("lon")

        if hotel_lat is None or hotel_lng is None:
            continue

        key = (
            name.strip().lower(),
            round(hotel_lat, 5),
            round(hotel_lng, 5),
        )

        if key in seen:
            continue

        seen.add(key)

        hotels.append({
            "name": name.strip(),
            "lat": hotel_lat,
            "lng": hotel_lng,
            "type": tags.get("tourism", "hotel"),
            "stars": tags.get("stars"),
            "phone": tags.get("phone"),
            "website": tags.get("website"),
        })

    logger.info(
        f"Found {len(hotels)} accommodations "
        f"across {len(places)} places "
        f"(radius {per_place_radius_km} km each)"
    )

    return hotels


async def find_pois_near(lat, lng, radius_km, http_client):
    """
    Find real points of interest from OpenStreetMap near a location.

    Searches for restaurants, cafes, temples, markets, viewpoints,
    beaches, parks, museums, and attractions. Returns real coordinates
    that are guaranteed to be on the map.
    """
    radius_m = int(radius_km * 1000)

    query = f"""
    [out:json][timeout:30];
    (
        nwr["tourism"="attraction"]
            (around:{radius_m},{lat},{lng});
        nwr["tourism"="viewpoint"]
            (around:{radius_m},{lat},{lng});
        nwr["tourism"="museum"]
            (around:{radius_m},{lat},{lng});
        nwr["amenity"="restaurant"]
            (around:{radius_m},{lat},{lng});
        nwr["amenity"="cafe"]
            (around:{radius_m},{lat},{lng});
        nwr["amenity"="place_of_worship"]
            (around:{radius_m},{lat},{lng});
        nwr["shop"="mall"]
            (around:{radius_m},{lat},{lng});
        nwr["shop"="marketplace"]
            (around:{radius_m},{lat},{lng});
        nwr["leisure"="park"]
            (around:{radius_m},{lat},{lng});
        nwr["leisure"="garden"]
            (around:{radius_m},{lat},{lng});
        nwr["natural"="beach"]
            (around:{radius_m},{lat},{lng});
        nwr["historic"]
            (around:{radius_m},{lat},{lng});
    );
    out center tags;
    """

    data = await _execute_overpass_query(query, http_client)

    # Map OSM tags to our category system
    def _classify(tags):
        if tags.get("natural") == "beach":
            return "beach"
        if tags.get("amenity") == "restaurant":
            return "food"
        if tags.get("amenity") == "cafe":
            return "cafe"
        if tags.get("amenity") == "place_of_worship":
            return "temple"
        if tags.get("shop") in ("mall", "marketplace"):
            return "market"
        if tags.get("tourism") == "museum":
            return "museum"
        if tags.get("tourism") == "viewpoint":
            return "nature"
        if tags.get("leisure") in ("park", "garden"):
            return "park"
        if tags.get("historic"):
            return "attraction"
        return "attraction"

    pois = []
    seen = set()

    for element in data.get("elements", []):
        tags = element.get("tags", {})
        name = tags.get("name")

        if not name:
            continue

        # Get coordinates
        if element["type"] == "node":
            poi_lat = element.get("lat")
            poi_lng = element.get("lon")
        else:
            center = element.get("center", {})
            poi_lat = center.get("lat")
            poi_lng = center.get("lon")

        if poi_lat is None or poi_lng is None:
            continue

        # Dedup
        key = (name.strip().lower(), round(poi_lat, 5), round(poi_lng, 5))
        if key in seen:
            continue
        seen.add(key)

        category = _classify(tags)

        pois.append({
            "name": name.strip(),
            "lat": poi_lat,
            "lng": poi_lng,
            "category": category,
            "description": tags.get("description", ""),
            "opening_hours": tags.get("opening_hours", ""),
            "website": tags.get("website", ""),
            "cuisine": tags.get("cuisine", ""),
        })

    logger.info(
        f"Found {len(pois)} POIs within {radius_km} km of ({lat}, {lng})"
    )

    return pois