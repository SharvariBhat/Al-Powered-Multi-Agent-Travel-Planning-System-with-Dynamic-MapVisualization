import asyncio

from src.services import stay_service, overpass_service
from src.utils.api_error import ApiError
from src.utils.geo import haversine_distance_km, minimum_enclosing_circle
from src.config.logger import logger


# Per-place search radius in km.
# Each selected place gets its own search bubble — stays are found
# around EVERY waypoint, not just the geographic center.
_PER_PLACE_RADIUS_KM = 30


def _calculate_bounding_circle(places):
    """
    Calculate the minimum enclosing circle (MEC) for all selected places.

    Uses Welzl's algorithm so the search area tightly wraps every waypoint,
    then applies a 10% radius buffer for floating-point safety at the edge.

    Returns:
        center_lat, center_lng, radius_km
    """
    points = [
        (place["coordinates"][1], place["coordinates"][0])
        for place in places
    ]

    center_lat, center_lng, radius_km = minimum_enclosing_circle(points)
    radius_km *= 1.1

    return center_lat, center_lng, radius_km


def _normalize_hotel(hotel):
    """
    Ensure a hotel dict from Overpass has every field the downstream
    pipeline expects.
    """
    return {
        "name": hotel["name"],
        "lat": hotel["lat"],
        "lng": hotel["lng"],
        "type": hotel.get("type", "hotel"),
        "price_per_night_inr": hotel.get("price_per_night_inr", 2500),
        "rating": min(5.0, max(1.0, float(hotel.get("rating", 4.0)))),
        "address": hotel.get("address", ""),
        "reason": hotel.get("reason", "Real accommodation from OpenStreetMap"),
    }


def _is_near_any_place(hotel, places, max_distance_km):
    """
    Check if a hotel is within max_distance_km of ANY selected place.
    """
    for place in places:
        lng, lat = place["coordinates"]
        dist = haversine_distance_km(
            hotel["lat"], hotel["lng"], lat, lng,
        )
        if dist <= max_distance_km:
            return True
    return False


async def _fetch_overpass_spread(places, per_place_radius_km, http_client):
    """
    Query Overpass for OSM hotels around ALL selected places in one query.
    Returns normalized list (never raises).
    """
    try:
        raw = await overpass_service.find_hotels_near_places(
            places, per_place_radius_km, http_client,
        )
        return [_normalize_hotel(h) for h in raw]
    except Exception as e:
        logger.warning(f"Overpass multi-place query failed: {e}")
        return []


async def get_stays(
    places,
    budget_pref="moderate",
    num_days=3,
    num_people=2,
    http_client=None,
):
    """
    Find and rank real accommodation around ALL selected places using OpenStreetMap Overpass.

    Flow:
    1. Calculate per-place search radius.
    2. Query Overpass around ALL places.
    3. Validate coordinates — reject stays not near any selected place.
    4. Deduplicate returned stays (fuzzy name + proximity).
    5. Calculate exact Haversine distances to every selected POI.
    6. Calculate deterministic Centrality Score (0-100).
    7. Balanced selection — guarantee coverage near EACH place.
    8. Rank and return the top stays.
    """

    if not places or len(places) < 2:
        raise ApiError(
            400,
            "Need at least 2 places to find optimal stays"
        )

    # ── Step 1: Determine per-place search radius ──
    center_lat, center_lng, mec_radius_km = _calculate_bounding_circle(places)
    per_place_radius = max(_PER_PLACE_RADIUS_KM, mec_radius_km * 0.5)

    logger.info(
        f"Searching stays around {len(places)} places "
        f"(per-place radius: {per_place_radius:.1f} km, "
        f"MEC radius: {mec_radius_km:.1f} km)"
    )

    # ── Step 2: Query Overpass around ALL places ──
    hotels = []
    if http_client is not None:
        hotels = await _fetch_overpass_spread(
            places, per_place_radius, http_client,
        )

    logger.info(f"Real data from OpenStreetMap: {len(hotels)} hotels found")

    if not hotels:
        raise ApiError(
            404,
            "No suitable accommodations found for the given places on OpenStreetMap"
        )

    # ── Step 3: Validate — reject stays not near ANY selected place ──
    valid_hotels = []
    for hotel in hotels:
        if _is_near_any_place(hotel, places, per_place_radius):
            valid_hotels.append(hotel)
        else:
            logger.warning(
                f"Rejected '{hotel['name']}' — "
                f"not within {per_place_radius:.1f} km of any place"
            )

    if not valid_hotels:
        raise ApiError(
            404,
            "All recommended stays were outside your trip area. Please try again."
        )

    logger.info(
        f"Geo-validated: {len(valid_hotels)}/{len(hotels)} stays near places"
    )

    # ── Step 4: Remove duplicate accommodations ──
    valid_hotels = stay_service.deduplicate_hotels(valid_hotels)
    logger.info(f"After dedup: {len(valid_hotels)} unique stays")

    # ── Step 5: Quick ranking pass for the list view ──
    # Do not trigger OSRM route calls for every stay before displaying results.
    # Real road-distance checks are deferred until the user opens a specific stay.
    processed = []

    for hotel in valid_hotels:
        distance_data = stay_service.estimate_stay_distances(hotel, places)

        score = stay_service.calculate_centrality_score(
            distance_data["average_distance_km"],
            distance_data["max_distance_km"],
        )

        processed.append({
            **hotel,
            **distance_data,
            "centralityScore": score,
        })

    # ── Step 6: Balanced selection — guarantee coverage near EACH place ──
    selected_stays = []
    selected_names = set()

    for place in places:
        # Find the closest stay to this specific place
        nearest = min(
            processed,
            key=lambda h: next(
                (d["distance_km"] for d in h["distances"] if d["place"] == place["name"]),
                9999
            )
        )
        if nearest["name"] not in selected_names:
            selected_stays.append(nearest)
            selected_names.add(nearest["name"])

    # Fill remaining slots up to 25 with highest centrality/best overall stays
    remaining = [h for h in processed if h["name"] not in selected_names]
    remaining.sort(
        key=lambda h: (
            -h["centralityScore"],
            h["average_distance_km"],
        )
    )

    top = (selected_stays + remaining)[:25]

    logger.info(
        f"Returning {len(top)} stays with balanced place coverage from OpenStreetMap. "
        f"Scores: {[h['centralityScore'] for h in top]}, "
        f"Avg dist: {[h['average_distance_km'] for h in top]}"
    )
    return top