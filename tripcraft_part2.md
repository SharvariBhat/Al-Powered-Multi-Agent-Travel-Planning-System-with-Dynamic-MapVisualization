# TripCraft — Part 2 (Route + Stays + POI Explorer)

> **Prerequisite:** Part 1 must be fully working (city search + places + chips).
> This part adds the first 3 AI agents powered by Groq (free tier).

---

## Before You Start — Install New Packages

### Backend

```bash
cd backend
venv\Scripts\activate
pip install langchain-groq==0.2.0 langchain-core==0.3.10
```

Also update `requirements.txt` — add these two lines:

```txt
langchain-groq==0.2.0
langchain-core==0.3.10
```

### Update `.env` — add Groq key

Get a free API key from [console.groq.com](https://console.groq.com)

```env
# Add this to backend/.env
GROQ_API_KEY=your_groq_api_key_here
```

### Update Config — `backend/src/config/index.py`

```python
# Replace the entire file

import os
from functools import lru_cache
from dotenv import load_dotenv

load_dotenv()


class Settings:
    def __init__(self):
        self.port = int(os.getenv("PORT", 5000))
        self.mapbox_token = os.getenv("MAPBOX_TOKEN", "")
        self.frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")

        # NEW — Groq AI
        self.groq_api_key = os.getenv("GROQ_API_KEY", "")
        self.model_name = "llama-3.3-70b-versatile"
        self.model_temperature = 0.3

        # NEW — External free APIs
        self.osrm_url = "https://router.project-osrm.org"
        self.overpass_url = "https://overpass-api.de/api/interpreter"


@lru_cache(maxsize=1)
def get_settings():
    return Settings()
```

---

## 4. Feature: Route Planning

> User picks 2+ places → AI finds optimal visit order → OSRM draws actual road route on map.

### 4.1 Base Agent — `backend/src/agents/base_agent.py`

```python
# Template Method pattern — all 7 agents inherit from this.
# execute() is the skeleton: build prompt → call LLM → parse response.
# Each agent only overrides build_prompt() and parse_response().

import json
import time
from langchain_core.messages import HumanMessage
from langchain_groq import ChatGroq
from src.config.index import get_settings
from src.config.logger import logger


class BaseAgent:
    """Base class for all AI agents. Don't use directly — inherit from this."""

    def __init__(self):
        settings = get_settings()
        # Create the Groq LLM client
        self.llm = ChatGroq(
            api_key=settings.groq_api_key,
            model_name=settings.model_name,
            temperature=settings.model_temperature,
        )

    @property
    def name(self):
        """Override this in each agent."""
        return "base"

    def build_prompt(self, data):
        """Override this — builds the text prompt for the LLM."""
        raise NotImplementedError

    def parse_response(self, raw_text, data):
        """Override this — converts LLM text into structured dict."""
        raise NotImplementedError

    async def execute(self, data):
        """
        DON'T override this. This is the template method.
        Steps: build prompt → call LLM → parse response → return result.
        """
        start = time.time()

        try:
            # Step 1: Build the prompt
            prompt = self.build_prompt(data)

            # Step 2: Call the LLM
            messages = [HumanMessage(content=prompt)]
            response = await self.llm.ainvoke(messages)
            raw_text = response.content

            # Step 3: Parse the response
            result = self.parse_response(raw_text, data)

            elapsed = int((time.time() - start) * 1000)
            logger.info(f"✅ {self.name} agent completed in {elapsed}ms")
            return result

        except Exception as e:
            elapsed = int((time.time() - start) * 1000)
            logger.error(f"❌ {self.name} agent failed in {elapsed}ms: {e}")
            raise

    @staticmethod
    def extract_json(text):
        """Helper to pull JSON out of LLM response (handles ```json blocks)."""
        text = text.strip()
        # Remove markdown code fences if present
        if text.startswith("```json"):
            text = text[7:]
        elif text.startswith("```"):
            text = text[3:]
        if text.endswith("```"):
            text = text[:-3]
        return json.loads(text.strip())
```

### 4.2 Route Planner Agent — `backend/src/agents/route_planner.py`

```python
# Takes selected places → asks LLM for optimal visit order → returns ordered list

import json
from src.agents.base_agent import BaseAgent


class RoutePlannerAgent(BaseAgent):

    @property
    def name(self):
        return "route_planner"

    def build_prompt(self, data):
        """
        data = {
            "places": [{"name": "Baga Beach", "coordinates": [73.75, 15.55]}, ...]
        }
        """
        places_text = ""
        for i, p in enumerate(data["places"]):
            places_text += f'{i+1}. {p["name"]} (lng: {p["coordinates"][0]}, lat: {p["coordinates"][1]})\n'

        return f"""You are a travel route optimizer for India.

Given these tourist places, find the best visit order to minimize total travel distance.

Places:
{places_text}

Return ONLY a JSON array of the places in optimal order. Each item should have:
- "name": place name
- "coordinates": [longitude, latitude]
- "order": visit order number (1, 2, 3...)

Example format:
[
  {{"name": "Place A", "coordinates": [73.75, 15.55], "order": 1}},
  {{"name": "Place B", "coordinates": [73.80, 15.50], "order": 2}}
]

Return ONLY the JSON array, no other text."""

    def parse_response(self, raw_text, data):
        """Parse LLM response into ordered places list."""
        ordered = self.extract_json(raw_text)
        return {"optimal_order": ordered}
```

### 4.3 OSRM Service — `backend/src/services/osrm_service.py`

```python
# Calls OSRM (free road routing API) to get the actual driving route
# Returns GeoJSON for drawing on the map + distance + duration

import httpx
from src.config.index import get_settings
from src.config.logger import logger
from src.utils.api_error import ApiError


async def get_road_route(coordinates, http_client):
    """
    Get driving route between a list of [lng, lat] points.

    Args:
        coordinates: [[73.75, 15.55], [73.80, 15.50], ...]
        http_client: shared httpx client

    Returns:
        dict with geojson, total_distance_km, total_duration_minutes, segments
    """
    settings = get_settings()

    # Build coordinate string: "lng1,lat1;lng2,lat2;lng3,lat3"
    coords_str = ";".join([f"{c[0]},{c[1]}" for c in coordinates])

    url = f"{settings.osrm_url}/route/v1/driving/{coords_str}"
    params = {
        "overview": "full",           # full route geometry
        "geometries": "geojson",      # GeoJSON format for Mapbox
        "steps": "false",
        "annotations": "distance,duration",
    }

    try:
        response = await http_client.get(url, params=params)
        response.raise_for_status()
        data = response.json()
    except httpx.HTTPError as e:
        logger.error(f"OSRM request failed: {e}")
        raise ApiError(502, "Route calculation failed")

    if data.get("code") != "Ok" or not data.get("routes"):
        raise ApiError(400, "Could not calculate route between these places")

    route = data["routes"][0]

    # Build segments (distance + time between each pair of stops)
    legs = route.get("legs", [])
    segments = []
    for i, leg in enumerate(legs):
        segments.append({
            "from_index": i,
            "to_index": i + 1,
            "distance_km": round(leg["distance"] / 1000, 1),
            "duration_minutes": round(leg["duration"] / 60, 1),
        })

    result = {
        "geojson": route["geometry"],  # GeoJSON LineString for map
        "total_distance_km": round(route["distance"] / 1000, 1),
        "total_duration_minutes": round(route["duration"] / 60, 1),
        "segments": segments,
    }

    logger.info(
        f"Route: {result['total_distance_km']}km, "
        f"{result['total_duration_minutes']}min, "
        f"{len(segments)} segments"
    )
    return result
```

### 4.4 Route Controller — `backend/src/controllers/route_controller.py`

```python
# 1. Calls Route Planner Agent to get optimal order
# 2. Calls OSRM to get the actual road route
# 3. Returns both to frontend

import httpx
from src.agents.route_planner import RoutePlannerAgent
from src.services import osrm_service
from src.utils.api_error import ApiError


async def plan_route(places, http_client):
    """
    places = [{"name": "Baga Beach", "coordinates": [73.75, 15.55]}, ...]
    Returns optimal order + road route GeoJSON.
    """
    if len(places) < 2:
        raise ApiError(400, "Need at least 2 places to plan a route")

    # Step 1: Ask AI for optimal visit order
    agent = RoutePlannerAgent()
    agent_result = await agent.execute({"places": places})
    optimal_order = agent_result["optimal_order"]

    # Step 2: Get road route from OSRM using the optimal order
    ordered_coords = [p["coordinates"] for p in optimal_order]
    road_route = await osrm_service.get_road_route(ordered_coords, http_client)

    # Combine agent result + road route
    return {
        "optimal_order": optimal_order,
        "geojson": road_route["geojson"],
        "total_distance_km": road_route["total_distance_km"],
        "total_duration_minutes": road_route["total_duration_minutes"],
        "segments": road_route["segments"],
    }
```

### 4.5 Route Endpoint — `backend/src/routes/trip_routes.py`

Replace the empty file:

```python
# Trip routes — route planning, stays, POIs, etc.

from fastapi import APIRouter, Request, HTTPException
from pydantic import BaseModel
from src.controllers import route_controller
from src.utils.api_error import ApiError

router = APIRouter()


# --- Request body models ---

class PlaceItem(BaseModel):
    name: str
    coordinates: list[float]  # [lng, lat]


class RouteRequest(BaseModel):
    places: list[PlaceItem]   # at least 2


# --- Routes ---

@router.post("/route")
async def plan_route(body: RouteRequest, request: Request):
    """
    Plan optimal route between selected places.
    POST /api/trip/route
    Body: { "places": [{"name": "Baga Beach", "coordinates": [73.75, 15.55]}, ...] }
    """
    try:
        places = [p.model_dump() for p in body.places]
        result = await route_controller.plan_route(places, request.app.state.http_client)
        return {"success": True, "data": result}
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)
```

### 4.6 Register Trip Routes — Update `backend/src/app.py`

Add this import and route registration to `create_app()`:

```python
    # Add this inside create_app() in app.py, below the city_router line:

    from src.routes.trip_routes import router as trip_router
    app.include_router(trip_router, prefix="/api/trip")
```

---

### 🧪 TEST: Route Planning API

Start the server. Open Swagger at `http://localhost:5000/api-docs`.

Find `POST /api/trip/route`, click "Try it out", paste this body:

```json
{
  "places": [
    {"name": "Baga Beach", "coordinates": [73.7513, 15.5552]},
    {"name": "Aguada Fort", "coordinates": [73.7735, 15.4922]},
    {"name": "Dudhsagar Falls", "coordinates": [74.3143, 15.3144]}
  ]
}
```

**Expected output (similar to):**

```json
{
  "success": true,
  "data": {
    "optimal_order": [
      {"name": "Baga Beach", "coordinates": [73.7513, 15.5552], "order": 1},
      {"name": "Aguada Fort", "coordinates": [73.7735, 15.4922], "order": 2},
      {"name": "Dudhsagar Falls", "coordinates": [74.3143, 15.3144], "order": 3}
    ],
    "geojson": {
      "type": "LineString",
      "coordinates": [[73.75, 15.55], [73.76, 15.54], ...]
    },
    "total_distance_km": 78.5,
    "total_duration_minutes": 115.3,
    "segments": [
      {"from_index": 0, "to_index": 1, "distance_km": 8.2, "duration_minutes": 18.5},
      {"from_index": 1, "to_index": 2, "distance_km": 70.3, "duration_minutes": 96.8}
    ]
  }
}
```

**Test error case — only 1 place:**

```json
{"places": [{"name": "Baga Beach", "coordinates": [73.75, 15.55]}]}
```

**Expected:** Error 400 "Need at least 2 places"

✅ **If route API works, build the frontend.**

---

### 4.7 Frontend — Route Line on Map

**`frontend/src/components/RouteLine.jsx`**

```jsx
// Draws a dashed green line on the map showing the driving route
// Also shows drive time labels between stops

import { useEffect } from 'react';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';

const ROUTE_SOURCE = 'route-source';
const ROUTE_LAYER = 'route-layer';

export default function RouteLine() {
  const map = useMapStore((s) => s.map);
  const route = useTripStore((s) => s.route);

  useEffect(() => {
    if (!map) return;

    // Remove old route if it exists
    if (map.getLayer(ROUTE_LAYER)) map.removeLayer(ROUTE_LAYER);
    if (map.getSource(ROUTE_SOURCE)) map.removeSource(ROUTE_SOURCE);

    // If no route, nothing to draw
    if (!route || !route.geojson) return;

    // Add the route as a GeoJSON source
    map.addSource(ROUTE_SOURCE, {
      type: 'geojson',
      data: {
        type: 'Feature',
        geometry: route.geojson,
      },
    });

    // Draw it as a dashed green line
    map.addLayer({
      id: ROUTE_LAYER,
      type: 'line',
      source: ROUTE_SOURCE,
      paint: {
        'line-color': '#22c55e',       // green
        'line-width': 3,
        'line-dasharray': [3, 2],      // dashed
        'line-opacity': 0.8,
      },
    });

    // Cleanup when component unmounts
    return () => {
      if (map.getLayer(ROUTE_LAYER)) map.removeLayer(ROUTE_LAYER);
      if (map.getSource(ROUTE_SOURCE)) map.removeSource(ROUTE_SOURCE);
    };
  }, [map, route]);

  return null; // renders to map, no JSX needed
}
```

### 4.8 Frontend — Route Info Bar

**`frontend/src/components/RouteInfo.jsx`**

```jsx
// Shows total distance + time + segment breakdown below the chips

import useTripStore from '../store/tripStore';

export default function RouteInfo() {
  const route = useTripStore((s) => s.route);

  if (!route) return null;

  return (
    <div className="mt-4 p-3 rounded-xl bg-green-500/10 border border-green-500/20">
      {/* Total */}
      <div className="flex items-center gap-3 mb-2">
        <span className="text-green-400 text-lg">🛣️</span>
        <div>
          <p className="text-sm font-semibold text-green-300">
            {route.total_distance_km} km • {Math.round(route.total_duration_minutes)} min
          </p>
          <p className="text-xs text-brand-dim">Optimal driving route</p>
        </div>
      </div>

      {/* Segments */}
      <div className="space-y-1 mt-2">
        {route.segments.map((seg, i) => (
          <div key={i} className="flex items-center gap-2 text-xs text-brand-muted">
            <span className="text-green-400">→</span>
            <span>
              Stop {seg.from_index + 1} to {seg.to_index + 1}:
              {' '}{seg.distance_km}km ({Math.round(seg.duration_minutes)} min)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
```

### 4.9 Frontend — Trigger Route Planning

**`frontend/src/components/PlaceChips.jsx`** — add route planning button.

Replace the entire file:

```jsx
// Selected place chips + "Plan Route" button

import { useState } from 'react';
import useTripStore from '../store/tripStore';
import api from '../services/api';
import { CATEGORY_COLORS } from '../utils/constants';

export default function PlaceChips() {
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const removePlace = useTripStore((s) => s.removePlace);
  const route = useTripStore((s) => s.route);
  const setRoute = useTripStore((s) => s.setRoute);
  const [loading, setLoading] = useState(false);

  // Call route planning API
  const handlePlanRoute = async () => {
    setLoading(true);
    try {
      const places = selectedPlaces.map((p) => ({
        name: p.name,
        coordinates: p.coordinates,
      }));

      const res = await api.post('/api/trip/route', { places });
      setRoute(res.data); // store in Zustand
    } catch (err) {
      console.error('Route planning failed:', err);
      alert('Route planning failed. Try again.');
    }
    setLoading(false);
  };

  if (selectedPlaces.length === 0) return null;

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-semibold text-brand-dim uppercase tracking-wider">
          Selected Places
        </h3>
        <span className="text-xs text-brand-dim">{selectedPlaces.length}/5</span>
      </div>

      {/* Chips */}
      <div className="flex flex-wrap gap-2">
        {selectedPlaces.map((place) => (
          <div key={place.id}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full
              bg-brand-card border border-brand-border text-sm text-brand-text group">
            <span className="w-2 h-2 rounded-full"
              style={{ backgroundColor: CATEGORY_COLORS[place.category] || '#6366f1' }} />
            <span className="max-w-[120px] truncate">{place.name}</span>
            <button onClick={() => removePlace(place.id)}
              className="text-brand-dim hover:text-red-400 ml-1 cursor-pointer
                opacity-0 group-hover:opacity-100 transition-opacity">
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Plan Route button — appears when 2+ places selected */}
      {selectedPlaces.length >= 2 && !route && (
        <button
          onClick={handlePlanRoute}
          disabled={loading}
          className="mt-3 w-full py-2.5 rounded-xl text-sm font-semibold
            bg-green-500/20 border border-green-500/30 text-green-300
            hover:bg-green-500/30 transition-all cursor-pointer
            disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? '⏳ Planning route...' : '🛣️ Plan Route'}
        </button>
      )}

      {selectedPlaces.length < 2 && (
        <p className="text-xs text-brand-dim mt-2">Select at least 2 places to plan a route</p>
      )}
    </div>
  );
}
```

### 4.10 Frontend — Update App.jsx

```jsx
// Add RouteLine + RouteInfo to the app

import { useState, useEffect } from 'react';
import MapContainer from './components/MapContainer';
import PlaceMarkers from './components/PlaceMarkers';
import RouteLine from './components/RouteLine';
import Sidebar from './components/Sidebar';
import PlaceChips from './components/PlaceChips';
import PlacesList from './components/PlacesList';
import RouteInfo from './components/RouteInfo';
import useMapStore from './store/mapStore';
import api from './services/api';

export default function App() {
  const [places, setPlaces] = useState([]);
  const bbox = useMapStore((s) => s.bbox);

  useEffect(() => {
    if (!bbox) { setPlaces([]); return; }
    api.get('/api/city/places', { params: { bbox: bbox.join(',') } })
      .then((data) => setPlaces(data.results || []))
      .catch(() => setPlaces([]));
  }, [bbox]);

  return (
    <div className="relative w-full h-full">
      <MapContainer />
      <PlaceMarkers places={places} />
      <RouteLine />

      <Sidebar>
        <PlaceChips />
        <RouteInfo />
        <PlacesList />
      </Sidebar>
    </div>
  );
}
```

### 4.11 Frontend — Update tripStore.js

Add `setRoute` if not already there (it's already in Part 1's store, just confirm):

```js
// In tripStore.js — make sure these exist:
route: null,
setRoute: (route) => set({ route }),
```

---

### 🧪 TEST: Route Planning (Frontend)

| Step | What you do | What should happen |
|------|-------------|-------------------|
| 1 | Search "Goa" → select destination | Map flies to Goa, POIs appear |
| 2 | Pick 3 places (chips) | Chips appear. "Plan Route" button shows |
| 3 | Click "🛣️ Plan Route" | Button shows "⏳ Planning route..." |
| 4 | Wait 2-5 seconds | Green dashed line appears on map connecting all places |
| 5 | Below chips | Route info shows: distance, time, segment breakdown |
| 6 | Remove a chip → add new one | Route clears (plan again with new places) |

✅ **If green route line appears, move to Feature 5.**

---

## 5. Feature: Stay Recommendations

> AI finds 5 best stays (hotels/hostels) along the route, ranked by how central they are to your chosen places.

### 5.1 Overpass Service — `backend/src/services/overpass_service.py`

```python
# Queries OpenStreetMap's Overpass API for real hotels near a location
# Completely free, no API key needed

import httpx
from src.config.index import get_settings
from src.config.logger import logger


async def find_hotels_near(lat, lng, radius_km, http_client):
    """
    Find real hotels/hostels near a point using OpenStreetMap data.

    Args:
        lat, lng: center point
        radius_km: search radius in kilometers
        http_client: shared httpx client

    Returns:
        list of hotels with name, lat, lng, type
    """
    settings = get_settings()
    radius_m = int(radius_km * 1000)

    # Overpass QL query — finds hotels, hostels, guest houses
    query = f"""
    [out:json][timeout:15];
    (
      node["tourism"="hotel"](around:{radius_m},{lat},{lng});
      node["tourism"="hostel"](around:{radius_m},{lat},{lng});
      node["tourism"="guest_house"](around:{radius_m},{lat},{lng});
    );
    out body 20;
    """

    try:
        response = await http_client.post(
            settings.overpass_url,
            data={"data": query},
            timeout=20.0,
        )
        response.raise_for_status()
        data = response.json()
    except Exception as e:
        logger.error(f"Overpass API failed: {e}")
        return []

    hotels = []
    for element in data.get("elements", []):
        tags = element.get("tags", {})
        name = tags.get("name", "Unnamed Hotel")

        hotels.append({
            "name": name,
            "lat": element["lat"],
            "lng": element["lon"],
            "type": tags.get("tourism", "hotel"),
            "stars": tags.get("stars", None),
            "phone": tags.get("phone", None),
            "website": tags.get("website", None),
        })

    logger.info(f"Found {len(hotels)} hotels near ({lat}, {lng})")
    return hotels
```

### 5.2 Stay Recommender Agent — `backend/src/agents/stay_recommender.py`

```python
# Takes route places + real hotel data → ranks stays by centrality score (0-100)
# Centrality = how close the stay is to ALL your chosen places

import json
import math
from src.agents.base_agent import BaseAgent


class StayRecommenderAgent(BaseAgent):

    @property
    def name(self):
        return "stay_recommender"

    def build_prompt(self, data):
        """
        data = {
            "places": [{"name": ..., "coordinates": [lng, lat]}, ...],
            "hotels": [{"name": ..., "lat": ..., "lng": ..., "type": ...}, ...],
            "budget_pref": "budget" | "moderate" | "luxury",
            "num_days": 3,
            "num_people": 2,
        }
        """
        places_text = "\n".join(
            [f'- {p["name"]} ({p["coordinates"][0]}, {p["coordinates"][1]})' for p in data["places"]]
        )
        hotels_text = "\n".join(
            [f'- {h["name"]} (lat: {h["lat"]}, lng: {h["lng"]}, type: {h["type"]})' for h in data["hotels"][:15]]
        )

        return f"""You are an Indian travel stay recommender.

The user wants to visit these places:
{places_text}

Here are real hotels/hostels near the route:
{hotels_text}

Budget preference: {data.get("budget_pref", "moderate")}
Trip duration: {data.get("num_days", 3)} days
People: {data.get("num_people", 2)}

For each hotel, calculate a "centralityScore" from 0-100 based on how well-positioned
it is relative to ALL the user's chosen places. A score of 100 means the hotel is
perfectly centered between all places.

Return a JSON array of the top 5 stays, ranked by centralityScore (highest first).
Each item should have:
- "name": hotel name
- "lat": latitude
- "lng": longitude
- "type": hotel/hostel/guest_house
- "centralityScore": 0-100
- "pricePerNight": estimated price in INR for {data.get("budget_pref", "moderate")} tier
- "amenities": ["wifi", "parking", "pool", ...] (realistic for this tier)
- "rating": estimated rating out of 5
- "roomTypes": ["Standard", "Deluxe"] etc.

Return ONLY the JSON array."""

    def parse_response(self, raw_text, data):
        stays = self.extract_json(raw_text)
        return {"stays": stays}
```

### 5.3 Stay Controller — `backend/src/controllers/stay_controller.py`

```python
# 1. Finds center of all route places
# 2. Fetches real hotels from Overpass near that center
# 3. Gives hotels + places to AI agent
# 4. Returns ranked stays

import httpx
from src.agents.stay_recommender import StayRecommenderAgent
from src.services import overpass_service
from src.utils.api_error import ApiError


async def get_stays(places, budget_pref, num_days, num_people, http_client):
    """
    Find and rank the best stays for the given route.

    places = [{"name": ..., "coordinates": [lng, lat]}, ...]
    """
    if len(places) < 2:
        raise ApiError(400, "Need at least 2 places")

    # Step 1: Calculate center point of all places
    avg_lng = sum(p["coordinates"][0] for p in places) / len(places)
    avg_lat = sum(p["coordinates"][1] for p in places) / len(places)

    # Step 2: Fetch real hotels from OpenStreetMap
    hotels = await overpass_service.find_hotels_near(
        lat=avg_lat, lng=avg_lng, radius_km=15, http_client=http_client
    )

    # If Overpass returns no hotels, let the AI generate suggestions
    if not hotels:
        hotels = [{"name": "No real data", "lat": avg_lat, "lng": avg_lng, "type": "hotel"}]

    # Step 3: Ask AI to rank them
    agent = StayRecommenderAgent()
    result = await agent.execute({
        "places": places,
        "hotels": hotels,
        "budget_pref": budget_pref,
        "num_days": num_days,
        "num_people": num_people,
    })

    return result["stays"]
```

### 5.4 Stay Route — Add to `backend/src/routes/trip_routes.py`

Add below the existing `/route` endpoint:

```python
# Add this import at the top of trip_routes.py
from src.controllers import stay_controller


# Add this model below existing models
class StayRequest(BaseModel):
    places: list[PlaceItem]
    budget_pref: str = "moderate"   # budget, moderate, luxury
    num_days: int = 3
    num_people: int = 2


# Add this route below the /route endpoint
@router.post("/stays")
async def get_stays(body: StayRequest, request: Request):
    """
    Get ranked stay recommendations along the route.
    POST /api/trip/stays
    """
    try:
        places = [p.model_dump() for p in body.places]
        stays = await stay_controller.get_stays(
            places, body.budget_pref, body.num_days, body.num_people,
            request.app.state.http_client,
        )
        return {"success": True, "data": stays}
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)
```

---

### 🧪 TEST: Stay Recommendations API

Open Swagger `http://localhost:5000/api-docs` → `POST /api/trip/stays`:

```json
{
  "places": [
    {"name": "Baga Beach", "coordinates": [73.7513, 15.5552]},
    {"name": "Aguada Fort", "coordinates": [73.7735, 15.4922]},
    {"name": "Anjuna Beach", "coordinates": [73.7411, 15.5727]}
  ],
  "budget_pref": "moderate",
  "num_days": 3,
  "num_people": 2
}
```

**Expected output (similar to):**

```json
{
  "success": true,
  "data": [
    {
      "name": "Hotel Calangute Towers",
      "lat": 15.5438,
      "lng": 73.7553,
      "type": "hotel",
      "centralityScore": 88,
      "pricePerNight": 2500,
      "amenities": ["wifi", "parking", "restaurant", "pool"],
      "rating": 4.2,
      "roomTypes": ["Standard", "Deluxe"]
    },
    ...
  ]
}
```

✅ **If you get 5 stays with centralityScores, build the frontend.**

---

### 5.5 Frontend — Stay Pins on Map

**`frontend/src/components/StayMarkers.jsx`**

```jsx
// Draws hotel pins on the map — yellow house icons
// Click a pin to open the detail drawer

import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import useMapStore from '../store/mapStore';

export default function StayMarkers({ stays, onStayClick }) {
  const map = useMapStore((s) => s.map);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!map) return;

    // Remove old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    stays.forEach((stay) => {
      // Create marker element — yellow circle with house emoji
      const el = document.createElement('div');
      el.style.cssText = `
        width: 32px; height: 32px;
        background: #f59e0b;
        border: 2px solid #fff;
        border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        font-size: 16px;
        cursor: pointer;
        box-shadow: 0 2px 8px rgba(245,158,11,0.4);
        transition: transform 0.2s;
      `;
      el.textContent = '🏨';
      el.onmouseenter = () => { el.style.transform = 'scale(1.2)'; };
      el.onmouseleave = () => { el.style.transform = 'scale(1)'; };
      el.onclick = () => onStayClick(stay);

      // Popup with name + score
      const popup = new mapboxgl.Popup({ offset: 20, closeButton: false })
        .setHTML(`
          <div style="font-family:Inter,sans-serif">
            <p style="font-weight:600;font-size:13px">${stay.name}</p>
            <p style="font-size:11px;opacity:0.7">
              Centrality: ${stay.centralityScore}/100 • ₹${stay.pricePerNight}/night
            </p>
          </div>
        `);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([stay.lng, stay.lat])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.push(marker);
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, [map, stays, onStayClick]);

  return null;
}
```

### 5.6 Frontend — Stay Detail Drawer

**`frontend/src/components/StayDrawer.jsx`**

```jsx
// Slides in from the right when a stay pin is clicked
// Shows name, price, centrality score, amenities, room types

import useTripStore from '../store/tripStore';

export default function StayDrawer({ stay, onClose, onSelect }) {
  if (!stay) return null;

  const selectedStay = useTripStore((s) => s.selectedStay);
  const isSelected = selectedStay?.name === stay.name;

  return (
    <div className="fixed top-0 right-0 h-full w-[360px] z-30
      glass rounded-l-2xl shadow-2xl flex flex-col
      animate-[slideLeft_0.3s_ease-out]"
      style={{ animation: 'slideLeft 0.3s ease-out' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3
        border-b border-brand-border/50">
        <h2 className="text-lg font-bold text-brand-text">{stay.name}</h2>
        <button onClick={onClose}
          className="text-brand-dim hover:text-white cursor-pointer text-xl">✕</button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">

        {/* Centrality Score Badge */}
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 border border-amber-500/30
            flex items-center justify-center">
            <span className="text-amber-300 font-bold text-lg">{stay.centralityScore}</span>
          </div>
          <div>
            <p className="text-sm font-medium text-brand-text">Centrality Score</p>
            <p className="text-xs text-brand-dim">
              {stay.centralityScore >= 80 ? '🔥 Excellent location'
                : stay.centralityScore >= 60 ? '👍 Good location'
                : '📍 Decent location'}
            </p>
          </div>
        </div>

        {/* Price */}
        <div className="p-3 rounded-xl bg-brand-card border border-brand-border">
          <p className="text-xs text-brand-dim mb-1">Price per night</p>
          <p className="text-2xl font-bold text-green-400">₹{stay.pricePerNight}</p>
          <p className="text-xs text-brand-dim">{stay.type}</p>
        </div>

        {/* Rating */}
        <div className="flex items-center gap-2">
          <span className="text-yellow-400">{'★'.repeat(Math.round(stay.rating || 4))}</span>
          <span className="text-sm text-brand-muted">{stay.rating || 4.0}/5</span>
        </div>

        {/* Room Types */}
        {stay.roomTypes && (
          <div>
            <p className="text-xs text-brand-dim uppercase tracking-wider mb-2">Room Types</p>
            <div className="flex flex-wrap gap-2">
              {stay.roomTypes.map((room, i) => (
                <span key={i} className="px-3 py-1 rounded-full text-xs
                  bg-brand-card border border-brand-border text-brand-text">
                  {room}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Amenities */}
        {stay.amenities && (
          <div>
            <p className="text-xs text-brand-dim uppercase tracking-wider mb-2">Amenities</p>
            <div className="flex flex-wrap gap-2">
              {stay.amenities.map((a, i) => (
                <span key={i} className="px-2 py-1 rounded-lg text-xs
                  bg-blue-500/10 border border-blue-500/20 text-blue-300">
                  {a}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Select Button */}
      <div className="px-5 py-4 border-t border-brand-border/50">
        <button
          onClick={() => onSelect(stay)}
          disabled={isSelected}
          className={`w-full py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer
            ${isSelected
              ? 'bg-green-500/20 border border-green-500/30 text-green-300'
              : 'bg-brand-blue/20 border border-brand-blue/30 text-blue-300 hover:bg-brand-blue/30'
            }`}
        >
          {isSelected ? '✓ Selected' : '🏨 Select This Stay'}
        </button>
      </div>
    </div>
  );
}
```

Add this CSS animation to `frontend/src/index.css`:

```css
/* Add at the bottom of index.css */
@keyframes slideLeft {
  from { transform: translateX(100%); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
}
```

### 5.7 Frontend — Stay Button + Wiring in App.jsx

**`frontend/src/components/FindStaysButton.jsx`**

```jsx
// Button that appears after route is planned — triggers stay recommendations

import { useState } from 'react';
import useTripStore from '../store/tripStore';
import api from '../services/api';

export default function FindStaysButton() {
  const route = useTripStore((s) => s.route);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const setRecommendedStays = useTripStore((s) => s.setRecommendedStays);
  const recommendedStays = useTripStore((s) => s.recommendedStays);
  const [loading, setLoading] = useState(false);

  if (!route || recommendedStays.length > 0) return null;

  const handleFindStays = async () => {
    setLoading(true);
    try {
      const places = selectedPlaces.map((p) => ({
        name: p.name,
        coordinates: p.coordinates,
      }));

      const res = await api.post('/api/trip/stays', {
        places,
        budget_pref: 'moderate',
        num_days: 3,
        num_people: 2,
      });

      setRecommendedStays(res.data);
    } catch (err) {
      console.error('Finding stays failed:', err);
      alert('Could not find stays. Try again.');
    }
    setLoading(false);
  };

  return (
    <button
      onClick={handleFindStays}
      disabled={loading}
      className="mt-3 w-full py-2.5 rounded-xl text-sm font-semibold
        bg-amber-500/20 border border-amber-500/30 text-amber-300
        hover:bg-amber-500/30 transition-all cursor-pointer
        disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? '⏳ Finding best stays...' : '🏨 Find Stays Along Route'}
    </button>
  );
}
```

### 5.8 Frontend — Update App.jsx with Stays

```jsx
// Replace frontend/src/App.jsx entirely

import { useState, useEffect, useCallback } from 'react';
import MapContainer from './components/MapContainer';
import PlaceMarkers from './components/PlaceMarkers';
import RouteLine from './components/RouteLine';
import StayMarkers from './components/StayMarkers';
import StayDrawer from './components/StayDrawer';
import Sidebar from './components/Sidebar';
import PlaceChips from './components/PlaceChips';
import RouteInfo from './components/RouteInfo';
import FindStaysButton from './components/FindStaysButton';
import PlacesList from './components/PlacesList';
import useMapStore from './store/mapStore';
import useTripStore from './store/tripStore';
import api from './services/api';

export default function App() {
  const [places, setPlaces] = useState([]);
  const [drawerStay, setDrawerStay] = useState(null); // which stay drawer is open
  const bbox = useMapStore((s) => s.bbox);
  const recommendedStays = useTripStore((s) => s.recommendedStays);
  const setSelectedStay = useTripStore((s) => s.setSelectedStay);

  // Fetch POIs when destination changes
  useEffect(() => {
    if (!bbox) { setPlaces([]); return; }
    api.get('/api/city/places', { params: { bbox: bbox.join(',') } })
      .then((data) => setPlaces(data.results || []))
      .catch(() => setPlaces([]));
  }, [bbox]);

  // Stay pin clicked → open drawer
  const handleStayClick = useCallback((stay) => {
    setDrawerStay(stay);
  }, []);

  // Stay selected from drawer
  const handleSelectStay = useCallback((stay) => {
    setSelectedStay(stay);
    setDrawerStay(null);
  }, [setSelectedStay]);

  return (
    <div className="relative w-full h-full">
      <MapContainer />
      <PlaceMarkers places={places} />
      <RouteLine />
      <StayMarkers stays={recommendedStays} onStayClick={handleStayClick} />

      <Sidebar>
        <PlaceChips />
        <RouteInfo />
        <FindStaysButton />
        <PlacesList />
      </Sidebar>

      {/* Stay detail drawer */}
      {drawerStay && (
        <StayDrawer
          stay={drawerStay}
          onClose={() => setDrawerStay(null)}
          onSelect={handleSelectStay}
        />
      )}
    </div>
  );
}
```

---

### 🧪 TEST: Stay Recommendations (Frontend)

| Step | What you do | What should happen |
|------|-------------|-------------------|
| 1 | Search "Goa" → pick 3 places → Plan Route | Green route line appears |
| 2 | "🏨 Find Stays Along Route" button appears | Below route info |
| 3 | Click the button | "⏳ Finding best stays..." for 3-6 seconds |
| 4 | Wait | Yellow hotel pins (🏨) appear on map along the route |
| 5 | Hover a pin | Popup: hotel name + centrality score + price |
| 6 | Click a pin | Drawer slides in from right with full details |
| 7 | Drawer shows | Name, centrality score badge, ₹price, stars, room types, amenities |
| 8 | Click "🏨 Select This Stay" | Drawer closes, stay is stored |

✅ **If drawer works, move to Feature 6.**

---

## 6. Feature: POI Explorer

> After selecting a stay, AI finds 12 nearby attractions along your route — categorized by type (beach, food, nightlife, nature).

### 6.1 POI Explorer Agent — `backend/src/agents/poi_explorer.py`

```python
# Finds interesting places near the selected stay along the route
# Returns 12 POIs with category, travel time from stay, and details

from src.agents.base_agent import BaseAgent


class POIExplorerAgent(BaseAgent):

    @property
    def name(self):
        return "poi_explorer"

    def build_prompt(self, data):
        """
        data = {
            "stay": {"name": ..., "lat": ..., "lng": ...},
            "places": [{"name": ..., "coordinates": [lng, lat]}, ...],
            "destination": "Goa",
        }
        """
        stay = data["stay"]
        places_text = "\n".join([f'- {p["name"]}' for p in data["places"]])

        return f"""You are a local travel expert for {data.get("destination", "India")}.

The traveler is staying at: {stay["name"]} (lat: {stay["lat"]}, lng: {stay["lng"]})

They are visiting these places:
{places_text}

Find 12 interesting points of interest NEAR the stay and ALONG the route.
Mix these categories: beach, food, nightlife, nature, temple, market, cafe.

For each POI, return:
- "name": place name
- "category": one of [beach, food, nightlife, nature, temple, market, cafe]
- "lat": latitude (realistic for {data.get("destination", "the area")})
- "lng": longitude (realistic for {data.get("destination", "the area")})
- "travelTimeFromStay": estimated travel time from stay (e.g., "8 min by bike")
- "description": 1-2 sentence description
- "bestTime": best time to visit (e.g., "Evening 4-7 PM")
- "entryFee": entry fee if any (e.g., "₹50" or "Free")
- "highlights": ["highlight1", "highlight2"]

Return ONLY a JSON array of 12 POIs."""

    def parse_response(self, raw_text, data):
        pois = self.extract_json(raw_text)
        return {"pois": pois}
```

### 6.2 POI Controller — `backend/src/controllers/poi_controller.py`

```python
# Takes selected stay + route places → asks AI for nearby POIs

from src.agents.poi_explorer import POIExplorerAgent
from src.utils.api_error import ApiError


async def get_nearby_pois(stay, places, destination):
    """
    stay = {"name": ..., "lat": ..., "lng": ...}
    places = [{"name": ..., "coordinates": [lng, lat]}, ...]
    destination = "Goa"
    """
    if not stay or not places:
        raise ApiError(400, "Stay and places are required")

    agent = POIExplorerAgent()
    result = await agent.execute({
        "stay": stay,
        "places": places,
        "destination": destination,
    })

    return result["pois"]
```

### 6.3 POI Route — Add to `backend/src/routes/trip_routes.py`

```python
# Add this import at the top
from src.controllers import poi_controller


# Add this model
class StayInfo(BaseModel):
    name: str
    lat: float
    lng: float


class POIRequest(BaseModel):
    stay: StayInfo
    places: list[PlaceItem]
    destination: str = "India"


# Add this route
@router.post("/pois")
async def get_nearby_pois(body: POIRequest, request: Request):
    """
    Get points of interest near the selected stay.
    POST /api/trip/pois
    """
    try:
        stay = body.stay.model_dump()
        places = [p.model_dump() for p in body.places]
        pois = await poi_controller.get_nearby_pois(stay, places, body.destination)
        return {"success": True, "data": pois}
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)
```

---

### 🧪 TEST: POI Explorer API

Open Swagger `http://localhost:5000/api-docs` → `POST /api/trip/pois`:

```json
{
  "stay": {"name": "Hotel Calangute", "lat": 15.5438, "lng": 73.7553},
  "places": [
    {"name": "Baga Beach", "coordinates": [73.7513, 15.5552]},
    {"name": "Aguada Fort", "coordinates": [73.7735, 15.4922]}
  ],
  "destination": "Goa"
}
```

**Expected output (similar to):**

```json
{
  "success": true,
  "data": [
    {
      "name": "Tito's Lane",
      "category": "nightlife",
      "lat": 15.5535,
      "lng": 73.7515,
      "travelTimeFromStay": "5 min by bike",
      "description": "Famous nightlife strip in Baga with clubs and bars.",
      "bestTime": "9 PM - 2 AM",
      "entryFee": "₹500-1500",
      "highlights": ["Live music", "Multiple clubs"]
    },
    ...12 items total
  ]
}
```

✅ **If you get 12 categorized POIs, build the frontend.**

---

### 6.4 Frontend — POI Category Colors

Already in `constants.js` from Part 1. Just confirm these exist:

```js
export const CATEGORY_COLORS = {
  beach: '#22c55e',      // green
  food: '#f97316',       // orange
  nightlife: '#a855f7',  // purple
  nature: '#ef4444',     // red
  temple: '#eab308',     // yellow
  market: '#ec4899',     // pink
  cafe: '#f97316',       // orange (same as food)
  ...
};
```

### 6.5 Frontend — POI Nearby Markers

**`frontend/src/components/POIMarkers.jsx`**

```jsx
// Draws category-colored pins for nearby POIs (after stay is selected)
// Click opens context-aware drawer

import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import useMapStore from '../store/mapStore';
import { CATEGORY_COLORS } from '../utils/constants';

const CATEGORY_EMOJI = {
  beach: '🏖️', food: '🍛', nightlife: '🎵', nature: '🌿',
  temple: '🛕', market: '🛍️', cafe: '☕',
};

export default function POIMarkers({ pois, onPOIClick }) {
  const map = useMapStore((s) => s.map);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    pois.forEach((poi) => {
      const color = CATEGORY_COLORS[poi.category] || '#6366f1';
      const emoji = CATEGORY_EMOJI[poi.category] || '📍';

      const el = document.createElement('div');
      el.style.cssText = `
        width: 28px; height: 28px;
        background: ${color};
        border: 2px solid rgba(255,255,255,0.6);
        border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        font-size: 14px; cursor: pointer;
        box-shadow: 0 2px 8px ${color}60;
        transition: transform 0.2s;
      `;
      el.textContent = emoji;
      el.onmouseenter = () => { el.style.transform = 'scale(1.3)'; };
      el.onmouseleave = () => { el.style.transform = 'scale(1)'; };
      el.onclick = () => onPOIClick(poi);

      const popup = new mapboxgl.Popup({ offset: 16, closeButton: false })
        .setHTML(`
          <div style="font-family:Inter,sans-serif">
            <p style="font-weight:600;font-size:13px">${poi.name}</p>
            <p style="font-size:11px;opacity:0.7;text-transform:capitalize">
              ${poi.category} • ${poi.travelTimeFromStay}
            </p>
          </div>
        `);

      const marker = new mapboxgl.Marker({ element: el })
        .setLngLat([poi.lng, poi.lat])
        .setPopup(popup)
        .addTo(map);

      markersRef.current.push(marker);
    });

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, [map, pois, onPOIClick]);

  return null;
}
```

### 6.6 Frontend — Context-Aware POI Drawer

**`frontend/src/components/POIDrawer.jsx`**

```jsx
// Right drawer for POI details — content changes based on category
// Beach shows best time + entry fee, restaurant shows cuisine, nightlife shows vibe

export default function POIDrawer({ poi, onClose }) {
  if (!poi) return null;

  // Category-specific emoji
  const emoji = {
    beach: '🏖️', food: '🍛', nightlife: '🎵', nature: '🌿',
    temple: '🛕', market: '🛍️', cafe: '☕',
  }[poi.category] || '📍';

  // Category-specific color
  const colors = {
    beach: { bg: 'bg-green-500/10', border: 'border-green-500/20', text: 'text-green-300' },
    food: { bg: 'bg-orange-500/10', border: 'border-orange-500/20', text: 'text-orange-300' },
    nightlife: { bg: 'bg-purple-500/10', border: 'border-purple-500/20', text: 'text-purple-300' },
    nature: { bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-300' },
    temple: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', text: 'text-yellow-300' },
    market: { bg: 'bg-pink-500/10', border: 'border-pink-500/20', text: 'text-pink-300' },
    cafe: { bg: 'bg-orange-500/10', border: 'border-orange-500/20', text: 'text-orange-300' },
  };
  const c = colors[poi.category] || colors.nature;

  return (
    <div className="fixed top-0 right-0 h-full w-[360px] z-30
      glass rounded-l-2xl shadow-2xl flex flex-col"
      style={{ animation: 'slideLeft 0.3s ease-out' }}>

      {/* Header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-3
        border-b border-brand-border/50">
        <div className="flex items-center gap-2">
          <span className="text-2xl">{emoji}</span>
          <h2 className="text-lg font-bold text-brand-text">{poi.name}</h2>
        </div>
        <button onClick={onClose}
          className="text-brand-dim hover:text-white cursor-pointer text-xl">✕</button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">

        {/* Category + Travel Time */}
        <div className="flex gap-3">
          <span className={`px-3 py-1 rounded-full text-xs font-medium capitalize
            ${c.bg} ${c.border} ${c.text} border`}>
            {poi.category}
          </span>
          <span className="px-3 py-1 rounded-full text-xs
            bg-brand-card border border-brand-border text-brand-muted">
            🚗 {poi.travelTimeFromStay}
          </span>
        </div>

        {/* Description */}
        <p className="text-sm text-brand-muted leading-relaxed">
          {poi.description}
        </p>

        {/* Best Time */}
        {poi.bestTime && (
          <div className={`p-3 rounded-xl ${c.bg} border ${c.border}`}>
            <p className="text-xs text-brand-dim mb-1">🕐 Best Time to Visit</p>
            <p className={`text-sm font-medium ${c.text}`}>{poi.bestTime}</p>
          </div>
        )}

        {/* Entry Fee */}
        {poi.entryFee && (
          <div className="p-3 rounded-xl bg-brand-card border border-brand-border">
            <p className="text-xs text-brand-dim mb-1">🎟️ Entry Fee</p>
            <p className="text-sm font-medium text-brand-text">{poi.entryFee}</p>
          </div>
        )}

        {/* Highlights */}
        {poi.highlights && poi.highlights.length > 0 && (
          <div>
            <p className="text-xs text-brand-dim uppercase tracking-wider mb-2">
              ✨ Highlights
            </p>
            <div className="space-y-1">
              {poi.highlights.map((h, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-brand-muted">
                  <span className={c.text}>•</span>
                  <span>{h}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
```

### 6.7 Frontend — Explore POIs Button

**`frontend/src/components/ExplorePOIsButton.jsx`**

```jsx
// Appears after a stay is selected — fetches nearby POIs

import { useState } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

export default function ExplorePOIsButton() {
  const selectedStay = useTripStore((s) => s.selectedStay);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const nearbyPois = useTripStore((s) => s.nearbyPois);
  const setNearbyPois = useTripStore((s) => s.setNearbyPois);
  const destination = useMapStore((s) => s.destination);
  const [loading, setLoading] = useState(false);

  if (!selectedStay || nearbyPois.length > 0) return null;

  const handleExplore = async () => {
    setLoading(true);
    try {
      const places = selectedPlaces.map((p) => ({
        name: p.name,
        coordinates: p.coordinates,
      }));

      const res = await api.post('/api/trip/pois', {
        stay: {
          name: selectedStay.name,
          lat: selectedStay.lat,
          lng: selectedStay.lng,
        },
        places,
        destination: destination?.place_name?.split(',')[0] || 'India',
      });

      setNearbyPois(res.data);
    } catch (err) {
      console.error('POI exploration failed:', err);
      alert('Could not explore POIs. Try again.');
    }
    setLoading(false);
  };

  return (
    <div className="mt-3">
      {/* Selected stay badge */}
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg
        bg-amber-500/10 border border-amber-500/20 mb-2">
        <span>🏨</span>
        <span className="text-sm text-amber-300 font-medium flex-1 truncate">
          Staying at: {selectedStay.name}
        </span>
      </div>

      <button
        onClick={handleExplore}
        disabled={loading}
        className="w-full py-2.5 rounded-xl text-sm font-semibold
          bg-purple-500/20 border border-purple-500/30 text-purple-300
          hover:bg-purple-500/30 transition-all cursor-pointer
          disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? '⏳ Exploring nearby...' : '🧭 Explore Nearby Attractions'}
      </button>
    </div>
  );
}
```

### 6.8 Frontend — Final App.jsx with POIs

```jsx
// Replace frontend/src/App.jsx entirely

import { useState, useEffect, useCallback } from 'react';
import MapContainer from './components/MapContainer';
import PlaceMarkers from './components/PlaceMarkers';
import RouteLine from './components/RouteLine';
import StayMarkers from './components/StayMarkers';
import StayDrawer from './components/StayDrawer';
import POIMarkers from './components/POIMarkers';
import POIDrawer from './components/POIDrawer';
import Sidebar from './components/Sidebar';
import PlaceChips from './components/PlaceChips';
import RouteInfo from './components/RouteInfo';
import FindStaysButton from './components/FindStaysButton';
import ExplorePOIsButton from './components/ExplorePOIsButton';
import PlacesList from './components/PlacesList';
import useMapStore from './store/mapStore';
import useTripStore from './store/tripStore';
import api from './services/api';

export default function App() {
  const [places, setPlaces] = useState([]);
  const [drawerStay, setDrawerStay] = useState(null);
  const [drawerPOI, setDrawerPOI] = useState(null);

  const bbox = useMapStore((s) => s.bbox);
  const recommendedStays = useTripStore((s) => s.recommendedStays);
  const nearbyPois = useTripStore((s) => s.nearbyPois);
  const setSelectedStay = useTripStore((s) => s.setSelectedStay);

  // Fetch POIs when destination changes
  useEffect(() => {
    if (!bbox) { setPlaces([]); return; }
    api.get('/api/city/places', { params: { bbox: bbox.join(',') } })
      .then((data) => setPlaces(data.results || []))
      .catch(() => setPlaces([]));
  }, [bbox]);

  const handleStayClick = useCallback((stay) => {
    setDrawerPOI(null);
    setDrawerStay(stay);
  }, []);

  const handleSelectStay = useCallback((stay) => {
    setSelectedStay(stay);
    setDrawerStay(null);
  }, [setSelectedStay]);

  const handlePOIClick = useCallback((poi) => {
    setDrawerStay(null);
    setDrawerPOI(poi);
  }, []);

  return (
    <div className="relative w-full h-full">
      <MapContainer />
      <PlaceMarkers places={places} />
      <RouteLine />
      <StayMarkers stays={recommendedStays} onStayClick={handleStayClick} />
      <POIMarkers pois={nearbyPois} onPOIClick={handlePOIClick} />

      <Sidebar>
        <PlaceChips />
        <RouteInfo />
        <FindStaysButton />
        <ExplorePOIsButton />
        <PlacesList />
      </Sidebar>

      {/* Drawers */}
      {drawerStay && (
        <StayDrawer
          stay={drawerStay}
          onClose={() => setDrawerStay(null)}
          onSelect={handleSelectStay}
        />
      )}
      {drawerPOI && (
        <POIDrawer
          poi={drawerPOI}
          onClose={() => setDrawerPOI(null)}
        />
      )}
    </div>
  );
}
```

---

### 🧪 TEST: POI Explorer (Frontend)

| Step | What you do | What should happen |
|------|-------------|-------------------|
| 1 | Search "Goa" → pick places → Plan Route → Find Stays | Stays appear on map |
| 2 | Click a stay pin | Stay drawer opens from right |
| 3 | Click "🏨 Select This Stay" | Drawer closes, badge shows "Staying at: ..." |
| 4 | "🧭 Explore Nearby Attractions" button appears | Below the stay badge |
| 5 | Click the button | "⏳ Exploring nearby..." for 3-6 seconds |
| 6 | Wait | Category-colored pins appear on map |
| 7 | Pins are different colors | 🏖️ green=beach, 🍛 orange=food, 🎵 purple=nightlife, 🌿 red=nature |
| 8 | Hover a pin | Popup shows name + category + travel time |
| 9 | Click a food pin | Drawer opens with orange theme, food description, best time, highlights |
| 10 | Click a nightlife pin | Drawer opens with purple theme, nightlife info |
| 11 | Click ✕ on drawer | Drawer closes |

✅ **If all tests pass, Part 2 is complete!**

---

## ✅ Part 2 Complete

| What you built | Backend | Frontend |
|----------------|---------|----------|
| Base Agent (Template Method) | `base_agent.py` | — |
| Route Planner Agent | `POST /api/trip/route` | Green dashed line + RouteInfo |
| OSRM Road Routing | `osrm_service.py` | Real road geometry on map |
| Stay Recommender Agent | `POST /api/trip/stays` | Stay pins + drawer with centrality score |
| Overpass API (real hotels) | `overpass_service.py` | Real hotel data from OpenStreetMap |
| POI Explorer Agent | `POST /api/trip/pois` | Category-colored pins + context-aware drawer |

**3 AI agents working** 🤖 — 4 more to go!

**Next Part covers:**
- Feature 7: Itinerary Builder Agent (day-wise plan)
- Feature 8: Travel Route Agent (origin → destination transport)
- Feature 9: Rental Agent + Budget Agent
- Feature 10: Full Agent Pipeline + Socket.IO streaming

Say **"next"** when ready.
