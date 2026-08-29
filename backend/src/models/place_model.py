# Shape of a tourist place
# Data comes from OpenStreetMap

from pydantic import BaseModel


class PlaceResult(BaseModel):
    id: str                     # Unique ID from OpenStreetMap
    name: str                   # "Baga Beach"
    category: str               # "beach", "fort", "temple"
    coordinates: list[float]    # [longitude, latitude]
    address: str | None = None  # Full address


class PlacesResponse(BaseModel):
    bbox: str
    results: list[PlaceResult]
    count: int