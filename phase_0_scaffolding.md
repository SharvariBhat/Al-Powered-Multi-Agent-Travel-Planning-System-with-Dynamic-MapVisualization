# TripCraft — Phase 0: Project Scaffolding

> **Goal:** Set up the entire project skeleton — 3 backend services + React frontend + environment config.
> After this phase you'll have a running Mapbox map centered on India and 3 healthy FastAPI services.

---

## Step 1: Create Folder Structure

Open a terminal in `C:\Users\sanke\Desktop\major project` and run:

```powershell
# Root
mkdir tripcraft
cd tripcraft

# Backend services
mkdir -p backend/city_service/app/models
mkdir -p backend/city_service/app/services
mkdir -p backend/city_service/app/controllers
mkdir -p backend/city_service/app/routes

mkdir -p backend/trip_service/app/models
mkdir -p backend/trip_service/app/services
mkdir -p backend/trip_service/app/controllers
mkdir -p backend/trip_service/app/routes
mkdir -p backend/trip_service/app/agents
mkdir -p backend/trip_service/app/graph
mkdir -p backend/trip_service/app/sockets

mkdir -p backend/media_service/app/models
mkdir -p backend/media_service/app/services
mkdir -p backend/media_service/app/controllers
mkdir -p backend/media_service/app/routes

# Frontend
mkdir -p frontend/public
mkdir -p frontend/src/assets
mkdir -p frontend/src/components/common
mkdir -p frontend/src/components/map
mkdir -p frontend/src/components/search
mkdir -p frontend/src/components/sidebar
mkdir -p frontend/src/components/itinerary
mkdir -p frontend/src/components/transport
mkdir -p frontend/src/components/budget
mkdir -p frontend/src/components/rental
mkdir -p frontend/src/hooks
mkdir -p frontend/src/services
mkdir -p frontend/src/store
mkdir -p frontend/src/utils

# Nginx
mkdir nginx
```

---

## Step 2: Environment Files

### `.env` (root of `tripcraft/`)

```env
# ============================================
# TripCraft Environment Variables
# ============================================

# Mapbox (required) — https://mapbox.com
MAPBOX_TOKEN=your_mapbox_token_here

# Groq AI (required from Phase 4) — https://console.groq.com
GROQ_API_KEY=your_groq_api_key_here

# OpenWeatherMap (required from Phase 12) — https://openweathermap.org
OPENWEATHER_KEY=your_openweather_key_here

# LangSmith (optional) — https://smith.langchain.com
LANGCHAIN_API_KEY=
LANGCHAIN_TRACING_V2=false
LANGCHAIN_PROJECT=tripcraft

# Service Ports
CITY_SERVICE_PORT=4001
TRIP_SERVICE_PORT=4002
MEDIA_SERVICE_PORT=4003

# CORS
FRONTEND_URL=http://localhost:5173
```

### `.env.example` (same file without real values — commit this to git)

```env
MAPBOX_TOKEN=
GROQ_API_KEY=
OPENWEATHER_KEY=
LANGCHAIN_API_KEY=
LANGCHAIN_TRACING_V2=false
LANGCHAIN_PROJECT=tripcraft
CITY_SERVICE_PORT=4001
TRIP_SERVICE_PORT=4002
MEDIA_SERVICE_PORT=4003
FRONTEND_URL=http://localhost:5173
```

### `.gitignore` (root of `tripcraft/`)

```gitignore
# Environment
.env
!.env.example

# Python
__pycache__/
*.pyc
*.pyo
.venv/
venv/
env/

# Node
node_modules/
dist/
.vite/

# IDE
.vscode/
.idea/

# OS
.DS_Store
Thumbs.db
```

---

## Step 3: Backend — city-service (Port 4001)

> Handles all Mapbox calls — destination search, place chips, in-city search.

---

### `backend/city_service/requirements.txt`

```txt
fastapi==0.115.0
uvicorn[standard]==0.30.6
pydantic==2.9.2
pydantic-settings==2.5.2
httpx==0.27.2
python-dotenv==1.0.1
```

---

### `backend/city_service/app/__init__.py`

```python
"""City Service — Handles all Mapbox geocoding and POI queries."""
```

---

### `backend/city_service/app/config.py`

```python
"""
Singleton configuration for city-service.

Uses pydantic-settings to load environment variables.
Only one instance is created across the entire service lifecycle.
"""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """City service configuration loaded from environment variables."""

    model_config = SettingsConfigDict(
        env_file="../../.env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Mapbox
    mapbox_token: str = ""

    # Server
    city_service_port: int = 4001

    # CORS
    frontend_url: str = "http://localhost:5173"

    # App metadata
    app_name: str = "TripCraft City Service"
    app_version: str = "1.0.0"
    debug: bool = False


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """
    Returns a cached singleton Settings instance.

    Using @lru_cache ensures only one Settings object is ever created,
    implementing the Singleton pattern.
    """
    return Settings()
```

---

### `backend/city_service/app/main.py`

```python
"""
FastAPI application factory for city-service.

Creates and configures the FastAPI app with:
- CORS middleware
- Lifespan management (startup/shutdown)
- Health check endpoint
- All city routes
"""

from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes.city_routes import router as city_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """
    Manages application lifespan — startup and shutdown events.

    Creates a shared httpx.AsyncClient on startup (connection pooling)
    and closes it on shutdown.
    """
    settings = get_settings()

    # Startup: create shared HTTP client
    app.state.http_client = httpx.AsyncClient(
        timeout=httpx.Timeout(10.0, connect=5.0),
        limits=httpx.Limits(max_connections=50, max_keepalive_connections=10),
    )

    print(f"✅ {settings.app_name} started on port {settings.city_service_port}")
    yield

    # Shutdown: close HTTP client
    await app.state.http_client.aclose()
    print(f"🛑 {settings.app_name} shut down")


def create_app() -> FastAPI:
    """Factory function that creates and configures the FastAPI application."""
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        docs_url="/api/city/docs",
        redoc_url="/api/city/redoc",
        lifespan=lifespan,
    )

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_url],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Routes
    app.include_router(city_router, prefix="/api/city", tags=["City"])

    # Health check
    @app.get("/api/city/health", tags=["Health"])
    async def health_check():
        return {"status": "healthy", "service": "city-service"}

    return app


app = create_app()
```

---

### `backend/city_service/app/models/__init__.py`

```python
"""Pydantic models for city-service."""
```

---

### `backend/city_service/app/models/city.py`

```python
"""
Pydantic models for city-service requests and responses.

These models define the data contracts for the city search and places APIs.
"""

from pydantic import BaseModel, Field


class CitySearchResult(BaseModel):
    """A single destination result from Mapbox Geocoding API."""

    place_name: str = Field(..., description="Full display name of the place")
    center: list[float] = Field(..., description="[longitude, latitude]")
    bbox: list[float] | None = Field(
        None, description="Bounding box [sw_lng, sw_lat, ne_lng, ne_lat]"
    )
    state: str | None = Field(None, description="State or region name")
    place_type: str = Field(..., description="Type: place, locality, etc.")


class CitySearchResponse(BaseModel):
    """Response wrapper for city search results."""

    query: str
    results: list[CitySearchResult]
    count: int


class PlaceResult(BaseModel):
    """A single tourist place/POI within a city."""

    id: str = Field(..., description="Unique identifier")
    name: str = Field(..., description="Place name")
    category: str = Field(
        ..., description="Category: beach, fort, temple, waterfall, market, etc."
    )
    coordinates: list[float] = Field(..., description="[longitude, latitude]")
    address: str | None = Field(None, description="Full address if available")


class PlacesResponse(BaseModel):
    """Response wrapper for places within a city."""

    bbox: str
    results: list[PlaceResult]
    count: int
```

---

### `backend/city_service/app/services/__init__.py`

```python
"""Service layer for city-service — contains all business logic."""
```

---

### `backend/city_service/app/services/mapbox_service.py`

```python
"""
Mapbox service — handles all external Mapbox API calls.

Implements the Service Layer pattern:
- All business logic lives here
- Controller only delegates, never contains logic
- Direct API communication isolated in this layer
"""

import httpx

from app.config import get_settings
from app.models.city import CitySearchResult, PlaceResult

# Mapbox API base URLs
GEOCODING_URL = "https://api.mapbox.com/geocoding/v5/mapbox.places"
# We'll use Mapbox search/geocoding for POIs as well


class MapboxService:
    """Service for all Mapbox Geocoding and POI operations."""

    def __init__(self, http_client: httpx.AsyncClient):
        self._client = http_client
        self._settings = get_settings()

    async def search_destinations(self, query: str) -> list[CitySearchResult]:
        """
        Search for Indian destinations matching the query.

        Uses Mapbox Geocoding API with:
        - country=in (India only)
        - types=place,locality,district (cities and towns)
        - limit=5

        Args:
            query: User's search text (e.g., "Goa", "Manali")

        Returns:
            List of matching destinations with name, center, bbox, state
        """
        url = f"{GEOCODING_URL}/{query}.json"
        params = {
            "access_token": self._settings.mapbox_token,
            "country": "in",
            "types": "place,locality,district",
            "limit": 5,
            "language": "en",
        }

        response = await self._client.get(url, params=params)
        response.raise_for_status()
        data = response.json()

        results = []
        for feature in data.get("features", []):
            # Extract state from context
            state = None
            for ctx in feature.get("context", []):
                if ctx.get("id", "").startswith("region"):
                    state = ctx.get("text")
                    break

            results.append(
                CitySearchResult(
                    place_name=feature["place_name"],
                    center=feature["center"],
                    bbox=feature.get("bbox"),
                    state=state,
                    place_type=feature["place_type"][0],
                )
            )

        return results

    async def get_places_in_bbox(self, bbox: str) -> list[PlaceResult]:
        """
        Fetch tourist POIs within a bounding box.

        Uses Mapbox Geocoding API to search for tourism-related
        places within the given bounding box.

        Args:
            bbox: Comma-separated bounding box "sw_lng,sw_lat,ne_lng,ne_lat"

        Returns:
            List of tourist places with name, category, coordinates
        """
        # Tourism-related search terms to query
        search_terms = [
            "beach", "fort", "temple", "waterfall", "market",
            "museum", "park", "lake", "monument", "palace",
        ]

        all_places: list[PlaceResult] = []
        seen_ids: set[str] = set()

        for term in search_terms:
            url = f"{GEOCODING_URL}/{term}.json"
            params = {
                "access_token": self._settings.mapbox_token,
                "bbox": bbox,
                "types": "poi",
                "limit": 5,
                "language": "en",
            }

            try:
                response = await self._client.get(url, params=params)
                response.raise_for_status()
                data = response.json()

                for feature in data.get("features", []):
                    fid = feature.get("id", "")
                    if fid in seen_ids:
                        continue
                    seen_ids.add(fid)

                    # Determine category from the search term or feature properties
                    category = self._categorize_place(feature, term)

                    all_places.append(
                        PlaceResult(
                            id=fid,
                            name=feature.get("text", "Unknown"),
                            category=category,
                            coordinates=feature["center"],
                            address=feature.get("place_name"),
                        )
                    )
            except httpx.HTTPError:
                # Skip failed queries, continue with others
                continue

        return all_places

    async def search_place_in_bbox(
        self, query: str, bbox: str
    ) -> list[PlaceResult]:
        """
        Search for a specific place within a city bounding box.

        Args:
            query: Specific place name (e.g., "Baga Beach")
            bbox: City bounding box

        Returns:
            List of matching places
        """
        url = f"{GEOCODING_URL}/{query}.json"
        params = {
            "access_token": self._settings.mapbox_token,
            "bbox": bbox,
            "types": "poi,place,locality",
            "limit": 5,
            "language": "en",
        }

        response = await self._client.get(url, params=params)
        response.raise_for_status()
        data = response.json()

        results = []
        for feature in data.get("features", []):
            category = self._categorize_place(feature, query.lower())
            results.append(
                PlaceResult(
                    id=feature.get("id", ""),
                    name=feature.get("text", "Unknown"),
                    category=category,
                    coordinates=feature["center"],
                    address=feature.get("place_name"),
                )
            )

        return results

    @staticmethod
    def _categorize_place(feature: dict, search_term: str) -> str:
        """
        Determine the category of a place from its properties.

        Falls back to the search term if no category can be inferred.
        """
        properties = feature.get("properties", {})
        category_val = properties.get("category", "")

        category_map = {
            "beach": "beach",
            "fort": "fort",
            "temple": "temple",
            "church": "temple",
            "mosque": "temple",
            "waterfall": "waterfall",
            "market": "market",
            "museum": "museum",
            "park": "park",
            "garden": "park",
            "lake": "lake",
            "monument": "monument",
            "palace": "palace",
            "restaurant": "food",
            "cafe": "food",
        }

        # Check properties category
        if category_val:
            for key, mapped in category_map.items():
                if key in category_val.lower():
                    return mapped

        # Fallback to search term
        for key, mapped in category_map.items():
            if key in search_term:
                return mapped

        return "attraction"
```

---

### `backend/city_service/app/controllers/__init__.py`

```python
"""Controllers for city-service — delegates to service layer."""
```

---

### `backend/city_service/app/controllers/city_controller.py`

```python
"""
City controller — thin delegation layer.

Follows MVC pattern:
- Validates input
- Delegates to service layer
- Returns formatted response
- NEVER contains business logic
"""

import httpx

from app.models.city import CitySearchResponse, PlacesResponse
from app.services.mapbox_service import MapboxService


class CityController:
    """Controller for all city-related endpoints."""

    def __init__(self, http_client: httpx.AsyncClient):
        self._service = MapboxService(http_client)

    async def search_destinations(self, query: str) -> CitySearchResponse:
        """
        Handle destination search request.

        Args:
            query: Search text, must be >= 2 characters

        Returns:
            CitySearchResponse with matching destinations

        Raises:
            ValueError: If query is too short
        """
        if len(query.strip()) < 2:
            raise ValueError("Search query must be at least 2 characters")

        results = await self._service.search_destinations(query.strip())

        return CitySearchResponse(
            query=query,
            results=results,
            count=len(results),
        )

    async def get_places(self, bbox: str) -> PlacesResponse:
        """
        Handle places-in-city request.

        Args:
            bbox: Bounding box string "sw_lng,sw_lat,ne_lng,ne_lat"

        Returns:
            PlacesResponse with tourist places in the bbox
        """
        results = await self._service.get_places_in_bbox(bbox)

        return PlacesResponse(
            bbox=bbox,
            results=results,
            count=len(results),
        )

    async def search_place(self, query: str, bbox: str) -> PlacesResponse:
        """
        Handle specific place search within a city.

        Args:
            query: Place name to search
            bbox: City bounding box to constrain results

        Returns:
            PlacesResponse with matching places
        """
        if len(query.strip()) < 2:
            raise ValueError("Search query must be at least 2 characters")

        results = await self._service.search_place_in_bbox(query.strip(), bbox)

        return PlacesResponse(
            bbox=bbox,
            results=results,
            count=len(results),
        )
```

---

### `backend/city_service/app/routes/__init__.py`

```python
"""API routes for city-service."""
```

---

### `backend/city_service/app/routes/city_routes.py`

```python
"""
City API routes — FastAPI router definitions.

Uses Dependency Injection (FastAPI Depends) to inject
the HTTP client into controllers for loose coupling.
"""

from fastapi import APIRouter, Depends, HTTPException, Query, Request

from app.controllers.city_controller import CityController
from app.models.city import CitySearchResponse, PlacesResponse

router = APIRouter()


def get_controller(request: Request) -> CityController:
    """
    Dependency that creates a CityController with the shared HTTP client.

    Uses FastAPI's Depends() for dependency injection.
    """
    return CityController(request.app.state.http_client)


@router.get("/search", response_model=CitySearchResponse)
async def search_destinations(
    q: str = Query(..., min_length=2, description="Search query for Indian destinations"),
    controller: CityController = Depends(get_controller),
):
    """
    Search for Indian destinations.

    **Example:** `GET /api/city/search?q=goa`

    Returns matching cities/towns/localities with coordinates and bounding box.
    """
    try:
        return await controller.search_destinations(q)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Search failed: {str(e)}")


@router.get("/places", response_model=PlacesResponse)
async def get_places(
    bbox: str = Query(
        ...,
        description="Bounding box: sw_lng,sw_lat,ne_lng,ne_lat",
        examples=["73.5,14.5,74.5,15.7"],
    ),
    controller: CityController = Depends(get_controller),
):
    """
    Get tourist places within a city bounding box.

    **Example:** `GET /api/city/places?bbox=73.5,14.5,74.5,15.7`

    Returns beaches, forts, temples, waterfalls, markets, etc.
    """
    try:
        return await controller.get_places(bbox)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to fetch places: {str(e)}")


@router.get("/places/search", response_model=PlacesResponse)
async def search_place_in_city(
    q: str = Query(..., min_length=2, description="Place name to search"),
    bbox: str = Query(..., description="City bounding box"),
    controller: CityController = Depends(get_controller),
):
    """
    Search for a specific place within a city.

    **Example:** `GET /api/city/places/search?q=baga+beach&bbox=73.5,14.5,74.5,15.7`
    """
    try:
        return await controller.search_place(q, bbox)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Place search failed: {str(e)}")
```

---

## Step 4: Backend — trip-service (Port 4002)

> Handles AI agents, LangGraph pipeline, OSRM routing, and Socket.io streaming.

---

### `backend/trip_service/requirements.txt`

```txt
fastapi==0.115.0
uvicorn[standard]==0.30.6
pydantic==2.9.2
pydantic-settings==2.5.2
httpx==0.27.2
python-dotenv==1.0.1
python-socketio==5.11.4
langchain-groq==0.2.0
langgraph==0.2.28
langchain-core==0.3.10
```

---

### `backend/trip_service/app/__init__.py`

```python
"""Trip Service — Handles AI agents, routing, and trip planning."""
```

---

### `backend/trip_service/app/config.py`

```python
"""
Singleton configuration for trip-service.

Loads all environment variables needed for AI agents,
OSRM routing, and Socket.io connections.
"""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Trip service configuration."""

    model_config = SettingsConfigDict(
        env_file="../../.env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Mapbox (for static images and geocoding)
    mapbox_token: str = ""

    # Groq AI
    groq_api_key: str = ""

    # LangSmith (optional)
    langchain_api_key: str = ""
    langchain_tracing_v2: bool = False
    langchain_project: str = "tripcraft"

    # Server
    trip_service_port: int = 4002

    # CORS
    frontend_url: str = "http://localhost:5173"

    # External services
    osrm_base_url: str = "https://router.project-osrm.org"
    overpass_url: str = "https://overpass-api.de/api/interpreter"
    nominatim_url: str = "https://nominatim.openstreetmap.org"

    # App metadata
    app_name: str = "TripCraft Trip Service"
    app_version: str = "1.0.0"
    debug: bool = False

    # AI Model
    model_name: str = "llama-3.3-70b-versatile"
    model_temperature: float = 0.3


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Returns a cached singleton Settings instance."""
    return Settings()
```

---

### `backend/trip_service/app/main.py`

```python
"""
FastAPI application factory for trip-service.

Integrates:
- FastAPI REST endpoints
- Socket.io for real-time agent streaming
- Shared HTTP client for external API calls
"""

from contextlib import asynccontextmanager

import httpx
import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes.trip_routes import router as trip_router

# Create Socket.IO server
sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins="*",
    logger=False,
    engineio_logger=False,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Manages startup and shutdown — creates shared HTTP client."""
    settings = get_settings()

    app.state.http_client = httpx.AsyncClient(
        timeout=httpx.Timeout(30.0, connect=5.0),
        limits=httpx.Limits(max_connections=50, max_keepalive_connections=10),
    )

    print(f"✅ {settings.app_name} started on port {settings.trip_service_port}")
    yield

    await app.state.http_client.aclose()
    print(f"🛑 {settings.app_name} shut down")


def create_app() -> FastAPI:
    """Factory function that creates the FastAPI + Socket.IO application."""
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        docs_url="/api/trip/docs",
        redoc_url="/api/trip/redoc",
        lifespan=lifespan,
    )

    # CORS
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_url],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Routes
    app.include_router(trip_router, prefix="/api/trip", tags=["Trip"])

    # Health check
    @app.get("/api/trip/health", tags=["Health"])
    async def health_check():
        return {"status": "healthy", "service": "trip-service"}

    return app


# Create FastAPI app
fastapi_app = create_app()

# Wrap with Socket.IO ASGI app
# This allows both HTTP and WebSocket on the same port
app = socketio.ASGIApp(sio, other_app=fastapi_app)


# ── Socket.IO event handlers ──────────────────────────────

@sio.event
async def connect(sid, environ):
    """Client connected."""
    print(f"🔌 Client connected: {sid}")


@sio.event
async def disconnect(sid):
    """Client disconnected."""
    print(f"🔌 Client disconnected: {sid}")


@sio.event
async def planTrip(sid, data):
    """
    Main event handler — triggers the full agent pipeline.

    Receives trip planning parameters and streams results
    back to the client as each agent completes.

    This will be fully implemented in Phase 11.
    """
    print(f"📋 Plan trip request from {sid}: {data}")

    # Placeholder — will be replaced with LangGraph pipeline
    await sio.emit(
        "agentUpdate",
        {
            "agent": "system",
            "status": "received",
            "message": "Trip planning pipeline not yet implemented. Coming in Phase 11.",
        },
        room=sid,
    )
```

---

### `backend/trip_service/app/models/__init__.py`

```python
"""Pydantic models for trip-service."""
```

---

### `backend/trip_service/app/models/trip.py`

```python
"""
Trip-related Pydantic models.

Defines data contracts for trip planning requests and responses.
"""

from pydantic import BaseModel, Field


class TripPlanRequest(BaseModel):
    """Request body for the full trip planning pipeline."""

    places: list[dict] = Field(
        ..., description="Selected places with name and coordinates"
    )
    origin: str = Field(..., description="Origin city name")
    days: int = Field(..., ge=1, le=14, description="Number of trip days")
    people: int = Field(..., ge=1, le=20, description="Number of travelers")
    budget_pref: str = Field(
        ..., description="Budget preference: budget, moderate, luxury"
    )
    city_bbox: str = Field(..., description="Destination city bounding box")


class RouteRequest(BaseModel):
    """Request for route calculation between places."""

    places: list[dict] = Field(
        ..., description="Ordered places with coordinates"
    )
    bbox: str = Field(..., description="City bounding box")


class RouteSegment(BaseModel):
    """A segment of the route between two places."""

    from_place: str
    to_place: str
    distance_km: float
    duration_minutes: float


class RouteResponse(BaseModel):
    """Response containing the full route with GeoJSON."""

    optimal_order: list[dict]
    segments: list[RouteSegment]
    total_distance_km: float
    total_duration_minutes: float
    geojson: dict = Field(..., description="GeoJSON LineString for map rendering")
```

---

### `backend/trip_service/app/models/agent.py`

```python
"""
Agent-related Pydantic models.

Defines the data structures for agent inputs, outputs,
and the shared state passed through the LangGraph pipeline.
"""

from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class BudgetPreference(str, Enum):
    """Budget tier for the trip."""
    BUDGET = "budget"
    MODERATE = "moderate"
    LUXURY = "luxury"


class AgentStatus(str, Enum):
    """Status of an individual agent execution."""
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class AgentResult(BaseModel):
    """Standard result wrapper from any agent."""

    agent_name: str
    status: AgentStatus
    data: Any = None
    error: str | None = None
    execution_time_ms: int = 0


class TripState(BaseModel):
    """
    Shared state passed through the LangGraph pipeline.

    Each agent reads from and writes to this state.
    This is the central data structure for the entire trip plan.
    """

    # Input fields (set by the user)
    selected_places: list[dict] = Field(default_factory=list)
    origin_city: str = ""
    num_days: int = 1
    num_people: int = 1
    budget_pref: BudgetPreference = BudgetPreference.MODERATE
    city_bbox: str = ""

    # Agent output fields (populated as agents complete)
    optimal_route: list[dict] = Field(default_factory=list)
    route_geojson: dict = Field(default_factory=dict)
    route_segments: list[dict] = Field(default_factory=list)
    total_distance_km: float = 0.0

    recommended_stays: list[dict] = Field(default_factory=list)
    selected_stay: dict = Field(default_factory=dict)

    nearby_pois: list[dict] = Field(default_factory=list)

    itinerary: list[dict] = Field(default_factory=list)

    transport_options: list[dict] = Field(default_factory=list)
    origin_distance_km: float = 0.0

    rental_options: list[dict] = Field(default_factory=list)

    budget_breakdown: dict = Field(default_factory=dict)
    total_cost: float = 0.0
    per_person_cost: float = 0.0

    # Tracking
    completed_agents: list[str] = Field(default_factory=list)
    errors: list[dict] = Field(default_factory=list)
```

---

### `backend/trip_service/app/agents/__init__.py`

```python
"""AI agents for trip planning — powered by Groq + LLaMA 3.3 70B."""
```

---

### `backend/trip_service/app/agents/base_agent.py`

```python
"""
Base Agent — Template Method Pattern.

Defines a common execution skeleton that all 7 agents override.
The execute() method is final — it handles:
1. Building the prompt
2. Calling the LLM
3. Parsing the response
4. Error handling and timing

Subclasses implement:
- build_prompt(state) → str
- parse_response(raw_response, state) → dict
- agent_name property
"""

import json
import time
from abc import ABC, abstractmethod
from typing import Any

from langchain_core.messages import HumanMessage
from langchain_groq import ChatGroq

from app.config import get_settings


class BaseAgent(ABC):
    """
    Abstract base class for all TripCraft AI agents.

    Implements the Template Method pattern:
    - execute() is the template method (don't override)
    - build_prompt() and parse_response() are the hooks (must override)
    """

    def __init__(self, llm: ChatGroq | None = None):
        """
        Initialize agent with optional LLM instance.

        If no LLM is provided, creates one from settings.
        """
        if llm is None:
            settings = get_settings()
            self._llm = ChatGroq(
                api_key=settings.groq_api_key,
                model_name=settings.model_name,
                temperature=settings.model_temperature,
            )
        else:
            self._llm = llm

    @property
    @abstractmethod
    def agent_name(self) -> str:
        """Unique name of this agent. Used for logging and state tracking."""
        ...

    @abstractmethod
    def build_prompt(self, state: dict) -> str:
        """
        Build the LLM prompt from the current trip state.

        Args:
            state: Current TripState as a dictionary

        Returns:
            Complete prompt string to send to the LLM
        """
        ...

    @abstractmethod
    def parse_response(self, raw_response: str, state: dict) -> dict:
        """
        Parse the LLM's raw text response into structured data.

        Args:
            raw_response: Raw text from the LLM
            state: Current TripState for context

        Returns:
            Dictionary of fields to merge into TripState
        """
        ...

    async def execute(self, state: dict) -> dict:
        """
        Template method — executes the full agent pipeline.

        DO NOT override this method. It handles:
        1. Prompt building
        2. LLM invocation
        3. Response parsing
        4. Error handling
        5. Execution timing

        Args:
            state: Current TripState as a dictionary

        Returns:
            Updated state dictionary with agent results merged in
        """
        start_time = time.time()

        try:
            # Step 1: Build prompt
            prompt = self.build_prompt(state)

            # Step 2: Call LLM
            messages = [HumanMessage(content=prompt)]
            response = await self._llm.ainvoke(messages)
            raw_text = response.content

            # Step 3: Parse response
            updates = self.parse_response(raw_text, state)

            # Step 4: Merge updates into state
            state.update(updates)
            state.setdefault("completed_agents", []).append(self.agent_name)

            elapsed_ms = int((time.time() - start_time) * 1000)
            print(f"✅ {self.agent_name} completed in {elapsed_ms}ms")

            return state

        except Exception as e:
            elapsed_ms = int((time.time() - start_time) * 1000)
            print(f"❌ {self.agent_name} failed in {elapsed_ms}ms: {str(e)}")

            state.setdefault("errors", []).append(
                {
                    "agent": self.agent_name,
                    "error": str(e),
                    "elapsed_ms": elapsed_ms,
                }
            )
            return state

    @staticmethod
    def _extract_json(text: str) -> Any:
        """
        Utility to extract JSON from LLM response.

        Handles cases where the LLM wraps JSON in markdown code blocks.
        """
        # Remove markdown code block wrapper if present
        text = text.strip()
        if text.startswith("```json"):
            text = text[7:]
        elif text.startswith("```"):
            text = text[3:]
        if text.endswith("```"):
            text = text[:-3]

        return json.loads(text.strip())
```

---

### `backend/trip_service/app/agents/agent_factory.py`

```python
"""
Agent Factory — Factory Pattern.

Centralizes agent and LLM instantiation.
Swapping Groq for any other LLM requires changing ONE line here.
"""

from langchain_groq import ChatGroq

from app.agents.base_agent import BaseAgent
from app.config import get_settings


class AgentFactory:
    """
    Factory for creating agent instances and LLM clients.

    All agent creation goes through this factory to ensure:
    - Consistent LLM configuration
    - Single place to swap LLM providers
    - Shared LLM instance across agents (optional)
    """

    _llm_instance: ChatGroq | None = None

    @classmethod
    def create_llm(cls, shared: bool = True) -> ChatGroq:
        """
        Create or return a shared ChatGroq LLM instance.

        Args:
            shared: If True, reuses a single LLM instance.
                    If False, creates a new one.

        Returns:
            ChatGroq instance configured from settings
        """
        if shared and cls._llm_instance is not None:
            return cls._llm_instance

        settings = get_settings()
        llm = ChatGroq(
            api_key=settings.groq_api_key,
            model_name=settings.model_name,
            temperature=settings.model_temperature,
        )

        if shared:
            cls._llm_instance = llm

        return llm

    @classmethod
    def create_agent(cls, agent_type: str) -> BaseAgent:
        """
        Create an agent instance by type name.

        Args:
            agent_type: One of:
                "route_planner", "stay_recommender", "poi_explorer",
                "itinerary_builder", "travel_route", "rental", "budget"

        Returns:
            Configured agent instance

        Raises:
            ValueError: If agent_type is not recognized
        """
        # Import here to avoid circular imports
        from app.agents.route_planner import RoutePlannerAgent
        from app.agents.stay_recommender import StayRecommenderAgent
        from app.agents.poi_explorer import POIExplorerAgent
        from app.agents.itinerary_builder import ItineraryBuilderAgent
        from app.agents.travel_route import TravelRouteAgent
        from app.agents.rental_agent import RentalAgent
        from app.agents.budget_agent import BudgetAgent

        agent_map = {
            "route_planner": RoutePlannerAgent,
            "stay_recommender": StayRecommenderAgent,
            "poi_explorer": POIExplorerAgent,
            "itinerary_builder": ItineraryBuilderAgent,
            "travel_route": TravelRouteAgent,
            "rental": RentalAgent,
            "budget": BudgetAgent,
        }

        agent_class = agent_map.get(agent_type)
        if agent_class is None:
            raise ValueError(
                f"Unknown agent type: '{agent_type}'. "
                f"Available: {list(agent_map.keys())}"
            )

        llm = cls.create_llm(shared=True)
        return agent_class(llm=llm)
```

---

### Agent stub files (one per agent — we'll fill these in their respective phases)

### `backend/trip_service/app/agents/route_planner.py`

```python
"""Route Planner Agent — finds optimal visit order. Implemented in Phase 4."""

from app.agents.base_agent import BaseAgent


class RoutePlannerAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "route_planner"

    def build_prompt(self, state: dict) -> str:
        raise NotImplementedError("Implemented in Phase 4")

    def parse_response(self, raw_response: str, state: dict) -> dict:
        raise NotImplementedError("Implemented in Phase 4")
```

### `backend/trip_service/app/agents/stay_recommender.py`

```python
"""Stay Recommender Agent — ranks stays by centrality. Implemented in Phase 5."""

from app.agents.base_agent import BaseAgent


class StayRecommenderAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "stay_recommender"

    def build_prompt(self, state: dict) -> str:
        raise NotImplementedError("Implemented in Phase 5")

    def parse_response(self, raw_response: str, state: dict) -> dict:
        raise NotImplementedError("Implemented in Phase 5")
```

### `backend/trip_service/app/agents/poi_explorer.py`

```python
"""POI Explorer Agent — finds nearby attractions. Implemented in Phase 6."""

from app.agents.base_agent import BaseAgent


class POIExplorerAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "poi_explorer"

    def build_prompt(self, state: dict) -> str:
        raise NotImplementedError("Implemented in Phase 6")

    def parse_response(self, raw_response: str, state: dict) -> dict:
        raise NotImplementedError("Implemented in Phase 6")
```

### `backend/trip_service/app/agents/itinerary_builder.py`

```python
"""Itinerary Builder Agent — organizes day-wise plan. Implemented in Phase 7."""

from app.agents.base_agent import BaseAgent


class ItineraryBuilderAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "itinerary_builder"

    def build_prompt(self, state: dict) -> str:
        raise NotImplementedError("Implemented in Phase 7")

    def parse_response(self, raw_response: str, state: dict) -> dict:
        raise NotImplementedError("Implemented in Phase 7")
```

### `backend/trip_service/app/agents/travel_route.py`

```python
"""Travel Route Agent — origin to destination transport. Implemented in Phase 8."""

from app.agents.base_agent import BaseAgent


class TravelRouteAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "travel_route"

    def build_prompt(self, state: dict) -> str:
        raise NotImplementedError("Implemented in Phase 8")

    def parse_response(self, raw_response: str, state: dict) -> dict:
        raise NotImplementedError("Implemented in Phase 8")
```

### `backend/trip_service/app/agents/rental_agent.py`

```python
"""Rental Agent — local vehicle rentals. Implemented in Phase 9."""

from app.agents.base_agent import BaseAgent


class RentalAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "rental"

    def build_prompt(self, state: dict) -> str:
        raise NotImplementedError("Implemented in Phase 9")

    def parse_response(self, raw_response: str, state: dict) -> dict:
        raise NotImplementedError("Implemented in Phase 9")
```

### `backend/trip_service/app/agents/budget_agent.py`

```python
"""Budget Agent — full trip cost breakdown. Implemented in Phase 10."""

from app.agents.base_agent import BaseAgent


class BudgetAgent(BaseAgent):
    @property
    def agent_name(self) -> str:
        return "budget"

    def build_prompt(self, state: dict) -> str:
        raise NotImplementedError("Implemented in Phase 10")

    def parse_response(self, raw_response: str, state: dict) -> dict:
        raise NotImplementedError("Implemented in Phase 10")
```

---

### `backend/trip_service/app/graph/__init__.py`

```python
"""LangGraph orchestrator — defines the agent execution graph."""
```

---

### `backend/trip_service/app/graph/orchestrator.py`

```python
"""
LangGraph Orchestrator — defines how agents execute.

The full graph will be built in Phase 11.
This is the Facade pattern entry point.
"""


class TripOrchestrator:
    """
    Orchestrates the 7-agent pipeline using LangGraph.

    Implements the Facade pattern — hides the entire graph complexity
    behind a single run() method.
    """

    async def run(self, state: dict) -> dict:
        """
        Execute the full trip planning pipeline.

        Args:
            state: Initial TripState dictionary

        Returns:
            Completed TripState with all agent results

        Note: Fully implemented in Phase 11.
        """
        raise NotImplementedError("Full pipeline implemented in Phase 11")
```

---

### `backend/trip_service/app/services/__init__.py`

```python
"""Service layer for trip-service."""
```

---

### `backend/trip_service/app/services/trip_service.py`

```python
"""
Trip Service — Facade pattern.

Hides the entire LangGraph complexity behind a single method.
Controllers call this, never the orchestrator directly.
"""

from app.graph.orchestrator import TripOrchestrator


class TripService:
    """Facade for all trip planning operations."""

    def __init__(self):
        self._orchestrator = TripOrchestrator()

    async def plan_trip(self, request: dict) -> dict:
        """
        Plan a complete trip. Fully implemented in Phase 11.

        Args:
            request: TripPlanRequest as dictionary

        Returns:
            Complete trip plan with all agent results
        """
        raise NotImplementedError("Implemented in Phase 11")
```

---

### `backend/trip_service/app/services/osrm_service.py`

```python
"""
OSRM Service — handles road routing via OSRM API.

OSRM is completely free, no API key needed.
Fully implemented in Phase 4.
"""

import httpx

from app.config import get_settings


class OSRMService:
    """Service for road routing via OSRM."""

    def __init__(self, http_client: httpx.AsyncClient):
        self._client = http_client
        self._settings = get_settings()

    async def get_route(self, coordinates: list[list[float]]) -> dict:
        """
        Get driving route between a list of coordinates.

        Args:
            coordinates: List of [lng, lat] pairs

        Returns:
            Route data with distance, duration, and GeoJSON

        Note: Fully implemented in Phase 4.
        """
        raise NotImplementedError("Implemented in Phase 4")
```

---

### `backend/trip_service/app/controllers/__init__.py`

```python
"""Controllers for trip-service."""
```

---

### `backend/trip_service/app/controllers/trip_controller.py`

```python
"""
Trip controller — thin delegation layer for trip endpoints.
"""

from app.services.trip_service import TripService


class TripController:
    """Controller for trip-related endpoints."""

    def __init__(self):
        self._service = TripService()

    async def plan_trip(self, request: dict) -> dict:
        """Delegate trip planning to service layer."""
        return await self._service.plan_trip(request)
```

---

### `backend/trip_service/app/routes/__init__.py`

```python
"""API routes for trip-service."""
```

---

### `backend/trip_service/app/routes/trip_routes.py`

```python
"""
Trip API routes.

Route endpoints will be added phase by phase.
"""

from fastapi import APIRouter

router = APIRouter()


# Routes will be added in subsequent phases:
# Phase 4: GET /route
# Phase 11: POST /plan
```

---

### `backend/trip_service/app/sockets/__init__.py`

```python
"""Socket.IO event handlers for real-time agent streaming."""
```

---

## Step 5: Backend — media-service (Port 4003)

> Handles photos, weather, and aerial images.

---

### `backend/media_service/requirements.txt`

```txt
fastapi==0.115.0
uvicorn[standard]==0.30.6
pydantic==2.9.2
pydantic-settings==2.5.2
httpx==0.27.2
python-dotenv==1.0.1
```

---

### `backend/media_service/app/__init__.py`

```python
"""Media Service — Handles Unsplash photos, weather, and aerial images."""
```

---

### `backend/media_service/app/config.py`

```python
"""Singleton configuration for media-service."""

from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Media service configuration."""

    model_config = SettingsConfigDict(
        env_file="../../.env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # Mapbox (for aerial images)
    mapbox_token: str = ""

    # OpenWeatherMap
    openweather_key: str = ""

    # Server
    media_service_port: int = 4003

    # CORS
    frontend_url: str = "http://localhost:5173"

    # App metadata
    app_name: str = "TripCraft Media Service"
    app_version: str = "1.0.0"
    debug: bool = False


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Returns a cached singleton Settings instance."""
    return Settings()
```

---

### `backend/media_service/app/main.py`

```python
"""FastAPI application factory for media-service."""

from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes.media_routes import router as media_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    settings = get_settings()
    app.state.http_client = httpx.AsyncClient(
        timeout=httpx.Timeout(10.0, connect=5.0),
    )
    print(f"✅ {settings.app_name} started on port {settings.media_service_port}")
    yield
    await app.state.http_client.aclose()
    print(f"🛑 {settings.app_name} shut down")


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        docs_url="/api/media/docs",
        redoc_url="/api/media/redoc",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_url],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(media_router, prefix="/api/media", tags=["Media"])

    @app.get("/api/media/health", tags=["Health"])
    async def health_check():
        return {"status": "healthy", "service": "media-service"}

    return app


app = create_app()
```

---

### `backend/media_service/app/models/__init__.py`

```python
"""Pydantic models for media-service."""
```

---

### `backend/media_service/app/models/media.py`

```python
"""Media response models — implemented in Phase 12."""

from pydantic import BaseModel


class PhotoResponse(BaseModel):
    query: str
    url: str
    alt: str


class WeatherResponse(BaseModel):
    city: str
    temperature_c: float
    description: str
    icon: str
    forecast: list[dict]
    season_warning: str | None = None


class AerialResponse(BaseModel):
    lat: float
    lng: float
    zoom: int
    url: str
```

---

### `backend/media_service/app/services/__init__.py`

```python
"""Service layer for media-service."""
```

---

### `backend/media_service/app/controllers/__init__.py`

```python
"""Controllers for media-service."""
```

---

### `backend/media_service/app/routes/__init__.py`

```python
"""Routes for media-service."""
```

---

### `backend/media_service/app/routes/media_routes.py`

```python
"""
Media API routes — implemented in Phase 12.

GET /api/media/photo?q=...
GET /api/media/weather?city=...
GET /api/media/aerial?lat=...&lng=...&zoom=...
"""

from fastapi import APIRouter

router = APIRouter()

# All endpoints implemented in Phase 12
```

---

## Step 6: Frontend Setup

---

### Initialize the Vite project

Run these commands from the `tripcraft/frontend/` directory:

```powershell
cd frontend

# Initialize Vite React project
npm create vite@latest . -- --template react

# Install dependencies
npm install

# Install project-specific packages
npm install mapbox-gl@3 zustand axios socket.io-client

# Install Tailwind CSS v3
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init -p
```

---

### `frontend/tailwind.config.js`

Replace the generated file with:

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // TripCraft brand palette
        primary: {
          50:  '#eef7ff',
          100: '#d9edff',
          200: '#bce0ff',
          300: '#8eceff',
          400: '#59b0ff',
          500: '#338dff',
          600: '#1a6df5',
          700: '#1457e1',
          800: '#1745b6',
          900: '#193d8f',
          950: '#142757',
        },
        accent: {
          50:  '#fdf4ff',
          100: '#fae8ff',
          200: '#f5d0fe',
          300: '#f0abfc',
          400: '#e879f9',
          500: '#d946ef',
          600: '#c026d3',
          700: '#a21caf',
          800: '#86198f',
          900: '#701a75',
          950: '#4a044e',
        },
        surface: {
          50:  '#f8fafc',
          100: '#f1f5f9',
          200: '#e2e8f0',
          300: '#cbd5e1',
          400: '#94a3b8',
          500: '#64748b',
          600: '#475569',
          700: '#334155',
          800: '#1e293b',
          900: '#0f172a',
          950: '#020617',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'system-ui', 'sans-serif'],
      },
      animation: {
        'fade-in': 'fadeIn 0.3s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'slide-right': 'slideRight 0.3s ease-out',
        'pulse-soft': 'pulseSoft 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        slideRight: {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.7' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
```

---

### `frontend/src/index.css`

Replace the generated file with:

```css
/* ============================================
   TripCraft — Global Styles
   ============================================ */

@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Outfit:wght@400;500;600;700;800&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

/* ── Base Styles ───────────────────────────── */

@layer base {
  * {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
  }

  html, body, #root {
    width: 100%;
    height: 100%;
    overflow: hidden;
    font-family: 'Inter', system-ui, sans-serif;
  }

  body {
    background-color: #0f172a;
    color: #e2e8f0;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
}

/* ── Mapbox Overrides ──────────────────────── */

.mapboxgl-map {
  width: 100%;
  height: 100%;
}

.mapboxgl-ctrl-bottom-left,
.mapboxgl-ctrl-bottom-right {
  opacity: 0.6;
}

.mapboxgl-popup-content {
  background: rgba(15, 23, 42, 0.95) !important;
  backdrop-filter: blur(12px);
  border: 1px solid rgba(51, 141, 255, 0.2);
  border-radius: 12px !important;
  color: #e2e8f0 !important;
  padding: 12px 16px !important;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4) !important;
}

.mapboxgl-popup-tip {
  border-top-color: rgba(15, 23, 42, 0.95) !important;
}

/* ── Scrollbar ─────────────────────────────── */

::-webkit-scrollbar {
  width: 6px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(100, 116, 139, 0.4);
  border-radius: 3px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(100, 116, 139, 0.6);
}

/* ── Glass Effect Utility ──────────────────── */

@layer utilities {
  .glass {
    background: rgba(15, 23, 42, 0.75);
    backdrop-filter: blur(16px);
    -webkit-backdrop-filter: blur(16px);
    border: 1px solid rgba(51, 141, 255, 0.1);
  }

  .glass-light {
    background: rgba(30, 41, 59, 0.6);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border: 1px solid rgba(148, 163, 184, 0.1);
  }

  .gradient-text {
    background: linear-gradient(135deg, #338dff 0%, #d946ef 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .glow-blue {
    box-shadow: 0 0 20px rgba(51, 141, 255, 0.15),
                0 0 60px rgba(51, 141, 255, 0.05);
  }

  .glow-accent {
    box-shadow: 0 0 20px rgba(217, 70, 239, 0.15),
                0 0 60px rgba(217, 70, 239, 0.05);
  }
}
```

---

### `frontend/index.html`

Replace the generated file with:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />

  <!-- SEO -->
  <title>TripCraft — AI Trip Planner for India</title>
  <meta name="description" content="Plan your entire India trip visually on a map. AI-powered route planning, stay recommendations, and budget estimation — all in real time." />
  <meta name="keywords" content="trip planner, India travel, AI travel, map planning, Goa, Manali, Jaipur" />

  <!-- Mapbox GL CSS -->
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.6.0/mapbox-gl.css" rel="stylesheet" />

  <!-- Favicon -->
  <link rel="icon" type="image/svg+xml" href="/vite.svg" />
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
```

---

### `frontend/src/main.jsx`

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

---

### `frontend/src/utils/constants.js`

```js
/**
 * TripCraft global constants.
 */

// Map defaults — centered on India
export const MAP_CONFIG = {
  style: 'mapbox://styles/mapbox/dark-v11',
  center: [78.9629, 22.5937], // Center of India [lng, lat]
  zoom: 4.5,
  minZoom: 3,
  maxZoom: 18,
};

// API base URLs (proxied by Vite in dev, Nginx in prod)
export const API_BASE = {
  city: '/api/city',
  trip: '/api/trip',
  media: '/api/media',
};

// Category colors for map markers
export const CATEGORY_COLORS = {
  beach: '#22c55e',      // green
  food: '#f97316',       // orange
  nightlife: '#a855f7',  // purple
  nature: '#ef4444',     // red
  temple: '#eab308',     // yellow
  fort: '#f59e0b',       // amber
  waterfall: '#06b6d4',  // cyan
  market: '#ec4899',     // pink
  museum: '#8b5cf6',     // violet
  park: '#10b981',       // emerald
  lake: '#0ea5e9',       // sky
  monument: '#d97706',   // amber-600
  palace: '#e11d48',     // rose
  attraction: '#6366f1', // indigo
};

// Budget preference options
export const BUDGET_OPTIONS = [
  { value: 'budget', label: 'Budget', icon: '💰' },
  { value: 'moderate', label: 'Moderate', icon: '💎' },
  { value: 'luxury', label: 'Luxury', icon: '👑' },
];

// Animation durations
export const ANIMATION = {
  fast: 150,
  normal: 300,
  slow: 500,
  mapFly: 2000,
};
```

---

### `frontend/src/services/api.js`

```js
/**
 * Axios HTTP client — singleton instance with interceptors.
 *
 * All API calls go through this client for:
 * - Consistent base URL
 * - Request/response logging
 * - Error handling
 */

import axios from 'axios';

const api = axios.create({
  baseURL: '', // Proxied by Vite in dev
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// ── Request Interceptor ───────────────────────
api.interceptors.request.use(
  (config) => {
    if (import.meta.env.DEV) {
      console.log(`🌐 ${config.method?.toUpperCase()} ${config.url}`, config.params || '');
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// ── Response Interceptor ──────────────────────
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      'An unexpected error occurred';

    console.error('❌ API Error:', message);

    return Promise.reject(new Error(message));
  }
);

export default api;
```

---

### `frontend/src/services/socket.js`

```js
/**
 * Socket.IO client — singleton connection.
 *
 * Connects to the trip-service WebSocket for
 * real-time agent result streaming.
 */

import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.DEV
  ? 'http://localhost:4002'  // Direct in dev
  : '';                       // Proxied by Nginx in prod

const socket = io(SOCKET_URL, {
  autoConnect: false,         // Connect manually when needed
  reconnection: true,
  reconnectionAttempts: 5,
  reconnectionDelay: 1000,
  transports: ['websocket', 'polling'],
});

// ── Connection event logging ──────────────────
socket.on('connect', () => {
  console.log('🔌 Socket connected:', socket.id);
});

socket.on('disconnect', (reason) => {
  console.log('🔌 Socket disconnected:', reason);
});

socket.on('connect_error', (error) => {
  console.error('🔌 Socket connection error:', error.message);
});

export default socket;
```

---

### `frontend/src/store/mapStore.js`

```js
/**
 * Map Store — Zustand state for Mapbox map.
 *
 * Manages:
 * - Map instance reference
 * - Current viewport (center, zoom)
 * - Selected destination and its bbox
 */

import { create } from 'zustand';
import { MAP_CONFIG } from '../utils/constants';

const useMapStore = create((set) => ({
  // Map instance (set after map loads)
  map: null,

  // Current viewport
  center: MAP_CONFIG.center,
  zoom: MAP_CONFIG.zoom,

  // Selected destination
  destination: null,   // { place_name, center, bbox, state }
  bbox: null,          // [sw_lng, sw_lat, ne_lng, ne_lat]

  // Actions
  setMap: (map) => set({ map }),

  setViewport: (center, zoom) => set({ center, zoom }),

  setDestination: (destination) =>
    set({
      destination,
      center: destination?.center || MAP_CONFIG.center,
      bbox: destination?.bbox || null,
    }),

  resetMap: () =>
    set({
      destination: null,
      bbox: null,
      center: MAP_CONFIG.center,
      zoom: MAP_CONFIG.zoom,
    }),
}));

export default useMapStore;
```

---

### `frontend/src/store/tripStore.js`

```js
/**
 * Trip Store — Zustand state for the trip planning session.
 *
 * Manages:
 * - Selected places (chips)
 * - Route data
 * - Stay selection
 * - POIs, itinerary, transport, rentals, budget
 * - Agent execution status
 */

import { create } from 'zustand';

const useTripStore = create((set, get) => ({
  // ── Selected Places (chips) ─────────────────
  selectedPlaces: [],      // [{ id, name, category, coordinates }]

  addPlace: (place) =>
    set((state) => {
      if (state.selectedPlaces.length >= 5) return state;
      if (state.selectedPlaces.some((p) => p.id === place.id)) return state;
      return { selectedPlaces: [...state.selectedPlaces, place] };
    }),

  removePlace: (placeId) =>
    set((state) => ({
      selectedPlaces: state.selectedPlaces.filter((p) => p.id !== placeId),
    })),

  // ── Route ───────────────────────────────────
  route: null,             // { optimal_order, segments, geojson, ... }
  setRoute: (route) => set({ route }),

  // ── Stays ───────────────────────────────────
  recommendedStays: [],    // [{ name, price, centralityScore, ... }]
  selectedStay: null,
  setRecommendedStays: (stays) => set({ recommendedStays: stays }),
  setSelectedStay: (stay) => set({ selectedStay: stay }),

  // ── POIs ────────────────────────────────────
  nearbyPois: [],
  setNearbyPois: (pois) => set({ nearbyPois: pois }),

  // ── Itinerary ───────────────────────────────
  itinerary: [],           // [{ day: 1, stops: [...] }]
  setItinerary: (itinerary) => set({ itinerary }),

  // ── Transport ───────────────────────────────
  originCity: '',
  transportOptions: [],
  setOriginCity: (city) => set({ originCity: city }),
  setTransportOptions: (options) => set({ transportOptions: options }),

  // ── Rentals ─────────────────────────────────
  rentalOptions: [],
  setRentalOptions: (options) => set({ rentalOptions: options }),

  // ── Budget ──────────────────────────────────
  budgetBreakdown: null,
  setBudgetBreakdown: (breakdown) => set({ budgetBreakdown: breakdown }),

  // ── Trip Config ─────────────────────────────
  numDays: 3,
  numPeople: 2,
  budgetPref: 'moderate',
  setNumDays: (days) => set({ numDays: days }),
  setNumPeople: (people) => set({ numPeople: people }),
  setBudgetPref: (pref) => set({ budgetPref: pref }),

  // ── Agent Status ────────────────────────────
  agentStatus: {},         // { route_planner: 'completed', ... }
  setAgentStatus: (agent, status) =>
    set((state) => ({
      agentStatus: { ...state.agentStatus, [agent]: status },
    })),

  // ── Reset ───────────────────────────────────
  resetTrip: () =>
    set({
      selectedPlaces: [],
      route: null,
      recommendedStays: [],
      selectedStay: null,
      nearbyPois: [],
      itinerary: [],
      originCity: '',
      transportOptions: [],
      rentalOptions: [],
      budgetBreakdown: null,
      agentStatus: {},
      numDays: 3,
      numPeople: 2,
      budgetPref: 'moderate',
    }),
}));

export default useTripStore;
```

---

### `frontend/src/store/uiStore.js`

```js
/**
 * UI Store — Zustand state for UI elements.
 *
 * Manages:
 * - Sidebar open/closed
 * - Active drawer (stay detail, POI detail)
 * - Loading states
 * - Active panel (places, itinerary, transport, budget)
 */

import { create } from 'zustand';

const useUiStore = create((set) => ({
  // Sidebar
  sidebarOpen: true,
  toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),

  // Right drawer (for stay/POI details)
  drawerOpen: false,
  drawerContent: null,    // { type: 'stay' | 'poi', data: {...} }
  openDrawer: (type, data) =>
    set({ drawerOpen: true, drawerContent: { type, data } }),
  closeDrawer: () => set({ drawerOpen: false, drawerContent: null }),

  // Active sidebar panel
  activePanel: 'search',  // 'search' | 'places' | 'itinerary' | 'transport' | 'budget'
  setActivePanel: (panel) => set({ activePanel: panel }),

  // Global loading
  isLoading: false,
  loadingMessage: '',
  setLoading: (isLoading, message = '') =>
    set({ isLoading, loadingMessage: message }),

  // Search state
  searchFocused: false,
  setSearchFocused: (focused) => set({ searchFocused: focused }),
}));

export default useUiStore;
```

---

### `frontend/src/hooks/useDebounce.js`

```js
/**
 * useDebounce — debounces a value by a specified delay.
 *
 * Used for search input to avoid making API calls on every keystroke.
 */

import { useState, useEffect } from 'react';

export function useDebounce(value, delay = 300) {
  const [debouncedValue, setDebouncedValue] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => clearTimeout(timer);
  }, [value, delay]);

  return debouncedValue;
}
```

---

### `frontend/src/components/map/MapContainer.jsx`

```jsx
/**
 * MapContainer — the core Mapbox GL map component.
 *
 * Renders a fullscreen dark-mode map centered on India.
 * Stores the map instance in Zustand for other components to use.
 */

import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import useMapStore from '../../store/mapStore';
import { MAP_CONFIG } from '../../utils/constants';

// Set Mapbox token
mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

export default function MapContainer() {
  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const setMap = useMapStore((s) => s.setMap);
  const setViewport = useMapStore((s) => s.setViewport);

  useEffect(() => {
    if (mapInstanceRef.current) return; // Already initialized

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: MAP_CONFIG.style,
      center: MAP_CONFIG.center,
      zoom: MAP_CONFIG.zoom,
      minZoom: MAP_CONFIG.minZoom,
      maxZoom: MAP_CONFIG.maxZoom,
      attributionControl: false,
      antialias: true,
    });

    // Add minimal controls
    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: false }),
      'bottom-right'
    );

    map.addControl(
      new mapboxgl.AttributionControl({ compact: true }),
      'bottom-left'
    );

    // Store map instance in Zustand on load
    map.on('load', () => {
      mapInstanceRef.current = map;
      setMap(map);
      console.log('🗺️ Map loaded');
    });

    // Track viewport changes
    map.on('moveend', () => {
      const center = map.getCenter();
      setViewport([center.lng, center.lat], map.getZoom());
    });

    // Cleanup on unmount
    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, [setMap, setViewport]);

  return (
    <div
      ref={mapContainerRef}
      id="map-container"
      className="w-full h-full"
    />
  );
}
```

---

### `frontend/src/components/common/Logo.jsx`

```jsx
/**
 * TripCraft Logo — gradient text with icon.
 */

export default function Logo({ size = 'md' }) {
  const sizes = {
    sm: 'text-lg',
    md: 'text-2xl',
    lg: 'text-4xl',
  };

  return (
    <div className="flex items-center gap-2">
      <span className="text-2xl">🗺️</span>
      <h1 className={`font-display font-bold gradient-text ${sizes[size]}`}>
        TripCraft
      </h1>
    </div>
  );
}
```

---

### `frontend/src/components/sidebar/Sidebar.jsx`

```jsx
/**
 * Sidebar — collapsible left panel.
 *
 * Contains the search bar, selected place chips,
 * and contextual panels (itinerary, transport, budget).
 */

import useUiStore from '../../store/uiStore';
import Logo from '../common/Logo';

export default function Sidebar() {
  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const toggleSidebar = useUiStore((s) => s.toggleSidebar);

  return (
    <aside
      className={`
        fixed top-0 left-0 h-full z-20
        transition-all duration-300 ease-in-out
        ${sidebarOpen ? 'w-[380px]' : 'w-0'}
      `}
    >
      {/* Toggle Button — always visible */}
      <button
        onClick={toggleSidebar}
        className={`
          absolute top-4 z-30
          w-8 h-8 rounded-full
          glass flex items-center justify-center
          text-surface-300 hover:text-white
          transition-all duration-300
          hover:glow-blue cursor-pointer
          ${sidebarOpen ? 'right-[-16px]' : 'left-3'}
        `}
        aria-label={sidebarOpen ? 'Close sidebar' : 'Open sidebar'}
      >
        {sidebarOpen ? '‹' : '›'}
      </button>

      {/* Sidebar Content */}
      <div
        className={`
          h-full overflow-hidden
          glass rounded-r-2xl
          flex flex-col
          transition-opacity duration-300
          ${sidebarOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}
        `}
      >
        {/* Header */}
        <div className="px-5 pt-5 pb-4 border-b border-surface-700/50">
          <Logo size="md" />
          <p className="text-xs text-surface-400 mt-1">
            AI-powered trip planner for India
          </p>
        </div>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {/* Phase 1 will add SearchBar here */}
          {/* Phase 2 will add PlaceChips here */}
          {/* Phase 7 will add ItineraryPanel here */}

          <div className="text-center text-surface-500 mt-8">
            <p className="text-sm">Search for a destination to begin</p>
            <p className="text-xs mt-2 text-surface-600">
              Try: Goa, Manali, Jaipur, Rishikesh
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}
```

---

### `frontend/src/App.jsx`

Replace the generated file with:

```jsx
/**
 * TripCraft — Main Application Component.
 *
 * Layout: Fullscreen map + collapsible sidebar overlay.
 * Everything renders on top of the map.
 */

import MapContainer from './components/map/MapContainer';
import Sidebar from './components/sidebar/Sidebar';

export default function App() {
  return (
    <div id="app-root" className="relative w-full h-full">
      {/* Fullscreen Map (base layer) */}
      <MapContainer />

      {/* Sidebar (overlays map) */}
      <Sidebar />

      {/* Phase 1 will add SearchBar overlay */}
      {/* Phase 5/6 will add right Drawer */}
    </div>
  );
}
```

---

### `frontend/vite.config.js`

Replace the generated file with:

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Proxy API calls to backend services in development
      '/api/city': {
        target: 'http://localhost:4001',
        changeOrigin: true,
      },
      '/api/trip': {
        target: 'http://localhost:4002',
        changeOrigin: true,
      },
      '/api/media': {
        target: 'http://localhost:4003',
        changeOrigin: true,
      },
    },
  },
  define: {
    // Suppress mapbox-gl warnings
    'process.env': {},
  },
});
```

---

### `frontend/.env`

```env
VITE_MAPBOX_TOKEN=your_mapbox_token_here
```

> [!IMPORTANT]
> You MUST replace `your_mapbox_token_here` with your real Mapbox token. The map will not render without it.

---

## Step 7: How to Run & Verify

### Start city-service

```powershell
cd backend/city_service
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 4001 --reload
```

Open `http://localhost:4001/api/city/health` — should show:
```json
{"status": "healthy", "service": "city-service"}
```

### Start trip-service

```powershell
cd backend/trip_service
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 4002 --reload
```

Open `http://localhost:4002/api/trip/health`

### Start media-service

```powershell
cd backend/media_service
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 4003 --reload
```

Open `http://localhost:4003/api/media/health`

### Start frontend

```powershell
cd frontend
npm run dev
```

Open `http://localhost:5173` — you should see:
- ✅ A fullscreen dark Mapbox map centered on India
- ✅ A glassmorphic sidebar on the left with the TripCraft logo
- ✅ Sidebar toggles open/closed with the ‹/› button

---

## ✅ Phase 0 Complete — What You Have

| Component | Status |
|-----------|--------|
| 3 backend services (health endpoints) | ✅ Running |
| Production folder structure | ✅ Created |
| Singleton config pattern | ✅ city/trip/media config.py |
| Template Method (BaseAgent) | ✅ base_agent.py |
| Factory (AgentFactory) | ✅ agent_factory.py |
| MVC separation | ✅ models/services/controllers/routes |
| Full Pydantic models | ✅ city.py, trip.py, agent.py |
| Frontend Vite + React + Tailwind | ✅ Running |
| Mapbox dark map centered on India | ✅ Rendering |
| Zustand stores (map, trip, UI) | ✅ Ready |
| Axios + Socket.io clients | ✅ Configured |
| Glassmorphic sidebar | ✅ Styled |

---

> [!TIP]
> **Next Phase:** Say **"next"** and I'll deliver **Phase 1 — Destination Search** with the full SearchBar component, autocomplete dropdown, Mapbox API integration, and map flyTo animation.
