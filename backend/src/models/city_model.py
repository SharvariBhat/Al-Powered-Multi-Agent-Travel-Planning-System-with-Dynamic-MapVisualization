from pydantic import BaseModel


class CitySearchResult(BaseModel):
    """One matching destination."""

    place_name: str          # "Goa, India"
    center: list[float]      # [longitude, latitude]
    bbox: list[float] | None # [west, south, east, north]
    state: str | None        # "Goa"


class CitySearchResponse(BaseModel):
    """What the API returns."""

    query: str
    results: list[CitySearchResult]
    count: int