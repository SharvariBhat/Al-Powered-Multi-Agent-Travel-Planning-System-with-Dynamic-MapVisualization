# 🗺️ TripCraft — Complete Project Blueprint & Frontend Redesign Specification

---

## 1. Project Idea & Core Vision

### What is TripCraft?
**TripCraft** is an AI-powered, **map-first** trip planning system designed specifically for India. Unlike traditional booking platforms (MakeMyTrip, Goibibo) where users fill search forms and browse static hotel lists, TripCraft turns the **interactive map into the entire user interface**.

### The Core USP
1. **The Map is the UI**: Everything — searching destinations, selecting attractions, seeing optimized driving lines, previewing stays, exploring nearby POIs, and breaking down budgets — lives visually on the map.
2. **7 Specialized AI Agents**: Seven independent AI agents coordinate sequentially or in real-time via WebSockets (Socket.IO) to plan a complete end-to-end itinerary.
3. **100% Free & Open Ecosystem**: Built completely with open-source and free APIs (OpenStreetMap, Nominatim, Overpass API, OSRM, Open-Meteo, Unsplash). **Zero commercial vendor lock-in (no Mapbox, no Google Maps billing, no Foursquare API keys needed).**

---

## 2. Multi-Agent AI System Architecture

```
                               ┌────────────────────────┐
                               │   User Enters Places   │
                               └───────────┬────────────┘
                                           │
                                           ▼
                               ┌────────────────────────┐
                               │ 1. Route Planner Agent │ ──► (OSRM Road Routing)
                               └───────────┬────────────┘
                                           │
                                           ▼
                               ┌────────────────────────┐
                               │2. Stay Recommender Ag. │ ──► (Overpass OSM Hotels)
                               └───────────┬────────────┘
                                           │
                                           ▼
                               ┌────────────────────────┐
                               │  3. POI Explorer Agent │ ──► (Overpass OSM Attractions)
                               └───────────┬────────────┘
                                           │
                                           ▼
                               ┌────────────────────────┐
                               │4. Itinerary Builder Ag.│ ──► (Day-by-Day Timeline)
                               └───────────┬────────────┘
                                           │
                                           ▼
                               ┌────────────────────────┐
                               │ 5. Travel Route Agent  │ ──► (Distance-based Transport)
                               └───────────┬────────────┘
                                           │
                                           ▼
                               ┌────────────────────────┐
                               │   6. Rental Agent      │ ──► (Bikes / Cars / Cabs)
                               └───────────┬────────────┘
                                           │
                                           ▼
                               ┌────────────────────────┐
                               │ 7. Budget Calculator   │ ──► (Itemized ₹ Total / Person)
                               └────────────────────────┘
```

---

## 3. Frontend Architecture & State Management

The frontend is built with **React + Vite + Tailwind CSS + Leaflet** and managed through two centralized **Zustand stores**:

### 3.1 Map Store (`src/store/mapStore.js`)
Controls map viewport, selected destination, and the global Leaflet map instance:
- `map`: Leaflet `L.map` instance.
- `destination`: Active destination object `{ place_name, center: [lng, lat], bbox: [w, s, e, n], state }`.
- `bbox`: Array of coordinates `[west, south, east, north]`.
- Actions: `setMap(map)`, `setDestination(dest)`, `clearDestination()`.

### 3.2 Trip Store (`src/store/tripStore.js`)
Stores all trip planning state across agents:
- `selectedPlaces`: Up to 5 selected attractions `[{ id, name, coordinates: [lng, lat], category }]`.
- `route`: OSRM route object `{ optimal_order, geojson, total_distance_km, total_duration_minutes, segments }`.
- `recommendedStays`: Array of hotels from Overpass/Groq.
- `selectedStay`: The chosen hotel object.
- `nearbyPois`: Array of nearby attractions/restaurants/temples around the stay.
- `itinerary`: Array of day objects `[{ day: 1, title: "...", stops: [...] }]`.
- `originCity`: User's starting city (e.g., "Bangalore").
- `numDays`, `numPeople`, `budgetPref` (`"budget"` | `"moderate"` | `"luxury"`).
- `transportOptions`: Available travel options (Flight, Train, Bus, Car, Cab).
- `rentalOptions`: Local vehicle rental options (Activa, Swift, Innova, etc.).
- `budgetBreakdown`: Itemized trip expenses and total ₹ cost per person.

---

## 4. Frontend Component Catalog

All components in `frontend/src/components/` and their respective responsibilities:

| Component | Responsibility | Triggers & Data Sources |
|---|---|---|
| [`MapContainer.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/MapContainer.jsx) | Full-screen Leaflet container rendering OpenStreetMap raster tiles. | Initializes map with center of India and handles resize events. |
| [`SearchBar.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/SearchBar.jsx) | Debounced search input that queries Nominatim for Indian cities. | Calls `GET /api/city/search?q=...` and flies the map to bounding box. |
| [`PlaceMarkers.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/PlaceMarkers.jsx) | Renders custom HTML pin markers on the map for selected places. | Subscribes to `tripStore.selectedPlaces`. |
| [`PlacesList.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/PlacesList.jsx) | Displays tourist attractions fetched for the active destination bbox. | Calls `GET /api/city/places?bbox=...` and allows selecting up to 5 places. |
| [`PlaceChips.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/PlaceChips.jsx) | Removable badge chips for selected attractions with counter `(X/5)`. | Dispatches `removePlace(id)` and `clearPlaces()`. |
| [`RouteLine.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/RouteLine.jsx) | Draws the GeoJSON driving polyline along the road network. | Subscribes to `tripStore.route.geojson` from OSRM. |
| [`RouteInfo.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/RouteInfo.jsx) | Badge showing total road distance (km) and driving time (hrs/mins). | Subscribes to `tripStore.route`. |
| [`FindStaysButton.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/FindStaysButton.jsx) | Button triggering the Stay Recommender Agent. | Calls `POST /api/trip/stays`. |
| [`StayMarkers.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/StayMarkers.jsx) | Amber hotel pins on the map; clicking opens the stay drawer. | Subscribes to `tripStore.recommendedStays`. |
| [`StayDrawer.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/StayDrawer.jsx) | Slide-out right panel showing stay pricing, rating, reason, and select button. | Opens when a stay pin or card is clicked. |
| [`ExplorePOIsButton.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/ExplorePOIsButton.jsx) | Button triggering the POI Explorer Agent around the selected stay. | Calls `POST /api/trip/pois`. |
| [`POIMarkers.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/POIMarkers.jsx) | Color-coded category markers (beach, food, temple, etc.) around stay. | Subscribes to `tripStore.nearbyPois`. |
| [`POIDrawer.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/POIDrawer.jsx) | Slide-out right panel showing POI details, travel time, and highlights. | Opens when a POI pin is clicked. |
| [`BuildItineraryButton.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/BuildItineraryButton.jsx) | Button triggering the Itinerary Builder Agent. | Calls `POST /api/trip/itinerary`. |
| [`ItineraryPanel.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/ItineraryPanel.jsx) | Accordion of day-by-day stops with timeline dots, times, and activities. | Subscribes to `tripStore.itinerary`. |
| [`TransportPanel.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/TransportPanel.jsx) | Origin city input + transport cards (flight/train/bus/car/cab). | Calls `POST /api/trip/transport`. |
| [`RentalPanel.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/RentalPanel.jsx) | Grid of scooter, car, and cab rental options with per-day rates. | Calls `POST /api/trip/rentals`. |
| [`BudgetPanel.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/BudgetPanel.jsx) | Full expense calculator: Grand Total ₹, cost/person, and category progress bars. | Calls `POST /api/trip/budget`. |
| [`PipelineBar.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/PipelineBar.jsx) | Top-right widget with live weather badge and **⚡ Auto-Plan Entire Trip** button. | Connects to `Socket.IO` at `http://localhost:8000` and streams agent progress live. |
| [`Sidebar.jsx`](file:///c:/Users/sanke/Desktop/major%20project/frontend/src/components/Sidebar.jsx) | Glassmorphic floating left sidebar hosting all panels and controls. | Wraps all sidebar components. |

---

## 5. Complete Backend API & Socket Contract

### 5.1 HTTP REST Endpoints (`/api/...`)

| Method | Endpoint | Payload / Params | Description |
|---|---|---|---|
| `GET` | `/api/city/search` | `?q={city}` | Geocodes search query to Indian cities with bounding boxes via Nominatim. |
| `GET` | `/api/city/places` | `?bbox={w,s,e,n}` | Fetches tourist attractions (forts, beaches, temples, etc.) via Overpass. |
| `POST` | `/api/trip/route` | `{ places: [...] }` | Optimizes waypoint sequence (TSP) and returns OSRM road GeoJSON. |
| `POST` | `/api/trip/stays` | `{ places, budget_pref, num_days, num_people }` | Fetches real OSM hotels spread along the route with AI ranking. |
| `POST` | `/api/trip/pois` | `{ stay, places, destination }` | Discovers real nearby POIs around the hotel from OpenStreetMap. |
| `POST` | `/api/trip/itinerary` | `{ places, pois, num_days, stay_name }` | Builds balanced day-by-day timeline from hotel. |
| `POST` | `/api/trip/transport` | `{ origin, dest_lat, dest_lng, destination_name }` | Computes distance category and returns smart transport options. |
| `POST` | `/api/trip/rentals` | `{ destination, num_days, num_people, budget_pref }` | Returns local scooter, car, and cab rental options. |
| `POST` | `/api/trip/budget` | `{ destination, num_days, num_people, budget_pref, stay, transport, rental, places }` | Computes itemized ₹ cost for stay, transit, food, activities, and total. |
| `GET` | `/api/media/weather` | `?city={city}&lat={lat}&lng={lng}` | Fetches live weather via Open-Meteo with seasonal travel advice. |
| `GET` | `/api/media/photo` | `?q={keyword}` | Fetches royalty-free travel photography via Unsplash. |
| `GET` | `/api/media/aerial` | `?lng={lng}&lat={lat}&zoom=13` | Generates free OpenStreetMap static preview URL with marker pin. |

### 5.2 WebSocket (Socket.IO) Events

- **Client Emits**: `planTrip` with payload `{ places, origin, num_days, num_people, budget_pref, destination }`.
- **Server Emits**:
  - `agentUpdate` `{ agent: "route_planner" | "stay_recommender" | ..., status: "running" | "completed", data: {...} }`
  - `pipelineComplete` `{ message: "All 7 agents finished successfully!" }`
  - `pipelineError` `{ error: "..." }`

---

## 6. Design System & Styling Tokens

### Color Palette (Tailwind Tokens)
- **Background**: `#0f172a` (Deep Slate / Dark Mode)
- **Cards & Drawers**: `rgba(15, 23, 42, 0.95)` with `backdrop-blur-xl` and `border: rgba(51, 141, 255, 0.2)`
- **Brand Blue Accent**: `#338dff`
- **Brand Purple Accent**: `#d946ef` / `#a855f7`
- **Success / Route**: `#22c55e` (Emerald) / `#ff1493` (Vibrant Route Polyline)
- **Stays (Amber)**: `#f59e0b`
- **Transport Modes**:
  - ✈️ Flight: Sky (`#0ea5e9`)
  - 🚂 Train: Orange (`#f97316`)
  - 🚌 Bus: Emerald (`#10b981`)
  - 🚗 Car: Blue (`#3b82f6`)
  - 🚕 Cab: Amber (`#eab308`)

### Typography
- **Font Family**: `'Inter', system-ui, sans-serif`
- **Headings**: Gradient text (`bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent`)
