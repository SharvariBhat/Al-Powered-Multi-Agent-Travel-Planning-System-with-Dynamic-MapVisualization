# TripCraft — Part 3 (Itinerary + Transport + Rentals + Budget)

> **Prerequisite:** Parts 1 and 2 must be fully working.
> This part adds the final 4 AI agents — completing all 7.

---

## What We Built So Far (Parts 1 & 2)

| Part | Feature | Agent | API |
|------|---------|-------|-----|
| 1 | City Search | — | `GET /api/city/search` |
| 1 | Tourist Places | — | `GET /api/city/places` |
| 1 | Place Search | — | `GET /api/city/places/search` |
| 2 | Route Planning | Route Planner ✅ | `POST /api/trip/route` |
| 2 | Stay Recommendations | Stay Recommender ✅ | `POST /api/trip/stays` |
| 2 | POI Explorer | POI Explorer ✅ | `POST /api/trip/pois` |

## What We Build in Part 3

| Feature | Agent | API |
|---------|-------|-----|
| Itinerary Builder | Itinerary Builder ✅ | `POST /api/trip/itinerary` |
| Travel Route | Travel Route ✅ | `POST /api/trip/transport` |
| Vehicle Rentals | Rental ✅ | `POST /api/trip/rentals` |
| Budget Calculator | Budget ✅ | `POST /api/trip/budget` |

After this part, **all 7 agents are done**.

---

## Before You Start — Update tripStore.js

Add these new state fields to your store. Open `frontend/src/store/tripStore.js` and add:

```js
// Add these to the create() function in tripStore.js

  // Itinerary
  itinerary: [],
  setItinerary: (itinerary) => set({ itinerary }),

  // Trip settings
  numDays: 3,
  setNumDays: (numDays) => set({ numDays }),
  numPeople: 2,
  setNumPeople: (numPeople) => set({ numPeople }),
  budgetPref: 'moderate',
  setBudgetPref: (budgetPref) => set({ budgetPref }),

  // Transport
  originCity: '',
  setOriginCity: (originCity) => set({ originCity }),
  transportOptions: [],
  setTransportOptions: (transportOptions) => set({ transportOptions }),

  // Rentals
  rentalOptions: [],
  setRentalOptions: (rentalOptions) => set({ rentalOptions }),

  // Budget
  budgetBreakdown: null,
  setBudgetBreakdown: (budgetBreakdown) => set({ budgetBreakdown }),
```

Your full tripStore.js should now look like:

```js
import { create } from 'zustand';

const useTripStore = create((set) => ({
  // Places (from Part 1)
  selectedPlaces: [],
  addPlace: (place) => set((state) => {
    if (state.selectedPlaces.length >= 5) return state;
    if (state.selectedPlaces.some((p) => p.id === place.id)) return state;
    return { selectedPlaces: [...state.selectedPlaces, place] };
  }),
  removePlace: (id) => set((state) => ({
    selectedPlaces: state.selectedPlaces.filter((p) => p.id !== id),
  })),
  clearPlaces: () => set({ selectedPlaces: [] }),

  // Route (from Part 2)
  route: null,
  setRoute: (route) => set({ route }),

  // Stays (from Part 2)
  recommendedStays: [],
  setRecommendedStays: (recommendedStays) => set({ recommendedStays }),
  selectedStay: null,
  setSelectedStay: (selectedStay) => set({ selectedStay }),

  // Nearby POIs (from Part 2)
  nearbyPois: [],
  setNearbyPois: (nearbyPois) => set({ nearbyPois }),

  // Itinerary (Part 3)
  itinerary: [],
  setItinerary: (itinerary) => set({ itinerary }),

  // Trip settings (Part 3)
  numDays: 3,
  setNumDays: (numDays) => set({ numDays }),
  numPeople: 2,
  setNumPeople: (numPeople) => set({ numPeople }),
  budgetPref: 'moderate',
  setBudgetPref: (budgetPref) => set({ budgetPref }),

  // Transport (Part 3)
  originCity: '',
  setOriginCity: (originCity) => set({ originCity }),
  transportOptions: [],
  setTransportOptions: (transportOptions) => set({ transportOptions }),

  // Rentals (Part 3)
  rentalOptions: [],
  setRentalOptions: (rentalOptions) => set({ rentalOptions }),

  // Budget (Part 3)
  budgetBreakdown: null,
  setBudgetBreakdown: (budgetBreakdown) => set({ budgetBreakdown }),
}));

export default useTripStore;
```

---

## 7. Feature: Itinerary Builder

> Takes all selected stops + number of days → organizes into a balanced day-wise plan.
> Knows Dudhsagar needs a full day, beach is an evening activity, max 4-5 stops per day.

### 7.1 Itinerary Builder Agent — `backend/src/agents/itinerary_builder.py`

```python
# Takes all stops (selected places + added POIs) and number of days
# Returns a balanced day-wise itinerary with durations per stop

from src.agents.base_agent import BaseAgent


class ItineraryBuilderAgent(BaseAgent):

    @property
    def name(self):
        return "itinerary_builder"

    def build_prompt(self, data):
        """
        data = {
            "places": [{"name": ..., "category": ...}, ...],
            "pois": [{"name": ..., "category": ...}, ...],   # optional added POIs
            "num_days": 3,
            "stay_name": "Hotel XYZ",
        }
        """
        # Combine places + any extra POIs into one list
        all_stops = []
        for p in data.get("places", []):
            all_stops.append(f'- {p["name"]} ({p.get("category", "attraction")})')
        for p in data.get("pois", []):
            all_stops.append(f'- {p["name"]} ({p.get("category", "attraction")})')

        stops_text = "\n".join(all_stops)
        num_days = data.get("num_days", 3)
        stay = data.get("stay_name", "the hotel")

        return f"""You are an expert Indian trip itinerary planner.

The traveler is staying at: {stay}
Trip duration: {num_days} days

All stops to visit:
{stops_text}

Create a balanced day-wise itinerary. Rules:
1. Maximum 4-5 stops per day
2. Group nearby stops on the same day
3. Waterfalls, treks, long drives = full day or half day activity
4. Beaches are best in morning or evening (1-2 hours)
5. Markets and food streets are evening activities (1-2 hours)
6. Temples and forts are morning activities (1-2 hours)
7. Nightlife is obviously at night (2-3 hours)
8. Start each day from the hotel, end at the hotel
9. Include lunch and dinner breaks

Return ONLY a JSON array where each item is one day:
[
  {{
    "day": 1,
    "title": "North Goa Beaches",
    "stops": [
      {{
        "name": "Baga Beach",
        "time": "8:00 AM",
        "duration": "2 hours",
        "activity": "Swimming and sunbathing",
        "tip": "Arrive early to avoid crowds"
      }}
    ]
  }}
]

Return ONLY the JSON array, no other text."""

    def parse_response(self, raw_text, data):
        itinerary = self.extract_json(raw_text)
        return {"itinerary": itinerary}
```

### 7.2 Itinerary Controller — `backend/src/controllers/itinerary_controller.py`

```python
# Calls the Itinerary Builder Agent with all stops

from src.agents.itinerary_builder import ItineraryBuilderAgent
from src.utils.api_error import ApiError


async def build_itinerary(places, pois, num_days, stay_name):
    """
    Build a day-wise itinerary from selected places and POIs.

    places = [{"name": ..., "category": ...}, ...]
    pois = [{"name": ..., "category": ...}, ...]  (extra stops user added)
    num_days = 3
    stay_name = "Hotel Calangute"
    """
    if not places or len(places) == 0:
        raise ApiError(400, "At least 1 place is required")

    if num_days < 1 or num_days > 14:
        raise ApiError(400, "Number of days must be between 1 and 14")

    agent = ItineraryBuilderAgent()
    result = await agent.execute({
        "places": places,
        "pois": pois or [],
        "num_days": num_days,
        "stay_name": stay_name or "the hotel",
    })

    return result["itinerary"]
```

### 7.3 Itinerary Route — Add to `backend/src/routes/trip_routes.py`

Add below existing routes:

```python
# Add this import at the top
from src.controllers import itinerary_controller


# Add this request model
class StopItem(BaseModel):
    name: str
    category: str = "attraction"


class ItineraryRequest(BaseModel):
    places: list[StopItem]           # selected places
    pois: list[StopItem] = []       # extra POIs the user added
    num_days: int = 3
    stay_name: str = "the hotel"


# Add this route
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
```

---

### 🧪 TEST: Itinerary Builder API

Open Swagger `http://localhost:5000/api-docs` → `POST /api/trip/itinerary`:

```json
{
  "places": [
    {"name": "Baga Beach", "category": "beach"},
    {"name": "Aguada Fort", "category": "fort"},
    {"name": "Dudhsagar Falls", "category": "waterfall"},
    {"name": "Anjuna Flea Market", "category": "market"}
  ],
  "pois": [
    {"name": "Tito's Lane", "category": "nightlife"},
    {"name": "Curlies Beach Shack", "category": "food"}
  ],
  "num_days": 3,
  "stay_name": "Hotel Calangute Towers"
}
```

**Expected output (similar to):**

```json
{
  "success": true,
  "data": [
    {
      "day": 1,
      "title": "North Goa Beaches & Nightlife",
      "stops": [
        {
          "name": "Baga Beach",
          "time": "8:00 AM",
          "duration": "2 hours",
          "activity": "Swimming and sunbathing",
          "tip": "Arrive early to avoid crowds"
        },
        {
          "name": "Aguada Fort",
          "time": "11:00 AM",
          "duration": "1.5 hours",
          "activity": "Exploring the fort and lighthouse",
          "tip": "Carry water, it's a walk uphill"
        },
        {
          "name": "Curlies Beach Shack",
          "time": "1:00 PM",
          "duration": "1.5 hours",
          "activity": "Lunch with ocean view",
          "tip": "Try the fish thali"
        },
        {
          "name": "Tito's Lane",
          "time": "9:00 PM",
          "duration": "3 hours",
          "activity": "Nightlife and clubs",
          "tip": "Entry fees vary by club"
        }
      ]
    },
    {
      "day": 2,
      "title": "Dudhsagar Falls Day Trip",
      "stops": []
    },
    {
      "day": 3,
      "title": "Markets & Departure",
      "stops": []
    }
  ]
}
```

**Test edge case — 1 day, many stops:**

```json
{
  "places": [
    {"name": "Baga Beach", "category": "beach"},
    {"name": "Calangute Beach", "category": "beach"},
    {"name": "Aguada Fort", "category": "fort"},
    {"name": "Chapora Fort", "category": "fort"},
    {"name": "Anjuna Market", "category": "market"}
  ],
  "num_days": 1,
  "stay_name": "Hotel XYZ"
}
```

**Expected:** All stops packed into 1 day, logically ordered.

✅ **If itinerary looks balanced, build the frontend.**

---

### 7.4 Frontend — ItineraryPanel Component

**`frontend/src/components/ItineraryPanel.jsx`**

```jsx
// Shows the day-wise itinerary in the sidebar
// Each day is a collapsible card with stops inside

import { useState } from 'react';
import useTripStore from '../store/tripStore';

// Category emoji mapping
const EMOJI = {
  beach: '🏖️', fort: '🏰', temple: '🛕', waterfall: '💧',
  market: '🛍️', food: '🍛', nightlife: '🎵', nature: '🌿',
  cafe: '☕', museum: '🏛️', park: '🌳', attraction: '📍',
};

export default function ItineraryPanel() {
  const itinerary = useTripStore((s) => s.itinerary);
  const [expandedDay, setExpandedDay] = useState(1); // first day open by default

  if (!itinerary || itinerary.length === 0) return null;

  return (
    <div className="mt-5">
      <h3 className="text-xs font-semibold text-brand-dim uppercase tracking-wider mb-3">
        📋 Day-wise Itinerary
      </h3>

      <div className="space-y-2">
        {itinerary.map((day) => (
          <div key={day.day}
            className="rounded-xl border border-brand-border/50 overflow-hidden">

            {/* Day Header — click to expand/collapse */}
            <button
              onClick={() => setExpandedDay(expandedDay === day.day ? null : day.day)}
              className="w-full flex items-center justify-between px-4 py-3
                bg-brand-card/60 hover:bg-brand-card transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-lg bg-brand-blue/20 text-brand-blue
                  flex items-center justify-center text-xs font-bold">
                  D{day.day}
                </span>
                <div className="text-left">
                  <p className="text-sm font-medium text-brand-text">{day.title}</p>
                  <p className="text-xs text-brand-dim">{day.stops?.length || 0} stops</p>
                </div>
              </div>
              <span className="text-brand-dim text-xs">
                {expandedDay === day.day ? '▲' : '▼'}
              </span>
            </button>

            {/* Stops — shown when expanded */}
            {expandedDay === day.day && (
              <div className="px-4 py-3 space-y-3 bg-brand-dark/30">
                {day.stops?.map((stop, i) => (
                  <div key={i} className="flex gap-3">
                    {/* Timeline dot + line */}
                    <div className="flex flex-col items-center">
                      <span className="text-lg">{EMOJI[stop.category] || '📍'}</span>
                      {i < day.stops.length - 1 && (
                        <div className="w-px flex-1 bg-brand-border/40 mt-1" />
                      )}
                    </div>

                    {/* Stop info */}
                    <div className="flex-1 pb-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-medium text-brand-text">{stop.name}</p>
                        <span className="text-xs text-brand-blue">{stop.time}</span>
                      </div>
                      <p className="text-xs text-brand-muted mt-0.5">{stop.activity}</p>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-xs text-brand-dim">⏱️ {stop.duration}</span>
                        {stop.tip && (
                          <span className="text-xs text-amber-400/70">💡 {stop.tip}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
```

### 7.5 Frontend — Build Itinerary Button

**`frontend/src/components/BuildItineraryButton.jsx`**

```jsx
// Appears after stay + POIs are done — triggers itinerary generation

import { useState } from 'react';
import useTripStore from '../store/tripStore';
import api from '../services/api';

export default function BuildItineraryButton() {
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const nearbyPois = useTripStore((s) => s.nearbyPois);
  const selectedStay = useTripStore((s) => s.selectedStay);
  const itinerary = useTripStore((s) => s.itinerary);
  const setItinerary = useTripStore((s) => s.setItinerary);
  const numDays = useTripStore((s) => s.numDays);
  const setNumDays = useTripStore.getState().setNumDays;
  const [loading, setLoading] = useState(false);

  // Only show after stay is selected and no itinerary yet
  if (!selectedStay || itinerary.length > 0) return null;

  const handleBuild = async () => {
    setLoading(true);
    try {
      const places = selectedPlaces.map((p) => ({
        name: p.name,
        category: p.category,
      }));

      // Include any POIs the user might want
      const pois = nearbyPois.slice(0, 6).map((p) => ({
        name: p.name,
        category: p.category,
      }));

      const res = await api.post('/api/trip/itinerary', {
        places,
        pois,
        num_days: numDays,
        stay_name: selectedStay.name,
      });

      setItinerary(res.data);
    } catch (err) {
      console.error('Itinerary build failed:', err);
      alert('Could not build itinerary. Try again.');
    }
    setLoading(false);
  };

  return (
    <div className="mt-3">
      {/* Days selector */}
      <div className="flex items-center gap-2 mb-2">
        <span className="text-xs text-brand-dim">Trip days:</span>
        {[2, 3, 4, 5, 7].map((d) => (
          <button key={d}
            onClick={() => useTripStore.getState().setNumDays(d)}
            className={`px-2.5 py-1 rounded-lg text-xs cursor-pointer transition-all
              ${numDays === d
                ? 'bg-brand-blue/20 border border-brand-blue/40 text-brand-blue'
                : 'bg-brand-card border border-brand-border text-brand-dim hover:text-white'
              }`}
          >
            {d}D
          </button>
        ))}
      </div>

      <button
        onClick={handleBuild}
        disabled={loading}
        className="w-full py-2.5 rounded-xl text-sm font-semibold
          bg-blue-500/20 border border-blue-500/30 text-blue-300
          hover:bg-blue-500/30 transition-all cursor-pointer
          disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {loading ? '⏳ Building itinerary...' : '📋 Build Day-wise Itinerary'}
      </button>
    </div>
  );
}
```

### 7.6 Frontend — Update App.jsx

Add the new imports and components:

```jsx
// Add these imports to App.jsx
import ItineraryPanel from './components/ItineraryPanel';
import BuildItineraryButton from './components/BuildItineraryButton';
```

Your `<Sidebar>` children should now look like:

```jsx
<Sidebar>
  <PlaceChips />
  <RouteInfo />
  <FindStaysButton />
  <ExplorePOIsButton />
  <BuildItineraryButton />
  <ItineraryPanel />
  <PlacesList />
</Sidebar>
```

---

### 🧪 TEST: Itinerary Builder (Frontend)

| Step | What you do | What should happen |
|------|-------------|-------------------|
| 1 | Complete flow: search → places → route → stays → explore POIs | All previous features working |
| 2 | "📋 Build Day-wise Itinerary" button appears | After POIs are loaded |
| 3 | Click day selector (2D, 3D, 5D, etc.) | Changes number of days |
| 4 | Click "📋 Build Day-wise Itinerary" | Loading for 3-6 seconds |
| 5 | Wait | Day cards appear in sidebar |
| 6 | Day 1 is expanded | Shows stops with times, durations, tips |
| 7 | Click Day 2 header | Day 2 expands, Day 1 collapses |
| 8 | Each stop shows | Emoji + name + time + duration + activity + tip |
| 9 | Timeline lines connect stops | Vertical line between stops within a day |

✅ **If itinerary shows balanced days, move to Feature 8.**

---

## 8. Feature: Travel Route (Origin → Destination)

> User enters origin city → agent calculates distance → shows smart transport options.
> Under 300km = car/bus. 300-800km = train/bus/flight. Over 800km = flight primary.

### 8.1 Nominatim Service — `backend/src/services/nominatim_service.py`

```python
# Geocodes a city name to lat/lng using Nominatim (free, no API key)
# Also calculates straight-line distance between two points

import math
import httpx
from src.config.logger import logger


async def geocode_city(city_name, http_client):
    """
    Convert a city name to lat/lng using Nominatim.
    Example: "Bangalore" → {"lat": 12.97, "lng": 77.59}
    """
    url = "https://nominatim.openstreetmap.org/search"
    params = {
        "q": f"{city_name}, India",
        "format": "json",
        "limit": 1,
        "countrycodes": "in",
    }
    headers = {
        "User-Agent": "TripCraft/1.0 (student-project)",  # Nominatim requires this
    }

    try:
        response = await http_client.get(url, params=params, headers=headers)
        response.raise_for_status()
        data = response.json()

        if not data:
            return None

        return {
            "lat": float(data[0]["lat"]),
            "lng": float(data[0]["lon"]),
            "display_name": data[0].get("display_name", city_name),
        }
    except Exception as e:
        logger.error(f"Nominatim geocoding failed for '{city_name}': {e}")
        return None


def calculate_distance_km(lat1, lng1, lat2, lng2):
    """
    Calculate straight-line distance between two points using Haversine formula.
    Returns distance in kilometers.
    """
    R = 6371  # Earth's radius in km

    lat1_rad = math.radians(lat1)
    lat2_rad = math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lng = math.radians(lng2 - lng1)

    a = (math.sin(delta_lat / 2) ** 2 +
         math.cos(lat1_rad) * math.cos(lat2_rad) * math.sin(delta_lng / 2) ** 2)
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return round(R * c, 1)
```

### 8.2 Travel Route Agent — `backend/src/agents/travel_route.py`

```python
# Distance-intelligent transport recommender
# < 300km → car, bus, cab
# 300-800km → train, bus, flight
# > 800km → flight primary, train secondary

from src.agents.base_agent import BaseAgent


class TravelRouteAgent(BaseAgent):

    @property
    def name(self):
        return "travel_route"

    def build_prompt(self, data):
        """
        data = {
            "origin": "Bangalore",
            "destination": "Goa",
            "distance_km": 560,
            "origin_coords": {"lat": 12.97, "lng": 77.59},
            "dest_coords": {"lat": 15.49, "lng": 73.83},
        }
        """
        distance = data["distance_km"]
        origin = data["origin"]
        destination = data["destination"]

        # Distance-based instructions
        if distance < 300:
            mode_hint = """Distance is SHORT (under 300km).
Show these transport modes: car, KSRTC/state bus, cab.
Do NOT show flights. Trains are optional."""
        elif distance < 800:
            mode_hint = """Distance is MEDIUM (300-800km).
Show these transport modes: train, bus, flight.
Show popular trains with real train names/numbers if possible."""
        else:
            mode_hint = """Distance is LONG (over 800km).
Show these transport modes: flight (PRIMARY), train (secondary).
Do NOT show bus. Show popular airlines and routes."""

        return f"""You are an Indian travel transport expert.

Origin: {origin}
Destination: {destination}
Straight-line distance: {distance} km

{mode_hint}

Return a JSON object with:
{{
  "distance_km": {distance},
  "distance_category": "short" or "medium" or "long",
  "recommended_entry_point": "nearest airport/station to destination",
  "options": [
    {{
      "mode": "train" / "flight" / "bus" / "car" / "cab",
      "name": "Rajdhani Express 12345" or "IndiGo" or "KSRTC Airavat",
      "duration": "8 hours" or "1.5 hours",
      "price_range": "₹500-800" or "₹3000-5000",
      "frequency": "Daily" or "3 per day",
      "booking_platform": "IRCTC" or "MakeMyTrip" or "RedBus",
      "tip": "Book 2 weeks in advance for best prices"
    }}
  ]
}}

Include 4-6 realistic options ranked by convenience.
Return ONLY the JSON object."""

    def parse_response(self, raw_text, data):
        result = self.extract_json(raw_text)
        return {"transport": result}
```

### 8.3 Transport Controller — `backend/src/controllers/transport_controller.py`

```python
# 1. Geocodes origin city using Nominatim
# 2. Calculates distance to destination
# 3. Passes distance to Travel Route Agent for smart recommendations

import httpx
from src.agents.travel_route import TravelRouteAgent
from src.services import nominatim_service
from src.utils.api_error import ApiError


async def get_transport_options(origin, dest_lat, dest_lng, destination_name, http_client):
    """
    Get distance-intelligent transport options from origin to destination.

    origin = "Bangalore"
    dest_lat, dest_lng = destination coordinates
    destination_name = "Goa"
    """
    # Step 1: Geocode the origin city
    origin_coords = await nominatim_service.geocode_city(origin, http_client)
    if not origin_coords:
        raise ApiError(400, f"Could not find city: {origin}")

    # Step 2: Calculate distance
    distance_km = nominatim_service.calculate_distance_km(
        origin_coords["lat"], origin_coords["lng"],
        dest_lat, dest_lng,
    )

    # Step 3: Ask AI for transport options
    agent = TravelRouteAgent()
    result = await agent.execute({
        "origin": origin,
        "destination": destination_name,
        "distance_km": distance_km,
        "origin_coords": origin_coords,
        "dest_coords": {"lat": dest_lat, "lng": dest_lng},
    })

    transport = result["transport"]
    transport["origin_coords"] = origin_coords
    return transport
```

### 8.4 Transport Route — Add to `backend/src/routes/trip_routes.py`

```python
# Add this import at the top
from src.controllers import transport_controller


# Add this model
class TransportRequest(BaseModel):
    origin: str                 # "Bangalore", "Delhi", "Hubli"
    dest_lat: float             # destination latitude
    dest_lng: float             # destination longitude
    destination_name: str = "destination"  # "Goa"


# Add this route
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
```

---

### 🧪 TEST: Travel Route API

Open Swagger `http://localhost:5000/api-docs` → `POST /api/trip/transport`:

**Test 1 — Short distance (< 300km):**

```json
{
  "origin": "Hubli",
  "dest_lat": 15.49,
  "dest_lng": 73.83,
  "destination_name": "Goa"
}
```

**Expected:** Car, KSRTC bus, cab options. NO flights.

**Test 2 — Medium distance (300-800km):**

```json
{
  "origin": "Bangalore",
  "dest_lat": 15.49,
  "dest_lng": 73.83,
  "destination_name": "Goa"
}
```

**Expected:** Train, bus, flight options. Real train names like "Vasco Express".

**Test 3 — Long distance (> 800km):**

```json
{
  "origin": "Delhi",
  "dest_lat": 15.49,
  "dest_lng": 73.83,
  "destination_name": "Goa"
}
```

**Expected:** Flight as PRIMARY, train as secondary. NO bus.

✅ **If distance-intelligent transport works, build the frontend.**

---

### 8.5 Frontend — TransportPanel Component

**`frontend/src/components/TransportPanel.jsx`**

```jsx
// Shows transport options from origin to destination
// Includes origin input + distance badge + transport cards

import { useState } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

// Mode emoji + colors
const MODE_STYLES = {
  flight: { emoji: '✈️', bg: 'bg-sky-500/10', border: 'border-sky-500/20', text: 'text-sky-300' },
  train: { emoji: '🚂', bg: 'bg-orange-500/10', border: 'border-orange-500/20', text: 'text-orange-300' },
  bus: { emoji: '🚌', bg: 'bg-green-500/10', border: 'border-green-500/20', text: 'text-green-300' },
  car: { emoji: '🚗', bg: 'bg-blue-500/10', border: 'border-blue-500/20', text: 'text-blue-300' },
  cab: { emoji: '🚕', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', text: 'text-yellow-300' },
};

export default function TransportPanel() {
  const [origin, setOrigin] = useState('');
  const [loading, setLoading] = useState(false);
  const [transportData, setTransportData] = useState(null);

  const destination = useMapStore((s) => s.destination);
  const itinerary = useTripStore((s) => s.itinerary);
  const setOriginCity = useTripStore((s) => s.setOriginCity);
  const setTransportOptions = useTripStore((s) => s.setTransportOptions);

  // Only show after itinerary is built
  if (!itinerary || itinerary.length === 0) return null;

  const handleSearch = async () => {
    if (origin.trim().length < 2) return;

    setLoading(true);
    try {
      const destCenter = destination?.center;
      const res = await api.post('/api/trip/transport', {
        origin: origin.trim(),
        dest_lat: destCenter?.[1] || 15.49,
        dest_lng: destCenter?.[0] || 73.83,
        destination_name: destination?.place_name?.split(',')[0] || 'destination',
      });

      setTransportData(res.data);
      setOriginCity(origin.trim());
      setTransportOptions(res.data.options || []);
    } catch (err) {
      console.error('Transport search failed:', err);
      alert('Could not find transport options. Try again.');
    }
    setLoading(false);
  };

  return (
    <div className="mt-5">
      <h3 className="text-xs font-semibold text-brand-dim uppercase tracking-wider mb-3">
        🚀 How to Get There
      </h3>

      {/* Origin Input */}
      <div className="flex gap-2 mb-3">
        <input
          type="text"
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Your city (e.g., Bangalore)"
          className="flex-1 px-3 py-2 rounded-lg text-sm
            bg-brand-card border border-brand-border text-brand-text
            placeholder-brand-dim focus:outline-none focus:border-brand-blue/40"
        />
        <button
          onClick={handleSearch}
          disabled={loading || origin.trim().length < 2}
          className="px-4 py-2 rounded-lg text-sm font-medium
            bg-brand-blue/20 border border-brand-blue/30 text-brand-blue
            hover:bg-brand-blue/30 transition-all cursor-pointer
            disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? '⏳' : 'Go'}
        </button>
      </div>

      {/* Results */}
      {transportData && (
        <div className="space-y-3">
          {/* Distance Badge */}
          <div className="flex items-center gap-3 px-3 py-2 rounded-lg
            bg-brand-card/60 border border-brand-border/40">
            <span className="text-lg">📏</span>
            <div>
              <p className="text-sm font-medium text-brand-text">
                {transportData.distance_km} km from {origin}
              </p>
              <p className="text-xs text-brand-dim capitalize">
                {transportData.distance_category} distance
                {transportData.recommended_entry_point &&
                  ` • Entry: ${transportData.recommended_entry_point}`}
              </p>
            </div>
          </div>

          {/* Transport Options */}
          {transportData.options?.map((opt, i) => {
            const style = MODE_STYLES[opt.mode] || MODE_STYLES.bus;
            return (
              <div key={i}
                className={`p-3 rounded-xl ${style.bg} border ${style.border}`}>
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{style.emoji}</span>
                    <p className={`text-sm font-medium ${style.text}`}>{opt.name}</p>
                  </div>
                  <span className="text-xs text-brand-muted">{opt.duration}</span>
                </div>
                <div className="flex items-center gap-3 mt-1">
                  <span className="text-xs text-brand-text font-medium">{opt.price_range}</span>
                  <span className="text-xs text-brand-dim">• {opt.frequency}</span>
                </div>
                {opt.booking_platform && (
                  <p className="text-xs text-brand-dim mt-1">
                    📱 Book on: {opt.booking_platform}
                  </p>
                )}
                {opt.tip && (
                  <p className="text-xs text-amber-400/70 mt-1">💡 {opt.tip}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
```

### 8.6 Frontend — Add TransportPanel to App.jsx

Add to your imports and Sidebar children:

```jsx
import TransportPanel from './components/TransportPanel';

// Inside <Sidebar>, after ItineraryPanel:
<Sidebar>
  <PlaceChips />
  <RouteInfo />
  <FindStaysButton />
  <ExplorePOIsButton />
  <BuildItineraryButton />
  <ItineraryPanel />
  <TransportPanel />
  <PlacesList />
</Sidebar>
```

---

### 🧪 TEST: Transport (Frontend)

| Step | What you do | What should happen |
|------|-------------|-------------------|
| 1 | Complete full flow up to itinerary | Itinerary showing in sidebar |
| 2 | "🚀 How to Get There" section appears | Below the itinerary |
| 3 | Type "Hubli" + click Go | Shows car, bus, cab options (short distance) |
| 4 | Clear → type "Bangalore" + Go | Shows train, bus, flight (medium distance) |
| 5 | Clear → type "Delhi" + Go | Shows flight primary, train secondary (long distance) |
| 6 | Each card shows | Emoji, name, duration, price, frequency, booking platform, tip |
| 7 | Distance badge shows | "560 km from Bangalore — medium distance" |

✅ **If distance-smart transport works, move to Feature 9.**

---

## 9. Feature: Vehicle Rentals

> Shows local vehicle rentals at the destination — bikes, cars, cabs with pricing.

### 9.1 Rental Agent — `backend/src/agents/rental_agent.py`

```python
# Generates local vehicle rental options at the destination
# Bikes (Activa, Bullet, Pulsar), Cars (hatchback, SUV), Cabs

from src.agents.base_agent import BaseAgent


class RentalAgent(BaseAgent):

    @property
    def name(self):
        return "rental"

    def build_prompt(self, data):
        """
        data = {
            "destination": "Goa",
            "num_days": 3,
            "num_people": 2,
            "budget_pref": "moderate",
        }
        """
        dest = data.get("destination", "the destination")
        days = data.get("num_days", 3)
        people = data.get("num_people", 2)
        budget = data.get("budget_pref", "moderate")

        return f"""You are a local vehicle rental expert for {dest}, India.

Trip details:
- Destination: {dest}
- Duration: {days} days
- People: {people}
- Budget: {budget}

Generate realistic local vehicle rental options available in {dest}.

Return a JSON array with these categories of vehicles:

1. Scooters/Bikes — Activa, Pulsar, Royal Enfield Bullet, etc.
2. Cars — Hatchback (Swift/i10), Sedan (Dzire), SUV (Innova/Ertiga)
3. Cabs — Per km rate options

Each item should have:
- "type": "bike" / "car" / "cab"
- "name": "Honda Activa 125" or "Maruti Swift" etc.
- "pricePerDay": price in INR (realistic for {budget} tier)
- "deposit": security deposit in INR
- "fuelType": "petrol" / "diesel" / "electric"
- "mileage": "40 kmpl" etc.
- "bestFor": "Solo riders" / "Couples" / "Families" etc.
- "includes": ["Helmet", "Insurance"] etc.
- "tip": useful rental tip

Return 6-8 options covering all types. Return ONLY the JSON array."""

    def parse_response(self, raw_text, data):
        rentals = self.extract_json(raw_text)
        return {"rentals": rentals}
```

### 9.2 Rental Controller — `backend/src/controllers/rental_controller.py`

```python
# Calls the Rental Agent

from src.agents.rental_agent import RentalAgent
from src.utils.api_error import ApiError


async def get_rentals(destination, num_days, num_people, budget_pref):
    agent = RentalAgent()
    result = await agent.execute({
        "destination": destination,
        "num_days": num_days,
        "num_people": num_people,
        "budget_pref": budget_pref,
    })
    return result["rentals"]
```

### 9.3 Rental Route — Add to `backend/src/routes/trip_routes.py`

```python
# Add import
from src.controllers import rental_controller


# Add model
class RentalRequest(BaseModel):
    destination: str = "Goa"
    num_days: int = 3
    num_people: int = 2
    budget_pref: str = "moderate"


# Add route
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
```

---

### 🧪 TEST: Rentals API

Open Swagger → `POST /api/trip/rentals`:

```json
{
  "destination": "Goa",
  "num_days": 3,
  "num_people": 2,
  "budget_pref": "moderate"
}
```

**Expected output (similar to):**

```json
{
  "success": true,
  "data": [
    {
      "type": "bike",
      "name": "Honda Activa 125",
      "pricePerDay": 400,
      "deposit": 2000,
      "fuelType": "petrol",
      "mileage": "45 kmpl",
      "bestFor": "Couples, solo riders",
      "includes": ["Helmet", "Basic insurance"],
      "tip": "Check brakes before riding on hilly roads"
    },
    {
      "type": "bike",
      "name": "Royal Enfield Bullet 350",
      "pricePerDay": 1200,
      "deposit": 5000,
      "fuelType": "petrol",
      "mileage": "30 kmpl",
      "bestFor": "Long rides, groups",
      "includes": ["Helmet", "Saddle bags available"],
      "tip": "Best for Dudhsagar and South Goa rides"
    },
    {
      "type": "car",
      "name": "Maruti Swift (Hatchback)",
      "pricePerDay": 1800,
      "deposit": 5000,
      "fuelType": "petrol",
      "mileage": "22 kmpl",
      "bestFor": "Small families, couples",
      "includes": ["Insurance", "Unlimited km"],
      "tip": "Ideal for North Goa exploration"
    }
  ]
}
```

✅ **If 6-8 rental options returned, build the frontend.**

---

### 9.4 Frontend — RentalPanel Component

**`frontend/src/components/RentalPanel.jsx`**

```jsx
// Shows vehicle rental cards — bikes, cars, cabs
// Auto-fetches after transport section is done

import { useState, useEffect } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

const TYPE_STYLES = {
  bike: { emoji: '🏍️', label: 'Bike/Scooter' },
  car: { emoji: '🚗', label: 'Car' },
  cab: { emoji: '🚕', label: 'Cab Service' },
};

export default function RentalPanel() {
  const [loading, setLoading] = useState(false);
  const [rentals, setRentals] = useState([]);
  const [filter, setFilter] = useState('all'); // all, bike, car, cab

  const transportOptions = useTripStore((s) => s.transportOptions);
  const destination = useMapStore((s) => s.destination);
  const numDays = useTripStore((s) => s.numDays);
  const numPeople = useTripStore((s) => s.numPeople);
  const budgetPref = useTripStore((s) => s.budgetPref);
  const setRentalOptions = useTripStore((s) => s.setRentalOptions);

  // Fetch rentals when transport options are loaded
  useEffect(() => {
    if (transportOptions.length === 0 || rentals.length > 0) return;

    const fetchRentals = async () => {
      setLoading(true);
      try {
        const res = await api.post('/api/trip/rentals', {
          destination: destination?.place_name?.split(',')[0] || 'destination',
          num_days: numDays,
          num_people: numPeople,
          budget_pref: budgetPref,
        });
        setRentals(res.data);
        setRentalOptions(res.data);
      } catch (err) {
        console.error('Rentals fetch failed:', err);
      }
      setLoading(false);
    };

    fetchRentals();
  }, [transportOptions]);

  if (transportOptions.length === 0) return null;

  const filtered = filter === 'all'
    ? rentals
    : rentals.filter((r) => r.type === filter);

  return (
    <div className="mt-5">
      <h3 className="text-xs font-semibold text-brand-dim uppercase tracking-wider mb-3">
        🚗 Local Rentals
      </h3>

      {loading && (
        <p className="text-sm text-brand-dim text-center py-4 animate-pulse">
          ⏳ Finding rental options...
        </p>
      )}

      {!loading && rentals.length > 0 && (
        <>
          {/* Filter tabs */}
          <div className="flex gap-1.5 mb-3">
            {['all', 'bike', 'car', 'cab'].map((t) => (
              <button key={t}
                onClick={() => setFilter(t)}
                className={`px-3 py-1 rounded-lg text-xs cursor-pointer transition-all capitalize
                  ${filter === t
                    ? 'bg-brand-blue/20 border border-brand-blue/40 text-brand-blue'
                    : 'bg-brand-card border border-brand-border text-brand-dim hover:text-white'
                  }`}
              >
                {t === 'all' ? '🔄 All' : `${TYPE_STYLES[t]?.emoji} ${TYPE_STYLES[t]?.label}`}
              </button>
            ))}
          </div>

          {/* Rental cards */}
          <div className="space-y-2 max-h-[300px] overflow-y-auto">
            {filtered.map((r, i) => {
              const style = TYPE_STYLES[r.type] || TYPE_STYLES.car;
              return (
                <div key={i}
                  className="p-3 rounded-xl bg-brand-card/50 border border-brand-border/40
                    hover:border-brand-blue/30 transition-all">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{style.emoji}</span>
                      <p className="text-sm font-medium text-brand-text">{r.name}</p>
                    </div>
                    <span className="text-sm font-bold text-green-400">
                      ₹{r.pricePerDay}/day
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-2 mt-2 text-xs text-brand-dim">
                    <span>⛽ {r.fuelType}</span>
                    <span>📏 {r.mileage}</span>
                    <span>💰 Deposit: ₹{r.deposit}</span>
                  </div>

                  <p className="text-xs text-brand-muted mt-1.5">
                    👥 {r.bestFor}
                  </p>

                  {r.includes && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {r.includes.map((inc, j) => (
                        <span key={j} className="text-xs px-2 py-0.5 rounded
                          bg-green-500/10 text-green-300/80">
                          ✓ {inc}
                        </span>
                      ))}
                    </div>
                  )}

                  {r.tip && (
                    <p className="text-xs text-amber-400/60 mt-1.5">💡 {r.tip}</p>
                  )}

                  {/* Total for trip */}
                  <div className="mt-2 pt-2 border-t border-brand-border/30
                    flex items-center justify-between">
                    <span className="text-xs text-brand-dim">{numDays} days total</span>
                    <span className="text-sm font-semibold text-green-300">
                      ₹{r.pricePerDay * numDays}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
```

### 9.5 Frontend — Add to App.jsx

```jsx
import RentalPanel from './components/RentalPanel';

// Inside <Sidebar>, after TransportPanel:
<Sidebar>
  <PlaceChips />
  <RouteInfo />
  <FindStaysButton />
  <ExplorePOIsButton />
  <BuildItineraryButton />
  <ItineraryPanel />
  <TransportPanel />
  <RentalPanel />
  <PlacesList />
</Sidebar>
```

---

### 🧪 TEST: Rentals (Frontend)

| Step | What you do | What should happen |
|------|-------------|-------------------|
| 1 | Complete flow → enter origin → get transport | Transport cards visible |
| 2 | Wait 2-3 seconds | Rental section auto-loads below transport |
| 3 | "🚗 Local Rentals" heading appears | With filter tabs: All, Bike, Car, Cab |
| 4 | Click "🏍️ Bike/Scooter" tab | Shows only bikes (Activa, Bullet, etc.) |
| 5 | Click "🚗 Car" tab | Shows only cars (Swift, Innova, etc.) |
| 6 | Click "🔄 All" | Shows everything |
| 7 | Each card shows | Name, ₹/day, fuel, mileage, deposit, includes, tip |
| 8 | Bottom of each card | "3 days total: ₹3600" (price × days) |

✅ **If rental cards show, move to Feature 10.**

---

## 10. Feature: Budget Calculator

> Takes ALL decisions from the session → calculates full trip cost → per person split.

### 10.1 Budget Agent — `backend/src/agents/budget_agent.py`

```python
# Calculates total trip cost from all decisions
# Stay + transport + rental + food + activities

from src.agents.base_agent import BaseAgent


class BudgetAgent(BaseAgent):

    @property
    def name(self):
        return "budget"

    def build_prompt(self, data):
        """
        data = {
            "destination": "Goa",
            "num_days": 3,
            "num_people": 2,
            "budget_pref": "moderate",
            "stay": {"name": ..., "pricePerNight": 2500},
            "transport": {"mode": "train", "price_range": "₹500-800"},
            "rental": {"name": "Activa", "pricePerDay": 400},
            "places": ["Baga Beach", "Aguada Fort", "Dudhsagar Falls"],
        }
        """
        dest = data.get("destination", "destination")
        days = data.get("num_days", 3)
        people = data.get("num_people", 2)
        budget = data.get("budget_pref", "moderate")
        stay = data.get("stay", {})
        transport = data.get("transport", {})
        rental = data.get("rental", {})
        places = data.get("places", [])

        places_text = ", ".join(places) if places else "various tourist spots"

        return f"""You are a trip budget calculator for India.

Trip details:
- Destination: {dest}
- Duration: {days} days / {days - 1} nights
- People: {people}
- Budget tier: {budget}

Chosen stay: {stay.get("name", "hotel")} at ₹{stay.get("pricePerNight", 2000)}/night
Transport: {transport.get("mode", "unknown")} — {transport.get("price_range", "unknown")}
Local rental: {rental.get("name", "none")} at ₹{rental.get("pricePerDay", 0)}/day
Places to visit: {places_text}

Calculate a DETAILED budget breakdown. Return a JSON object:
{{
  "stay": {{
    "name": "{stay.get("name", "hotel")}",
    "perNight": {stay.get("pricePerNight", 2000)},
    "nights": {days - 1},
    "total": <perNight * nights>
  }},
  "transport": {{
    "mode": "{transport.get("mode", "unknown")}",
    "perPerson": <estimated cost per person>,
    "total": <cost for all {people} people>
  }},
  "rental": {{
    "name": "{rental.get("name", "none")}",
    "perDay": {rental.get("pricePerDay", 0)},
    "days": {days},
    "total": <perDay * days>
  }},
  "food": {{
    "perDayPerPerson": <realistic for {budget} tier>,
    "total": <perDay * days * people>
  }},
  "activities": {{
    "items": [
      {{"name": "Dudhsagar jeep safari", "cost": 400}},
      {{"name": "Aguada Fort entry", "cost": 50}}
    ],
    "total": <sum of all activity costs * people>
  }},
  "miscellaneous": {{
    "description": "Tips, snacks, water, sunscreen, etc.",
    "total": <realistic estimate>
  }},
  "grandTotal": <sum of all totals>,
  "perPerson": <grandTotal / {people}>
}}

Be realistic with Indian prices for {budget} tier.
Return ONLY the JSON object."""

    def parse_response(self, raw_text, data):
        budget = self.extract_json(raw_text)
        return {"budget": budget}
```

### 10.2 Budget Controller — `backend/src/controllers/budget_controller.py`

```python
# Calls the Budget Agent with all session data

from src.agents.budget_agent import BudgetAgent
from src.utils.api_error import ApiError


async def calculate_budget(destination, num_days, num_people, budget_pref,
                           stay, transport, rental, places):
    agent = BudgetAgent()
    result = await agent.execute({
        "destination": destination,
        "num_days": num_days,
        "num_people": num_people,
        "budget_pref": budget_pref,
        "stay": stay or {},
        "transport": transport or {},
        "rental": rental or {},
        "places": places or [],
    })
    return result["budget"]
```

### 10.3 Budget Route — Add to `backend/src/routes/trip_routes.py`

```python
# Add import
from src.controllers import budget_controller
from typing import Optional


# Add models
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


# Add route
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
```

---

### 🧪 TEST: Budget API

Open Swagger → `POST /api/trip/budget`:

```json
{
  "destination": "Goa",
  "num_days": 3,
  "num_people": 2,
  "budget_pref": "moderate",
  "stay": {"name": "Hotel Calangute", "pricePerNight": 2500},
  "transport": {"mode": "train", "price_range": "₹500-800"},
  "rental": {"name": "Honda Activa", "pricePerDay": 400},
  "places": ["Baga Beach", "Aguada Fort", "Dudhsagar Falls"]
}
```

**Expected output (similar to):**

```json
{
  "success": true,
  "data": {
    "stay": { "name": "Hotel Calangute", "perNight": 2500, "nights": 2, "total": 5000 },
    "transport": { "mode": "train", "perPerson": 650, "total": 1300 },
    "rental": { "name": "Honda Activa", "perDay": 400, "days": 3, "total": 1200 },
    "food": { "perDayPerPerson": 800, "total": 4800 },
    "activities": {
      "items": [
        { "name": "Dudhsagar jeep safari", "cost": 400 },
        { "name": "Aguada Fort entry", "cost": 50 }
      ],
      "total": 900
    },
    "miscellaneous": { "description": "Tips, snacks, water", "total": 1000 },
    "grandTotal": 14200,
    "perPerson": 7100
  }
}
```

**Test with different budgets:**
- Change `budget_pref` to `"budget"` → cheaper food, basic activities
- Change to `"luxury"` → premium food, more activities

✅ **If budget breakdown looks realistic, build the frontend.**

---

### 10.4 Frontend — BudgetPanel Component

**`frontend/src/components/BudgetPanel.jsx`**

```jsx
// Shows full budget breakdown with visual bars
// Auto-fetches when rentals are loaded

import { useState, useEffect } from 'react';
import useTripStore from '../store/tripStore';
import useMapStore from '../store/mapStore';
import api from '../services/api';

const CATEGORY_STYLES = {
  stay: { emoji: '🏨', color: '#f59e0b' },
  transport: { emoji: '🚀', color: '#3b82f6' },
  rental: { emoji: '🚗', color: '#22c55e' },
  food: { emoji: '🍛', color: '#f97316' },
  activities: { emoji: '🎟️', color: '#a855f7' },
  miscellaneous: { emoji: '🛍️', color: '#64748b' },
};

export default function BudgetPanel() {
  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(false);

  const rentalOptions = useTripStore((s) => s.rentalOptions);
  const selectedStay = useTripStore((s) => s.selectedStay);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const transportOptions = useTripStore((s) => s.transportOptions);
  const numDays = useTripStore((s) => s.numDays);
  const numPeople = useTripStore((s) => s.numPeople);
  const budgetPref = useTripStore((s) => s.budgetPref);
  const destination = useMapStore((s) => s.destination);
  const setBudgetBreakdown = useTripStore((s) => s.setBudgetBreakdown);

  // Fetch budget when rentals are loaded
  useEffect(() => {
    if (rentalOptions.length === 0 || budget) return;

    const fetchBudget = async () => {
      setLoading(true);
      try {
        const firstTransport = transportOptions[0] || {};
        const firstRental = rentalOptions[0] || {};

        const res = await api.post('/api/trip/budget', {
          destination: destination?.place_name?.split(',')[0] || 'destination',
          num_days: numDays,
          num_people: numPeople,
          budget_pref: budgetPref,
          stay: selectedStay
            ? { name: selectedStay.name, pricePerNight: selectedStay.pricePerNight || 2000 }
            : { name: 'Hotel', pricePerNight: 2000 },
          transport: {
            mode: firstTransport.mode || 'train',
            price_range: firstTransport.price_range || '₹500-1000',
          },
          rental: {
            name: firstRental.name || 'None',
            pricePerDay: firstRental.pricePerDay || 0,
          },
          places: selectedPlaces.map((p) => p.name),
        });

        setBudget(res.data);
        setBudgetBreakdown(res.data);
      } catch (err) {
        console.error('Budget calculation failed:', err);
      }
      setLoading(false);
    };

    fetchBudget();
  }, [rentalOptions]);

  if (rentalOptions.length === 0) return null;

  return (
    <div className="mt-5">
      <h3 className="text-xs font-semibold text-brand-dim uppercase tracking-wider mb-3">
        💰 Trip Budget
      </h3>

      {loading && (
        <p className="text-sm text-brand-dim text-center py-4 animate-pulse">
          ⏳ Calculating budget...
        </p>
      )}

      {budget && (
        <div className="space-y-3">
          {/* Grand Total Card */}
          <div className="p-4 rounded-xl bg-gradient-to-br from-brand-blue/20 to-purple-500/20
            border border-brand-blue/30 text-center">
            <p className="text-xs text-brand-dim mb-1">Total Trip Cost</p>
            <p className="text-3xl font-bold text-white">
              ₹{budget.grandTotal?.toLocaleString('en-IN')}
            </p>
            <p className="text-sm text-brand-blue mt-1">
              ₹{budget.perPerson?.toLocaleString('en-IN')} per person
            </p>
            <p className="text-xs text-brand-dim mt-0.5">
              {numPeople} people • {numDays} days
            </p>
          </div>

          {/* Category Breakdown */}
          {['stay', 'transport', 'rental', 'food', 'activities', 'miscellaneous'].map((key) => {
            const item = budget[key];
            if (!item) return null;

            const style = CATEGORY_STYLES[key];
            const total = item.total || 0;
            const percentage = budget.grandTotal
              ? Math.round((total / budget.grandTotal) * 100)
              : 0;

            return (
              <div key={key}
                className="p-3 rounded-xl bg-brand-card/50 border border-brand-border/40">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <span>{style.emoji}</span>
                    <span className="text-sm text-brand-text capitalize">{key}</span>
                  </div>
                  <span className="text-sm font-semibold text-brand-text">
                    ₹{total.toLocaleString('en-IN')}
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full h-1.5 bg-brand-border/30 rounded-full mt-1.5">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: style.color,
                    }}
                  />
                </div>

                {/* Details */}
                <p className="text-xs text-brand-dim mt-1">
                  {key === 'stay' && item.perNight &&
                    `₹${item.perNight}/night × ${item.nights} nights`}
                  {key === 'transport' && item.mode &&
                    `${item.mode} • ₹${item.perPerson}/person`}
                  {key === 'rental' && item.perDay &&
                    `₹${item.perDay}/day × ${item.days} days`}
                  {key === 'food' && item.perDayPerPerson &&
                    `₹${item.perDayPerPerson}/person/day`}
                  {key === 'activities' && item.items &&
                    `${item.items.length} activities`}
                  {key === 'miscellaneous' &&
                    (item.description || 'Tips, snacks, etc.')}
                  {' '}• {percentage}%
                </p>
              </div>
            );
          })}

          {/* Activity breakdown */}
          {budget.activities?.items && budget.activities.items.length > 0 && (
            <div className="px-3">
              <p className="text-xs text-brand-dim mb-1.5">Activity details:</p>
              {budget.activities.items.map((act, i) => (
                <div key={i}
                  className="flex justify-between text-xs text-brand-muted py-0.5">
                  <span>• {act.name}</span>
                  <span>₹{act.cost}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
```

### 10.5 Frontend — Final App.jsx (Part 3 complete)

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
import BuildItineraryButton from './components/BuildItineraryButton';
import ItineraryPanel from './components/ItineraryPanel';
import TransportPanel from './components/TransportPanel';
import RentalPanel from './components/RentalPanel';
import BudgetPanel from './components/BudgetPanel';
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
        <BuildItineraryButton />
        <ItineraryPanel />
        <TransportPanel />
        <RentalPanel />
        <BudgetPanel />
        <PlacesList />
      </Sidebar>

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

### 🧪 TEST: Budget Calculator (Frontend)

| Step | What you do | What should happen |
|------|-------------|-------------------|
| 1 | Complete full flow → transport → rentals load | Rental cards visible |
| 2 | Wait 2-4 seconds | "💰 Trip Budget" auto-calculates below rentals |
| 3 | Grand total card | Shows ₹14,200 (or similar) with gradient background |
| 4 | Per person split | Shows ₹7,100 per person |
| 5 | Stay row | "₹2500/night × 2 nights" with amber progress bar |
| 6 | Food row | "₹800/person/day" with orange progress bar |
| 7 | Activities section | Lists individual activities with costs |
| 8 | Each bar width | Proportional to percentage of total |

✅ **If budget breakdown shows realistically, Part 3 is complete!**

---

## ✅ Part 3 Complete — All 7 Agents Done!

| What you built | Agent # | Backend | Frontend |
|----------------|---------|---------|----------|
| Itinerary Builder | 4 of 7 | `POST /api/trip/itinerary` | Day cards with timeline |
| Travel Route | 5 of 7 | `POST /api/trip/transport` | Origin input + smart transport cards |
| Vehicle Rentals | 6 of 7 | `POST /api/trip/rentals` | Bike/car/cab cards with filter |
| Budget Calculator | 7 of 7 | `POST /api/trip/budget` | Full breakdown with % bars |

### All 7 AI Agents ✅

| # | Agent | Status |
|---|-------|--------|
| 1 | Route Planner | ✅ Part 2 |
| 2 | Stay Recommender | ✅ Part 2 |
| 3 | POI Explorer | ✅ Part 2 |
| 4 | Itinerary Builder | ✅ Part 3 |
| 5 | Travel Route | ✅ Part 3 |
| 6 | Rental | ✅ Part 3 |
| 7 | Budget | ✅ Part 3 |

---

**Next Part (Part 4 — Final) covers:**
- Feature 11: Full Agent Pipeline + Socket.IO real-time streaming (one-click "Plan My Trip")
- Feature 12: Media Service (Unsplash photos, OpenWeatherMap weather, aerial images)
- Feature 13: Nginx + Docker Compose (production deployment)

Say **"next"** when ready.
