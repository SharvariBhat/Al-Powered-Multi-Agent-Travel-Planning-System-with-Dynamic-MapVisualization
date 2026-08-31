import math
import random

EARTH_RADIUS_KM = 6371.0

# Smallest search radius when all points coincide or only one point is given.
MIN_SEARCH_RADIUS_KM = 1.5

# Floating-point tolerance (km) for circle membership checks.
_CIRCLE_EPSILON_KM = 1e-6

# Treat lat/lng pairs closer than this as duplicates.
_DEDUP_EPSILON_DEG = 1e-6


def haversine_distance_km(
    lat1,
    lng1,
    lat2,
    lng2,
):
    """
    Great-circle distance between two lat/lng points (km).

    a = sin²(Δφ/2) + cos(φ1)·cos(φ2)·sin²(Δλ/2)
    c = 2·atan2(√a, √(1−a))
    d = R·c
    """

    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lng2 - lng1)

    a = (
        math.sin(delta_phi / 2) ** 2
        + math.cos(phi1)
        * math.cos(phi2)
        * math.sin(delta_lambda / 2) ** 2
    )

    c = 2 * math.atan2(
        math.sqrt(a),
        math.sqrt(1 - a),
    )

    return EARTH_RADIUS_KM * c


def _dedupe_points(points):
    """Remove identical/near-identical (lat, lng) pairs."""
    unique = []

    for point in points:
        lat, lng = point
        is_duplicate = False

        for existing_lat, existing_lng in unique:
            if (
                abs(lat - existing_lat) < _DEDUP_EPSILON_DEG
                and abs(lng - existing_lng) < _DEDUP_EPSILON_DEG
            ):
                is_duplicate = True
                break

        if not is_duplicate:
            unique.append((lat, lng))

    return unique


def _circle_from_2_points(p1, p2):
    """
    Minimal circle defined by two points (diameter = their separation).

    center = midpoint(p1, p2)
    radius = haversine(p1, p2) / 2
    """
    lat1, lng1 = p1
    lat2, lng2 = p2

    center_lat = (lat1 + lat2) / 2
    center_lng = (lng1 + lng2) / 2
    radius_km = haversine_distance_km(lat1, lng1, lat2, lng2) / 2

    return center_lat, center_lng, radius_km


def _farthest_pair(points):
    """Return the two points with the greatest haversine separation."""
    best_pair = (points[0], points[1])
    best_dist = -1.0

    for i, p1 in enumerate(points):
        for p2 in points[i + 1:]:
            dist = haversine_distance_km(p1[0], p1[1], p2[0], p2[1])
            if dist > best_dist:
                best_dist = dist
                best_pair = (p1, p2)

    return best_pair


def _circle_from_3_points(p1, p2, p3):
    """
    Circumcircle through three points (planar approximation at city/state scale).

    Uses the standard determinant-based circumcenter formula with lng as x and
    lat as y. Radius is the haversine distance from that center to any vertex.
    Falls back to the 2-point circle of the farthest pair when collinear.
    """
    # Planar coordinates: x = longitude, y = latitude
    x1, y1 = p1[1], p1[0]
    x2, y2 = p2[1], p2[0]
    x3, y3 = p3[1], p3[0]

    determinant = 2 * (
        x1 * (y2 - y3)
        + x2 * (y3 - y1)
        + x3 * (y1 - y2)
    )

    if abs(determinant) < 1e-12:
        p_far_a, p_far_b = _farthest_pair([p1, p2, p3])
        return _circle_from_2_points(p_far_a, p_far_b)

    x1_sq_plus_y1_sq = x1 * x1 + y1 * y1
    x2_sq_plus_y2_sq = x2 * x2 + y2 * y2
    x3_sq_plus_y3_sq = x3 * x3 + y3 * y3

    center_lng = (
        x1_sq_plus_y1_sq * (y2 - y3)
        + x2_sq_plus_y2_sq * (y3 - y1)
        + x3_sq_plus_y3_sq * (y1 - y2)
    ) / determinant

    center_lat = (
        x1_sq_plus_y1_sq * (x3 - x2)
        + x2_sq_plus_y2_sq * (x1 - x3)
        + x3_sq_plus_y3_sq * (x2 - x1)
    ) / determinant

    # Use the max haversine distance so all three vertices are contained
    # (planar circumcenter can drift slightly on the sphere).
    radius_km = max(
        haversine_distance_km(center_lat, center_lng, p[0], p[1])
        for p in (p1, p2, p3)
    )

    return center_lat, center_lng, radius_km


def _circle_from_boundary(boundary):
    """Build the smallest circle that passes through every boundary point."""
    if len(boundary) == 0:
        return None
    if len(boundary) == 1:
        lat, lng = boundary[0]
        return lat, lng, 0.0
    if len(boundary) == 2:
        return _circle_from_2_points(boundary[0], boundary[1])
    return _circle_from_3_points(boundary[0], boundary[1], boundary[2])


def _is_in_circle(point, circle):
    """Return True when point lies inside circle (center + radius_km)."""
    if circle is None:
        return False

    center_lat, center_lng, radius_km = circle
    lat, lng = point

    dist_km = haversine_distance_km(lat, lng, center_lat, center_lng)
    return dist_km <= radius_km + _CIRCLE_EPSILON_KM


def _welzl_recursive(points, boundary):
    """
    Welzl's randomized incremental minimum enclosing circle (expected O(n)).

    Recursively peels points; when a point lies outside the current circle,
    it must lie on the boundary of the new minimal circle.
    """
    if not points or len(boundary) == 3:
        return _circle_from_boundary(boundary)

    point = points[-1]
    remaining = points[:-1]

    circle = _welzl_recursive(remaining, boundary)

    if _is_in_circle(point, circle):
        return circle

    return _welzl_recursive(remaining, boundary + [point])


def minimum_enclosing_circle(points):
    """
    Compute the minimum enclosing circle for a list of (lat, lng) points.

    Returns:
        (center_lat, center_lng, radius_km)

    Uses Welzl's algorithm with haversine distances. A minimum search radius
    is applied for single-point or degenerate (coincident) inputs.
    """
    if not points:
        raise ValueError("At least one point is required")

    unique_points = _dedupe_points(list(points))

    if len(unique_points) == 1:
        lat, lng = unique_points[0]
        return lat, lng, MIN_SEARCH_RADIUS_KM

    shuffled = unique_points[:]
    random.shuffle(shuffled)

    center_lat, center_lng, _ = _welzl_recursive(shuffled, [])

    # Recompute radius with haversine so every input point is guaranteed
    # inside the circle (planar circumcenter steps can drift on the sphere).
    radius_km = max(
        haversine_distance_km(center_lat, center_lng, lat, lng)
        for lat, lng in unique_points
    )

    if radius_km < MIN_SEARCH_RADIUS_KM:
        radius_km = MIN_SEARCH_RADIUS_KM

    return center_lat, center_lng, radius_km
