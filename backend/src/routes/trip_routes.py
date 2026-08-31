from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel, Field
from typing import Optional

from src.controllers import route_controller
from src.utils.api_error import ApiError
from src.controllers import stay_controller
from src.controllers import itinerary_controller
from src.controllers import transport_controller
from src.controllers import poi_controller
from src.controllers import budget_controller
from typing import Optional
from src.controllers import rental_controller

router = APIRouter()


# ============================================================
# Request body models
# ============================================================

class PlaceItem(BaseModel):
    name: str
    coordinates: list[float] = Field(
        ...,
        min_length=2,
        max_length=2,
        description="[longitude, latitude]",
    )


class RouteRequest(BaseModel):
    places: list[PlaceItem] = Field(
        ...,
        min_length=2,
        description="At least 2 places",

    )
class StayRequest(BaseModel):
    places: list[PlaceItem]
    budget_pref: str = "moderate"   # budget, moderate, luxury
    num_days: int = 3
    num_people: int = 2

class StopItem(BaseModel):
    name: str
    category: str = "attraction"

class ItineraryRequest(BaseModel):
    places: list[StopItem]           # selected places
    pois: list[StopItem] = []       # extra POIs the user added
    num_days: int = 3
    stay_name: str = "the hotel"

class TransportRequest(BaseModel):
    origin: str                 # "Bangalore", "Delhi", "Hubli"
    dest_lat: float             # destination latitude
    dest_lng: float             # destination longitude
    destination_name: str = "destination"  # "Goa"


class StayInfo(BaseModel):
    name: str
    lat: float
    lng: float


class POIRequest(BaseModel):
    stay: StayInfo
    places: list[PlaceItem] = []
    destination: str = "India"

class BudgetStayInfo(BaseModel):
    name: str = "hotel"
    pricePerNight: int = 2000


class BudgetTransportInfo(BaseModel):
    mode: str = "train"
    price_range: str = "₹500-800"


class BudgetRentalInfo(BaseModel):
    name: str = "none"
    pricePerDay: int = 0


class BudgetRequest(BaseModel):
    destination: str = "Goa"
    num_days: int = 3
    num_people: int = 2
    budget_pref: str = "moderate"
    stay: Optional[BudgetStayInfo] = None
    transport: Optional[BudgetTransportInfo] = None
    rental: Optional[BudgetRentalInfo] = None
    places: list[str] = []


class RentalRequest(BaseModel):
    destination: str = "Goa"
    num_days: int = 3
    num_people: int = 2
    budget_pref: str = "moderate"


# ============================================================
# Routes
# ============================================================

@router.post("/route")
async def plan_route(
    body: RouteRequest,
    request: Request,
):
    """
    Plan optimal route between selected places.

    POST /api/trip/route

    Body:
    {
        "places": [
            {
                "name": "Baga Beach",
                "coordinates": [73.75, 15.55]
            },
            {
                "name": "Fort Aguada",
                "coordinates": [73.77, 15.49]
            }
        ]
    }
    """

    try:
        places = [
            place.model_dump()
            for place in body.places
        ]

        result = await route_controller.plan_route(
            places,
            request.app.state.http_client,
        )

        return {
            "success": True,
            "data": result,
        }

    except ApiError as e:
        raise HTTPException(
            status_code=e.status_code,
            detail=e.message,
        )

        
@router.post("/stays")
async def get_stays(body: StayRequest, request: Request):
    """
    Get ranked stay recommendations along the route.
    POST /api/trip/stays
    """
    try:
        places = [p.model_dump() for p in body.places]
        print("hello",places)
        stays = await stay_controller.get_stays(
            places, body.budget_pref, body.num_days, body.num_people,
            request.app.state.http_client,
        )
        return {"success": True, "data": stays}
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)

@router.post("/itinerary")
async def build_itinerary(body: ItineraryRequest):
    """
    Build a day-wise itinerary.
    POST /api/trip/itinerary
    """
    try:
        places = [p.model_dump() for p in body.places]
        pois = [p.model_dump() for p in body.pois]
        result = await itinerary_controller.build_itinerary(
            places, pois, body.num_days, body.stay_name
        )
        return {"success": True, "data": result}
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)


@router.post("/transport")
async def get_transport(body: TransportRequest, request: Request):
    """
    Get smart transport options based on distance.
    POST /api/trip/transport
    """
    try:
        result = await transport_controller.get_transport_options(
            body.origin, body.dest_lat, body.dest_lng,
            body.destination_name, request.app.state.http_client,
        )
        return {"success": True, "data": result}
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)


@router.post("/pois")
async def explore_pois(body: POIRequest, request: Request):
    """
    Discover nearby POIs around the selected stay.
    POST /api/trip/pois
    """
    try:
        stay = body.stay.model_dump()
        places = [p.model_dump() for p in body.places]
        result = await poi_controller.get_nearby_pois(
            stay, places, body.destination,
            request.app.state.http_client,
        )
        return {"success": True, "data": result}
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)


@router.post("/budget")
async def calculate_budget(body: BudgetRequest):
    """
    Calculate full trip budget breakdown.
    POST /api/trip/budget
    """
    try:
        result = await budget_controller.calculate_budget(
            body.destination, body.num_days, body.num_people, body.budget_pref,
            body.stay.model_dump() if body.stay else {},
            body.transport.model_dump() if body.transport else {},
            body.rental.model_dump() if body.rental else {},
            body.places,
        )
        return {"success": True, "data": result}
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)
        

@router.post("/rentals")
async def get_rentals(body: RentalRequest):
    """
    Get local vehicle rental options.
    POST /api/trip/rentals
    """
    try:
        result = await rental_controller.get_rentals(
            body.destination, body.num_days, body.num_people, body.budget_pref
        )
        return {"success": True, "data": result}
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)

