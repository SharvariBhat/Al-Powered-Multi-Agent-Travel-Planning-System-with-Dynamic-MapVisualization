from pydantic import BaseModel


class StayDistance(BaseModel):
    place: str
    distance_km: float


class StayResult(BaseModel):
    name: str
    lat: float
    lng: float
    type: str
    address: str | None = None

    distances: list[StayDistance]

    average_distance_km: float
    min_distance_km: float
    max_distance_km: float

    centralityScore: float


class StaysResponse(BaseModel):
    stays: list[StayResult]
    count: int
