# TripCraft — Phased Implementation Plan

> AI-powered, map-first trip planning platform for India.
> Built step-by-step: each phase delivers **one complete feature** with backend (model → service → controller → route) + frontend (component + state + map integration).

---

## Architecture Overview

```mermaid
graph TB
    subgraph Frontend["Frontend (React + Vite)"]
        UI[React Components]
        Map[Mapbox GL JS]
        Store[Zustand Store]
        Socket[Socket.io Client]
    end

    subgraph Nginx["Nginx (Port 80)"]
        GW[API Gateway + WebSocket Passthrough]
    end

    subgraph Backend["Backend Microservices"]
        CS[city-service :4001]
        TS[trip-service :4002]
        MS[media-service :4003]
    end

    subgraph AI["AI Layer"]
        LG[LangGraph Orchestrator]
        Groq[Groq API - LLaMA 3.3 70B]
    end

    subgraph External["External APIs"]
        MBX[Mapbox Geocoding + POI]
        OSRM[OSRM Routing]
        OVP[Overpass API]
        UNS[Unsplash Source]
        OWM[OpenWeatherMap]
        NOM[Nominatim]
    end

    UI --> Store
    Map --> Store
    Socket --> Store
    UI --> GW
    Socket --> GW
    GW --> CS
    GW --> TS
    GW --> MS
    TS --> LG
    LG --> Groq
    CS --> MBX
    TS --> OSRM
    TS --> OVP
    TS --> NOM
    MS --> UNS
    MS --> OWM
    MS --> MBX
```

---

## Phase Breakdown (14 Phases)

Each phase is a self-contained, deliverable unit. You code the backend first, then the frontend, then test together.

| Phase | Feature | Backend Service | Frontend |
|-------|---------|----------------|----------|
| **0** | Project scaffolding + env setup | All 3 services + Nginx | Vite + React + Tailwind + Mapbox |
| **1** | Destination search | city-service `GET /api/city/search` | Search bar with autocomplete + map flyTo |
| **2** | Tourist places (POI chips) | city-service `GET /api/city/places` | POI markers on map + selectable chip sidebar |
| **3** | Place search within city | city-service `GET /api/city/places/search` | Search bar inside sidebar for specific places |
| **4** | Route planning (optimal order + road route) | trip-service `GET /api/trip/route` + Route Planner Agent | Dashed green route line on map |
| **5** | Stay recommendations | trip-service (Stay Recommender Agent) | Stay pins on route + detail drawer |
| **6** | POI Explorer (nearby attractions) | trip-service (POI Explorer Agent) | Category-colored pins + context-aware drawer |
| **7** | Itinerary builder | trip-service (Itinerary Builder Agent) | Day-wise itinerary panel |
| **8** | Travel route (origin → destination) | trip-service (Travel Route Agent) | Origin input + transport options panel |
| **9** | Vehicle rentals | trip-service (Rental Agent) | Rental cards panel |
| **10** | Budget calculator | trip-service (Budget Agent) | Budget breakdown panel |
| **11** | Full agent pipeline + Socket.io streaming | trip-service `POST /api/trip/plan` + WebSocket | Real-time plan-building UX |
| **12** | Media service (photos, weather, aerial) | media-service all 3 endpoints | Photos in drawers + weather widget |
| **13** | Nginx gateway + Docker Compose | Nginx config + Dockerfiles | Production build |

---

## Phase 0 — Project Scaffolding & Environment Setup

### What we build
- Monorepo folder structure
- Frontend: Vite + React 18 + Tailwind CSS + Mapbox GL JS + Zustand + Socket.io client
- Backend: 3 FastAPI services with production-grade structure (config, models, services, controllers, routes)
- BaseAgent template for all 7 agents
- Environment files
- Nginx placeholder config

### Folder Structure

```
tripcraft/
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/          # Reusable: Button, Drawer, Chip, Loader
│   │   │   ├── map/             # MapContainer, MapMarker, RouteLayer
│   │   │   ├── search/          # SearchBar, SearchResults
│   │   │   ├── sidebar/         # Sidebar, PlaceChips, StayCard, POICard
│   │   │   ├── itinerary/       # ItineraryPanel, DayCard
│   │   │   ├── transport/       # TransportPanel, TransportCard
│   │   │   ├── budget/          # BudgetPanel, BudgetBreakdown
│   │   │   └── rental/          # RentalPanel, RentalCard
│   │   ├── hooks/               # useDebounce, useSocket, useMapFly
│   │   ├── services/            # api.js (Axios instance), socket.js
│   │   ├── store/               # Zustand stores (tripStore, mapStore, uiStore)
│   │   ├── utils/               # constants, helpers, formatters
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   ├── index.html
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
│
├── backend/
│   ├── city_service/            # Port 4001
│   │   ├── app/
│   │   │   ├── __init__.py
│   │   │   ├── main.py          # FastAPI app factory
│   │   │   ├── config.py        # Settings (Singleton)
│   │   │   ├── models/
│   │   │   │   ├── __init__.py
│   │   │   │   └── city.py      # Pydantic models
│   │   │   ├── services/
│   │   │   │   ├── __init__.py
│   │   │   │   └── mapbox_service.py
│   │   │   ├── controllers/
│   │   │   │   ├── __init__.py
│   │   │   │   └── city_controller.py
│   │   │   └── routes/
│   │   │       ├── __init__.py
│   │   │       └── city_routes.py
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   │
│   ├── trip_service/            # Port 4002
│   │   ├── app/
│   │   │   ├── __init__.py
│   │   │   ├── main.py
│   │   │   ├── config.py
│   │   │   ├── models/
│   │   │   │   ├── __init__.py
│   │   │   │   ├── trip.py
│   │   │   │   └── agent.py
│   │   │   ├── services/
│   │   │   │   ├── __init__.py
│   │   │   │   ├── trip_service.py     # Facade
│   │   │   │   ├── osrm_service.py
│   │   │   │   └── overpass_service.py
│   │   │   ├── agents/
│   │   │   │   ├── __init__.py
│   │   │   │   ├── base_agent.py       # Template Method
│   │   │   │   ├── route_planner.py
│   │   │   │   ├── stay_recommender.py
│   │   │   │   ├── poi_explorer.py
│   │   │   │   ├── itinerary_builder.py
│   │   │   │   ├── travel_route.py
│   │   │   │   ├── rental_agent.py
│   │   │   │   ├── budget_agent.py
│   │   │   │   └── agent_factory.py    # Factory pattern
│   │   │   ├── graph/
│   │   │   │   ├── __init__.py
│   │   │   │   ├── nodes.py            # LangGraph nodes (Strategy)
│   │   │   │   └── orchestrator.py     # LangGraph graph definition
│   │   │   ├── controllers/
│   │   │   │   ├── __init__.py
│   │   │   │   └── trip_controller.py
│   │   │   ├── routes/
│   │   │   │   ├── __init__.py
│   │   │   │   └── trip_routes.py
│   │   │   └── sockets/
│   │   │       ├── __init__.py
│   │   │       └── trip_socket.py
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   │
│   └── media_service/           # Port 4003
│       ├── app/
│       │   ├── __init__.py
│       │   ├── main.py
│       │   ├── config.py
│       │   ├── models/
│       │   │   ├── __init__.py
│       │   │   └── media.py
│       │   ├── services/
│       │   │   ├── __init__.py
│       │   │   ├── unsplash_service.py
│       │   │   ├── weather_service.py
│       │   │   └── aerial_service.py
│       │   ├── controllers/
│       │   │   ├── __init__.py
│       │   │   └── media_controller.py
│       │   └── routes/
│       │       ├── __init__.py
│       │       └── media_routes.py
│       ├── requirements.txt
│       └── Dockerfile
│
├── nginx/
│   └── nginx.conf
├── docker-compose.yml
├── .env
├── .env.example
└── README.md
```

### Design Patterns Applied in Phase 0

| Pattern | Where | Why |
|---------|-------|-----|
| Singleton | `config.py` in each service | One config instance across entire service lifecycle |
| Template Method | `base_agent.py` | Common execution skeleton all 7 agents override |
| Factory | `agent_factory.py` | Centralized agent + LLM instantiation |
| MVC | Each service's models/services/controllers/routes | Separation of concerns |
| Facade | `trip_service.py` | Hides LangGraph complexity behind single method |

### Files Delivered in Phase 0

**Backend (per service):**
- `config.py` — Pydantic Settings with env vars (Singleton)
- `main.py` — FastAPI app factory with CORS, lifespan, health check
- `base_agent.py` — Abstract BaseAgent with `build_prompt()`, `parse_response()`, `execute()` (Template Method)
- `agent_factory.py` — Creates any agent + Groq LLM instance (Factory)
- Empty model/service/controller/route files with docstrings

**Frontend:**
- Full Vite + React + Tailwind + Mapbox setup
- Zustand stores (tripStore, mapStore, uiStore) with initial state
- Axios instance with base URL + interceptors
- Socket.io client singleton
- MapContainer component showing India-centered Mapbox map
- Basic layout: fullscreen map + collapsible sidebar

---

## Phase 1 — Destination Search

### What we build
User types any Indian city/destination → Mapbox Geocoding API returns live matches → user selects one → map flies to that destination.

### Backend

#### Model: `city.py`
```python
class CitySearchResult(BaseModel):
    place_name: str
    center: list[float]  # [lng, lat]
    bbox: list[float] | None  # [sw_lng, sw_lat, ne_lng, ne_lat]
    state: str | None
    place_type: str
```

#### Service: `mapbox_service.py`
- `search_destinations(query: str) -> list[CitySearchResult]`
- Calls Mapbox Geocoding API with `country=IN`, `types=place,locality`
- Returns top 5 matches

#### Controller: `city_controller.py`
- `search(query: str) -> list[CitySearchResult]`
- Validates query length ≥ 2
- Delegates to service

#### Route: `city_routes.py`
- `GET /api/city/search?q=goa` → returns `list[CitySearchResult]`

### Frontend
- `SearchBar` component with debounced input (300ms)
- Dropdown showing matching destinations with state name
- On select: map flies to destination, bbox stored in Zustand
- `useDebounce` custom hook

---

## Phase 2 — Tourist Places (POI Chips)

### What we build
After destination selection, fetch tourist POIs within the city bbox → show as markers on map → user picks 2-5 as chips in sidebar.

### Backend

#### Model: `city.py` (extended)
```python
class PlaceResult(BaseModel):
    id: str
    name: str
    category: str  # beach, fort, temple, waterfall, market, etc.
    coordinates: list[float]  # [lng, lat]
    address: str | None
```

#### Service: `mapbox_service.py` (extended)
- `get_places(bbox: str) -> list[PlaceResult]`
- Calls Mapbox POI API with bbox and tourism-related categories

#### Route
- `GET /api/city/places?bbox=73.5,14.5,74.5,15.7` → returns `list[PlaceResult]`

### Frontend
- POI markers rendered on map with category icons
- Sidebar shows POI list → click to add as selected chip (max 5)
- Selected chips panel at top of sidebar
- Map markers highlight when selected
- Zustand `tripStore.selectedPlaces` array

---

## Phase 3 — Place Search Within City

### Backend
- `GET /api/city/places/search?q=baga+beach&bbox=...` → search specific place

### Frontend
- Search input inside sidebar to find places not in default list
- Results appear in sidebar, selectable as chips

---

## Phase 4 — Route Planning

### Backend
- `GET /api/trip/route` with places + bbox
- **Route Planner Agent** (first real agent!) finds optimal visit order
- OSRM draws actual road route, returns GeoJSON

### Frontend
- Dashed green polyline on map connecting all selected places
- Drive times between stops shown as labels
- Route auto-updates when places are added/removed

---

## Phase 5 — Stay Recommendations

### Backend
- **Stay Recommender Agent** returns 5 stays ranked by centralityScore
- Overpass API for real hotel data

### Frontend
- Stay pins on map along the route
- Click opens right drawer with photos, price, amenities, centralityScore badge
- Select a stay → stored in Zustand

---

## Phase 6 — POI Explorer

### Backend
- **POI Explorer Agent** finds 12 nearby POIs categorized by type
- Travel time from stay via OSRM

### Frontend
- Category-colored pins (green=beach, orange=food, purple=nightlife, red=nature)
- Click opens context-aware drawer (different content per category)
- "Add as stop" button on each POI

---

## Phase 7 — Itinerary Builder

### Backend
- **Itinerary Builder Agent** organizes all stops into balanced days

### Frontend
- Day-wise itinerary panel in sidebar
- Drag-to-reorder stops within/between days
- Duration estimates per stop

---

## Phase 8 — Travel Route (Origin → Destination)

### Backend
- **Travel Route Agent** — distance-intelligent transport suggestions
- Nominatim geocodes origin city

### Frontend
- Origin city input
- Transport options panel (car/bus/train/flight based on distance)
- Nearest entry point highlighted on map

---

## Phase 9 — Vehicle Rentals

### Backend
- **Rental Agent** — bikes, cars, cabs with pricing

### Frontend
- Rental cards panel with vehicle images, prices, mileage

---

## Phase 10 — Budget Calculator

### Backend
- **Budget Agent** — full cost breakdown

### Frontend
- Budget breakdown panel
- Per-person cost
- Live recalculation on any decision change

---

## Phase 11 — Full Agent Pipeline + Real-Time Streaming

### Backend
- `POST /api/trip/plan` triggers full LangGraph pipeline
- Socket.io emits `agentUpdate` as each agent completes

### Frontend
- "Plan My Trip" button triggers full pipeline
- Real-time loading states per agent
- Results appear on map sequentially as agents finish

---

## Phase 12 — Media Service

### Backend
- `GET /api/media/photo?q=baga+beach+goa`
- `GET /api/media/weather?city=goa`
- `GET /api/media/aerial?lat=15.5&lng=73.8&zoom=14`

### Frontend
- Photos in all drawers (stays, POIs)
- Weather widget on map
- Aerial view toggle

---

## Phase 13 — Nginx + Docker

- `nginx.conf` routing all `/api/city/*`, `/api/trip/*`, `/api/media/*`
- WebSocket passthrough for Socket.io
- Dockerfile per service
- `docker-compose.yml` orchestrating everything

---

## Verification Plan

### Per-Phase Testing
- Each backend endpoint tested with `httpx` / Postman
- Each frontend feature manually verified in browser
- Integration tested: frontend ↔ backend via dev proxy

### End-to-End
- Full flow: search "Goa" → select places → see route → pick stay → explore POIs → build itinerary → add origin → see transport → see rentals → see budget
- Socket.io streaming verified with browser DevTools

### Production Build
- `docker-compose up` starts all services
- Nginx correctly proxies all routes
- Frontend production build serves from Nginx

---

> [!IMPORTANT]
> **How we'll work together:** I will deliver **one phase at a time** as a complete, working document. Each phase includes the exact code for every file (backend model → service → controller → route, then frontend component → store → hook). You type the code, test it, and tell me "next" when ready for the next phase.

> [!NOTE]
> **API Keys Required Before Phase 1:**
> - `MAPBOX_TOKEN` — [mapbox.com](https://mapbox.com) (free tier)
> - `GROQ_API_KEY` — [console.groq.com](https://console.groq.com) (free tier, needed from Phase 4)
> - `OPENWEATHER_KEY` — [openweathermap.org](https://openweathermap.org) (free tier, needed from Phase 12)
> - `LANGCHAIN_API_KEY` — [smith.langchain.com](https://smith.langchain.com) (optional, for observability)

## Open Questions

> [!IMPORTANT]
> 1. **Do you have all API keys ready?** Specifically MAPBOX_TOKEN and GROQ_API_KEY — these are needed earliest.
> 2. **Python version?** I'll target Python 3.11+. Confirm if you have a different version.
> 3. **Node version?** I'll target Node 18+. Confirm if you have a different version.
> 4. **Do you want me to start with Phase 0 (scaffolding) immediately after approval?** Or do you want to review the plan first and make changes?
> 5. **Tailwind CSS version preference?** The spec says Tailwind CSS — should I use v3 (stable) or v4 (latest)?
