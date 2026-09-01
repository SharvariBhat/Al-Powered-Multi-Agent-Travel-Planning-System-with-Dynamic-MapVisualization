from src.utils.geo import haversine_distance_km
from src.utils.api_error import ApiError

import re


async def calculate_stay_distances(hotel, places, http_client=None):
    """
    Calculate realistic driving distance from one hotel to every selected place.
    Uses OSRM road routing when available, and falls back to straight-line distance
    only if the routing request fails.
    """

    distances = []
    values = []

    for place in places:
        lng, lat = place["coordinates"]

        distance = None

        if http_client is not None:
            try:
                from src.services import osrm_service

                route = await osrm_service.get_road_route(
                    [
                        [hotel["lng"], hotel["lat"]],
                        [lng, lat],
                    ],
                    http_client,
                )
                distance = route["total_distance_km"]
            except Exception:
                distance = haversine_distance_km(
                    hotel["lat"],
                    hotel["lng"],
                    lat,
                    lng,
                )
        else:
            distance = haversine_distance_km(
                hotel["lat"],
                hotel["lng"],
                lat,
                lng,
            )

        distance = round(float(distance), 2)
        values.append(distance)
        distances.append(
            {
                "place": place["name"],
                "distance_km": distance,
            }
        )

    return {
        "distances": distances,
        "average_distance_km": round(sum(values) / len(values), 2),
        "max_distance_km": round(max(values), 2),
        "min_distance_km": round(min(values), 2),
    }


def estimate_stay_distances(hotel, places):
    """
    Fast, lightweight distance summary for ranking stays in the initial list view.
    This avoids expensive OSRM requests for every hotel before the user sees results.
    """
    distances = []
    values = []

    for place in places:
        lng, lat = place["coordinates"]
        distance = haversine_distance_km(
            hotel["lat"],
            hotel["lng"],
            lat,
            lng,
        )
        distance = round(float(distance), 2)
        values.append(distance)
        distances.append(
            {
                "place": place["name"],
                "distance_km": distance,
            }
        )

    return {
        "distances": distances,
        "average_distance_km": round(sum(values) / len(values), 2),
        "max_distance_km": round(max(values), 2),
        "min_distance_km": round(min(values), 2),
    }


def calculate_centrality_score(
    average_distance_km,
    max_distance_km,
):
    """
    Convert distance into a smooth, intuitive 0-100 score.
    Higher score means better strategic placement across all selected places.
    """
    # Smooth hyperbolic scaling:
    # 2 km avg  -> ~88
    # 10 km avg -> ~60
    # 20 km avg -> ~43
    # 50 km avg -> ~23
    base_score = 100.0 / (1.0 + (average_distance_km / 15.0))

    # Moderate penalty for extreme outlier distance
    penalty = min(20.0, max(0.0, (max_distance_km - 10.0) * 0.3))

    score = base_score - penalty
    return int(max(10, min(99, round(score))))


def _normalize_name(name):
    """
    Normalize hotel name for dedup comparison:
    lowercase, remove punctuation, collapse whitespace.
    """
    name = name.lower().strip()
    name = re.sub(r"[^a-z0-9\s]", "", name)
    name = re.sub(r"\s+", " ", name)
    return name


def deduplicate_hotels(hotels):
    """
    Remove duplicate hotels using fuzzy name matching AND proximity detection.
    Two hotels are considered duplicates if:
    1. Their normalized names match exactly, OR
    2. One name contains the other AND they are within 0.5 km of each other.
    """

    unique = []

    for hotel in hotels:
        norm_name = _normalize_name(hotel["name"])
        is_dup = False

        for existing in unique:
            existing_norm = _normalize_name(existing["name"])

            # Exact name match
            if norm_name == existing_norm:
                is_dup = True
                break

            # Fuzzy: one name is a substring of the other AND geographically close
            if (norm_name in existing_norm or existing_norm in norm_name):
                dist = haversine_distance_km(
                    hotel["lat"], hotel["lng"],
                    existing["lat"], existing["lng"],
                )
                if dist < 0.5:
                    is_dup = True
                    break

            # Pure proximity: different name but within 100m (same building, different listing)
            dist = haversine_distance_km(
                hotel["lat"], hotel["lng"],
                existing["lat"], existing["lng"],
            )
            if dist < 0.1:
                is_dup = True
                break

        if not is_dup:
            unique.append(hotel)

    return unique
