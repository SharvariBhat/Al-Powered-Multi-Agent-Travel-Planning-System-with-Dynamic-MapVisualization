# TripCraft — Part 1 (Simple + Tested)

> After every API endpoint you build, you'll test it before moving on.
> Frontend code comes right after its backend feature.

---

## 0. Project Init

### 0.1 Create Folders

```bash
mkdir tripcraft
cd tripcraft
mkdir backend frontend
```

### 0.2 Backend Setup

```bash
cd backend
mkdir -p src/config src/models src/services src/controllers src/routes src/utils src/middleware src/agents
```

**`backend/requirements.txt`**

```txt
fastapi==0.115.0
uvicorn[standard]==0.30.6
pydantic==2.9.2
pydantic-settings==2.5.2
httpx==0.27.2
python-dotenv==1.0.1
python-socketio==5.11.4
```

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
```

### 0.3 Frontend Setup

```bash
cd ../frontend
npx -y create-vite@latest ./ --template react
npm install axios react-router-dom socket.io-client mapbox-gl@3 zustand
npm install -D tailwindcss@3 postcss autoprefixer
npx tailwindcss init -p
```

---

## 1. Project Setup & Configuration

### 1.1 Environment Variables — `.env` (inside `backend/`)

```env
# Mapbox — get free token from mapbox.com
MAPBOX_TOKEN=your_mapbox_token_here

# Server
PORT=5000

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:5173
```

### 1.2 Config — `backend/src/config/index.py`

```python
# Loads .env values into a simple object
# We use @lru_cache so this only runs once (Singleton pattern)

import os
from functools import lru_cache
from dotenv import load_dotenv

load_dotenv()  # reads .env file


class Settings:
    def __init__(self):
        self.port = int(os.getenv("PORT", 5000))
        self.mapbox_token = os.getenv("MAPBOX_TOKEN", "")
        self.frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")


@lru_cache(maxsize=1)
def get_settings():
    """Call this anywhere to get config. Only creates one Settings object ever."""
    return Settings()
```

### 1.3 Logger — `backend/src/config/logger.py`

```python
# Simple logger — prints colored messages to terminal

import logging
import sys

logger = logging.getLogger("tripcraft")
logger.setLevel(logging.DEBUG)

# Only add handler once
if not logger.handlers:
    handler = logging.StreamHandler(sys.stdout)
    handler.setFormatter(
        logging.Formatter("%(asctime)s [%(levelname)s] %(message)s", datefmt="%H:%M:%S")
    )
    logger.addHandler(handler)
```

### 1.4 Error Classes — `backend/src/utils/api_error.py`

```python
# Custom error class — throw this anywhere and the error handler catches it

class ApiError(Exception):
    def __init__(self, status_code, message):
        super().__init__(message)
        self.status_code = status_code
        self.message = message
```

### 1.5 Response Helper — `backend/src/utils/api_response.py`

```python
# Standard response shape — every endpoint returns this format

def success_response(data=None, message="Success", status_code=200):
    return {
        "success": True,
        "message": message,
        "data": data,
    }
```

### 1.6 Error Handler Middleware — `backend/src/middleware/error_handler.py`

```python
# Catches all errors and returns clean JSON instead of ugly stack traces

from fastapi import Request
from fastapi.responses import JSONResponse
from src.utils.api_error import ApiError
from src.config.logger import logger


async def handle_api_error(request: Request, error: ApiError):
    logger.error(f"{request.method} {request.url.path} — {error.message}")
    return JSONResponse(
        status_code=error.status_code,
        content={"success": False, "message": error.message},
    )


async def handle_generic_error(request: Request, error: Exception):
    logger.error(f"{request.method} {request.url.path} — {str(error)}")
    return JSONResponse(
        status_code=500,
        content={"success": False, "message": "Internal Server Error"},
    )
```

### 1.7 App Factory — `backend/src/app.py`

```python
# Creates the FastAPI app with all middleware and routes

from contextlib import asynccontextmanager
import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.config.index import get_settings
from src.config.logger import logger
from src.utils.api_error import ApiError
from src.middleware.error_handler import handle_api_error, handle_generic_error


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Runs on startup and shutdown."""
    # Startup — create a reusable HTTP client (faster than creating one per request)
    app.state.http_client = httpx.AsyncClient(timeout=15.0)
    logger.info("✅ Server started")
    yield
    # Shutdown — close the HTTP client
    await app.state.http_client.aclose()
    logger.info("🛑 Server stopped")


def create_app():
    settings = get_settings()

    app = FastAPI(
        title="TripCraft API",
        docs_url="/api-docs",     # Swagger UI at /api-docs
        lifespan=lifespan,
    )

    # Allow frontend to call our API
    app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_url],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Register error handlers
    app.add_exception_handler(ApiError, handle_api_error)
    app.add_exception_handler(Exception, handle_generic_error)

    # Health check — test if server is running
    @app.get("/api/health")
    async def health():
        return {"status": "OK", "service": "tripcraft"}

    # Import and register routes (we'll add these as we build features)
    from src.routes.city_routes import router as city_router
    app.include_router(city_router, prefix="/api/city")

    return app
```

### 1.8 Server Entry — `backend/server.py`

```python
# Run this file to start the server
# Command: uvicorn server:app --port 5000 --reload

from src.app import create_app

app = create_app()
```

### 1.9 Empty Route File — `backend/src/routes/city_routes.py`

```python
# We'll add city search routes here in Feature 2
from fastapi import APIRouter

router = APIRouter()
```

### 1.10 Create `__init__.py` Files

Create empty `__init__.py` in every folder under `src/`:

```bash
# Run from backend/ directory
type nul > src/__init__.py
type nul > src/config/__init__.py
type nul > src/models/__init__.py
type nul > src/services/__init__.py
type nul > src/controllers/__init__.py
type nul > src/routes/__init__.py
type nul > src/utils/__init__.py
type nul > src/middleware/__init__.py
type nul > src/agents/__init__.py
```

---

### 🧪 TEST: Is the server running?

```bash
cd backend
uvicorn server:app --port 5000 --reload
```

Open browser: `http://localhost:5000/api/health`

**Expected output:**

```json
{
  "status": "OK",
  "service": "tripcraft"
}
```

Open Swagger docs: `http://localhost:5000/api-docs`
You should see the interactive API documentation page.

✅ **If you see this, setup is done. Move to Feature 2.**

---

## 2. Feature: Destination Search

> User types "Goa" → we call Mapbox → return matching Indian cities.

### 2.1 Model — `backend/src/models/city_model.py`

```python
# Defines the shape of data we send back to frontend

from pydantic import BaseModel


class CitySearchResult(BaseModel):
    """One matching destination."""
    place_name: str          # "Goa, India"
    center: list[float]      # [longitude, latitude]
    bbox: list[float] | None # bounding box for fitting map
    state: str | None        # "Goa"


class CitySearchResponse(BaseModel):
    """What the API returns."""
    query: str
    results: list[CitySearchResult]
    count: int
```

### 2.2 Service — `backend/src/services/city_service.py`

```python
# Talks to Mapbox API — all the real work happens here
# Controller never talks to Mapbox directly

import httpx
from src.config.index import get_settings
from src.config.logger import logger
from src.models.city_model import CitySearchResult
from src.utils.api_error import ApiError

MAPBOX_URL = "https://api.mapbox.com/geocoding/v5/mapbox.places"


async def search_destinations(query: str, http_client: httpx.AsyncClient):
    """
    Search for Indian cities matching the query.
    Example: query="goa" → returns Goa, Goa Velha, etc.
    """
    settings = get_settings()

    if not settings.mapbox_token:
        raise ApiError(500, "Mapbox token not set in .env")

    # Call Mapbox Geocoding API
    url = f"{MAPBOX_URL}/{query}.json"
    params = {
        "access_token": settings.mapbox_token,
        "country": "in",                      # India only
        "types": "place,locality,district",    # Cities and towns
        "limit": 5,                            # Max 5 results
        "language": "en",
    }

    try:
        response = await http_client.get(url, params=params)
        response.raise_for_status()
        data = response.json()
    except httpx.HTTPError as e:
        logger.error(f"Mapbox API failed: {e}")
        raise ApiError(502, "Could not search destinations")

    # Convert Mapbox response to our format
    results = []
    for feature in data.get("features", []):
        # Find state name from context
        state = None
        for ctx in feature.get("context", []):
            if ctx.get("id", "").startswith("region"):
                state = ctx.get("text")
                break

        results.append(CitySearchResult(
            place_name=feature["place_name"],
            center=feature["center"],
            bbox=feature.get("bbox"),
            state=state,
        ))

    logger.info(f"Search '{query}' → {len(results)} results")
    return results
```

### 2.3 Controller — `backend/src/controllers/city_controller.py`

```python
# Thin layer — validates input, calls service, returns response
# NEVER put business logic here

import httpx
from src.services import city_service
from src.models.city_model import CitySearchResponse
from src.utils.api_error import ApiError


async def search(query: str, http_client: httpx.AsyncClient):
    """Validate and delegate to service."""
    if len(query.strip()) < 2:
        raise ApiError(400, "Search query must be at least 2 characters")

    results = await city_service.search_destinations(query.strip(), http_client)

    return CitySearchResponse(
        query=query,
        results=results,
        count=len(results),
    )
```

### 2.4 Route — `backend/src/routes/city_routes.py`

Replace the empty file with:

```python
# API endpoint: GET /api/city/search?q=goa

from fastapi import APIRouter, Query, Request, HTTPException
from src.controllers import city_controller
from src.utils.api_error import ApiError

router = APIRouter()


@router.get("/search")
async def search_destinations(
    request: Request,
    q: str = Query(..., min_length=2, description="City name to search"),
):
    """
    Search Indian destinations.
    Example: GET /api/city/search?q=goa
    """
    try:
        result = await city_controller.search(q, request.app.state.http_client)
        return result
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)
```

---

### 🧪 TEST: Destination Search API

Make sure server is running (`uvicorn server:app --port 5000 --reload`).

**Test 1 — Browser:**
Open: `http://localhost:5000/api/city/search?q=goa`

**Expected output:**

```json
{
  "query": "goa",
  "results": [
    {
      "place_name": "Goa, India",
      "center": [74.0060, 15.3990],
      "bbox": [73.6133, 14.8736, 74.3262, 15.8009],
      "state": "Goa"
    }
  ],
  "count": 1
}
```

**Test 2 — Try other cities:**
- `http://localhost:5000/api/city/search?q=manali`
- `http://localhost:5000/api/city/search?q=jaipur`
- `http://localhost:5000/api/city/search?q=rishikesh`

**Test 3 — Error case (too short):**
`http://localhost:5000/api/city/search?q=g`

**Expected:** Error 422 (validation error, query too short)

**Test 4 — Swagger:**
Open `http://localhost:5000/api-docs`, find the `/api/city/search` endpoint, click "Try it out", enter "goa", click "Execute".

✅ **If all tests pass, build the frontend for this feature.**

---

### 2.5 Frontend — Environment & Config

**`frontend/.env`**

```env
VITE_MAPBOX_TOKEN=your_mapbox_token_here
```

**`frontend/vite.config.js`**

```js
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Send /api calls to our backend
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
```

**`frontend/tailwind.config.js`**

```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          blue: '#338dff',
          purple: '#d946ef',
          dark: '#0f172a',
          card: '#1e293b',
          border: '#334155',
          text: '#e2e8f0',
          muted: '#94a3b8',
          dim: '#64748b',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
```

**`frontend/src/index.css`**

```css
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
@tailwind base;
@tailwind components;
@tailwind utilities;

* { margin: 0; padding: 0; box-sizing: border-box; }

html, body, #root {
  width: 100%;
  height: 100%;
  overflow: hidden;
  font-family: 'Inter', sans-serif;
}

body {
  background: #0f172a;
  color: #e2e8f0;
}

/* Mapbox fills its container */
.mapboxgl-map { width: 100%; height: 100%; }

/* Dark popups */
.mapboxgl-popup-content {
  background: rgba(15, 23, 42, 0.95) !important;
  border: 1px solid rgba(51, 141, 255, 0.2);
  border-radius: 12px !important;
  color: #e2e8f0 !important;
  padding: 12px !important;
}

/* Thin scrollbar */
::-webkit-scrollbar { width: 5px; }
::-webkit-scrollbar-thumb { background: #475569; border-radius: 3px; }

/* Glass effect — reusable */
.glass {
  background: rgba(15, 23, 42, 0.8);
  backdrop-filter: blur(16px);
  border: 1px solid rgba(51, 141, 255, 0.1);
}
```

### 2.6 Frontend — API Client

**`frontend/src/services/api.js`**

```js
// Simple axios wrapper — all API calls go through this

import axios from 'axios';

const api = axios.create({
  timeout: 15000,
});

// Automatically unwrap response.data so we don't have to write .data everywhere
api.interceptors.response.use(
  (res) => res.data,
  (err) => {
    const msg = err.response?.data?.detail || err.message || 'Something went wrong';
    console.error('API Error:', msg);
    return Promise.reject(new Error(msg));
  }
);

export default api;
```

### 2.7 Frontend — Zustand Stores

**`frontend/src/store/mapStore.js`**

```js
// Stores map-related state — destination, bbox, map instance

import { create } from 'zustand';

const useMapStore = create((set) => ({
  map: null,              // Mapbox map instance (set after load)
  destination: null,      // Selected destination object
  bbox: null,             // Bounding box of destination

  setMap: (map) => set({ map }),

  setDestination: (dest) => set({
    destination: dest,
    bbox: dest?.bbox || null,
  }),

  clearDestination: () => set({
    destination: null,
    bbox: null,
  }),
}));

export default useMapStore;
```

**`frontend/src/store/tripStore.js`**

```js
// Stores trip planning state — selected places, route, stays, etc.

import { create } from 'zustand';

const useTripStore = create((set) => ({
  // Places the user picked (chips) — max 5
  selectedPlaces: [],

  addPlace: (place) => set((state) => {
    if (state.selectedPlaces.length >= 5) return state;                   // max 5
    if (state.selectedPlaces.some((p) => p.id === place.id)) return state; // no duplicates
    return { selectedPlaces: [...state.selectedPlaces, place] };
  }),

  removePlace: (id) => set((state) => ({
    selectedPlaces: state.selectedPlaces.filter((p) => p.id !== id),
  })),

  clearPlaces: () => set({ selectedPlaces: [] }),
}));

export default useTripStore;
```

### 2.8 Frontend — Debounce Hook

**`frontend/src/hooks/useDebounce.js`**

```js
// Delays a value update — so we don't call API on every keystroke

import { useState, useEffect } from 'react';

export default function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);

  return debounced;
}
```

### 2.9 Frontend — Map Component

**`frontend/src/components/MapContainer.jsx`**

```jsx
// Renders a fullscreen dark Mapbox map centered on India
// Saves the map instance to Zustand so other components can use it

import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import useMapStore from '../store/mapStore';

mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN;

export default function MapContainer() {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const setMap = useMapStore((s) => s.setMap);

  useEffect(() => {
    if (mapRef.current) return; // don't create twice

    const map = new mapboxgl.Map({
      container: containerRef.current,
      style: 'mapbox://styles/mapbox/dark-v11',
      center: [78.96, 22.59], // center of India
      zoom: 4.5,
      attributionControl: false,
    });

    // Small zoom buttons bottom-right
    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), 'bottom-right');

    map.on('load', () => {
      mapRef.current = map;
      setMap(map);
    });

    return () => { map.remove(); mapRef.current = null; };
  }, [setMap]);

  return <div ref={containerRef} className="w-full h-full" />;
}
```

### 2.10 Frontend — SearchBar Component

**`frontend/src/components/SearchBar.jsx`**

```jsx
// Type a city → debounce → call /api/city/search → show dropdown → select → map flies there

import { useState, useEffect, useRef } from 'react';
import useDebounce from '../hooks/useDebounce';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import api from '../services/api';

export default function SearchBar() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const debouncedQuery = useDebounce(query, 300);
  const dropdownRef = useRef(null);

  const map = useMapStore((s) => s.map);
  const destination = useMapStore((s) => s.destination);
  const setDestination = useMapStore((s) => s.setDestination);
  const clearDestination = useMapStore((s) => s.clearDestination);
  const clearPlaces = useTripStore((s) => s.clearPlaces);

  // --- Fetch results when user stops typing ---
  useEffect(() => {
    if (debouncedQuery.length < 2) {
      setResults([]);
      setShowDropdown(false);
      return;
    }

    const fetchResults = async () => {
      setLoading(true);
      try {
        const data = await api.get('/api/city/search', { params: { q: debouncedQuery } });
        setResults(data.results || []);
        setShowDropdown(true);
      } catch (err) {
        setResults([]);
      }
      setLoading(false);
    };

    fetchResults();
  }, [debouncedQuery]);

  // --- Close dropdown when clicking outside ---
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // --- User picks a destination ---
  const handleSelect = (result) => {
    setQuery(result.place_name.split(',')[0]); // show short name like "Goa"
    setShowDropdown(false);
    setDestination(result);
    clearPlaces(); // reset any previous selections

    // Fly map to the destination
    if (map) {
      if (result.bbox) {
        // Fit map to bounding box
        map.fitBounds(
          [[result.bbox[0], result.bbox[1]], [result.bbox[2], result.bbox[3]]],
          { padding: 60, duration: 2000 }
        );
      } else {
        // Fly to center point
        map.flyTo({ center: result.center, zoom: 12, duration: 2000 });
      }
    }
  };

  // --- Clear everything ---
  const handleClear = () => {
    setQuery('');
    setResults([]);
    setShowDropdown(false);
    clearDestination();
    clearPlaces();
    if (map) map.flyTo({ center: [78.96, 22.59], zoom: 4.5, duration: 2000 });
  };

  return (
    <div className="relative" ref={dropdownRef}>

      {/* ── Input Field ── */}
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-brand-muted">🔍</span>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => results.length > 0 && setShowDropdown(true)}
          placeholder="Search any Indian destination..."
          className="w-full pl-10 pr-10 py-3 rounded-xl
            bg-brand-card border border-brand-border
            text-brand-text placeholder-brand-dim
            focus:outline-none focus:border-brand-blue/50
            text-sm transition-all"
        />
        {loading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-sm">⏳</span>
        )}
        {!loading && query && (
          <button onClick={handleClear}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white cursor-pointer">
            ✕
          </button>
        )}
      </div>

      {/* ── Dropdown ── */}
      {showDropdown && results.length > 0 && (
        <div className="absolute top-full left-0 right-0 mt-2 z-50
          glass rounded-xl overflow-hidden shadow-2xl">
          {results.map((r, i) => (
            <button key={i} onClick={() => handleSelect(r)}
              className="w-full px-4 py-3 text-left flex items-center gap-3
                hover:bg-brand-blue/10 transition-colors cursor-pointer
                border-b border-brand-border/30 last:border-0">
              <span className="text-brand-blue">📍</span>
              <div>
                <p className="text-sm font-medium text-brand-text">
                  {r.place_name.split(',')[0]}
                </p>
                <p className="text-xs text-brand-dim">
                  {r.state || r.place_name.split(',').slice(1).join(',')}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {/* ── Selected Badge ── */}
      {destination && !showDropdown && (
        <div className="mt-3 flex items-center gap-2 px-3 py-2 rounded-lg
          bg-brand-blue/10 border border-brand-blue/20">
          <span>📍</span>
          <span className="text-sm text-brand-blue font-medium flex-1">
            {destination.place_name.split(',')[0]}
          </span>
          <span className="text-xs text-brand-dim">{destination.state}</span>
        </div>
      )}
    </div>
  );
}
```

### 2.11 Frontend — Sidebar Component

**`frontend/src/components/Sidebar.jsx`**

```jsx
// Left panel with logo + search bar + place list (added in Feature 3)

import useMapStore from '../store/mapStore';
import SearchBar from './SearchBar';

export default function Sidebar({ children }) {
  const destination = useMapStore((s) => s.destination);

  return (
    <aside className="fixed top-0 left-0 h-full w-[380px] z-20 glass rounded-r-2xl flex flex-col">

      {/* ── Header ── */}
      <div className="px-5 pt-5 pb-4 border-b border-brand-border/50">
        <h1 className="text-2xl font-bold"
          style={{
            background: 'linear-gradient(135deg, #338dff, #d946ef)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}>
          🗺️ TripCraft
        </h1>
        <p className="text-xs text-brand-dim mt-1">AI-powered trip planner for India</p>
      </div>

      {/* ── Search ── */}
      <div className="px-5 pt-4">
        <SearchBar />
      </div>

      {/* ── Content (PlacesList, etc.) ── */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {children}

        {!destination && (
          <div className="text-center text-brand-dim mt-10">
            <p className="text-sm">Search for a destination to begin</p>
            <p className="text-xs mt-2 text-brand-dim/60">
              Try: Goa, Manali, Jaipur, Rishikesh
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}
```

### 2.12 Frontend — App.jsx + index.html + main.jsx

**`frontend/index.html`**

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>TripCraft — AI Trip Planner for India</title>
  <meta name="description" content="Plan your India trip visually on a map." />
  <link href="https://api.mapbox.com/mapbox-gl-js/v3.6.0/mapbox-gl.css" rel="stylesheet" />
</head>
<body>
  <div id="root"></div>
  <script type="module" src="/src/main.jsx"></script>
</body>
</html>
```

**`frontend/src/main.jsx`**

```jsx
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>
);
```

**`frontend/src/App.jsx`**

```jsx
// Main layout: fullscreen map + sidebar on top

import MapContainer from './components/MapContainer';
import Sidebar from './components/Sidebar';

export default function App() {
  return (
    <div className="relative w-full h-full">
      <MapContainer />
      <Sidebar />
    </div>
  );
}
```

---

### 🧪 TEST: Destination Search (Frontend)

```bash
# Terminal 1 — backend
cd backend
uvicorn server:app --port 5000 --reload

# Terminal 2 — frontend
cd frontend
npm run dev
```

Open `http://localhost:5173` and test:

| Step | What you do | What should happen |
|------|-------------|-------------------|
| 1 | Page loads | Dark Mapbox map centered on India + sidebar with TripCraft logo |
| 2 | Type "Goa" in search bar | After 300ms, dropdown appears with "Goa" and state name |
| 3 | Click on "Goa" | Map flies and zooms to Goa. Blue badge shows "📍 Goa" below search |
| 4 | Type "Manali" | New dropdown shows Manali results |
| 5 | Click ✕ button | Search clears, map flies back to India view |
| 6 | Type "x" (1 char) | No dropdown (min 2 chars needed) |

✅ **If all 6 tests pass, move to Feature 3.**

---

## 3. Feature: Tourist Places (POI Chips)

> After picking a destination, show tourist spots → user picks 2-5 as chips.

### 3.1 Model — `backend/src/models/place_model.py`

```python
# Shape of a tourist place (beach, fort, temple, etc.)

from pydantic import BaseModel


class PlaceResult(BaseModel):
    id: str                     # unique ID from Mapbox
    name: str                   # "Baga Beach"
    category: str               # "beach", "fort", "temple"
    coordinates: list[float]    # [longitude, latitude]
    address: str | None = None  # full address


class PlacesResponse(BaseModel):
    bbox: str
    results: list[PlaceResult]
    count: int
```

### 3.2 Service — `backend/src/services/place_service.py`

```python
# Fetches tourist POIs from Mapbox for a given city bounding box
# Searches multiple categories (beach, fort, temple, etc.)

import httpx
from src.config.index import get_settings
from src.config.logger import logger
from src.models.place_model import PlaceResult
from src.utils.api_error import ApiError

MAPBOX_URL = "https://api.mapbox.com/geocoding/v5/mapbox.places"

# What categories to search for
TOURISM_KEYWORDS = ["beach", "fort", "temple", "waterfall", "market",
                     "museum", "park", "lake", "monument", "palace"]


async def get_places(bbox: str, http_client: httpx.AsyncClient):
    """Fetch all tourist places within a bounding box."""
    settings = get_settings()
    all_places = []
    seen_ids = set()  # avoid duplicates

    for keyword in TOURISM_KEYWORDS:
        url = f"{MAPBOX_URL}/{keyword}.json"
        params = {
            "access_token": settings.mapbox_token,
            "bbox": bbox,
            "types": "poi",
            "limit": 5,
            "language": "en",
        }

        try:
            response = await http_client.get(url, params=params)
            response.raise_for_status()
            data = response.json()

            for feature in data.get("features", []):
                fid = feature.get("id", "")
                if fid in seen_ids:
                    continue
                seen_ids.add(fid)

                all_places.append(PlaceResult(
                    id=fid,
                    name=feature.get("text", "Unknown"),
                    category=_guess_category(feature, keyword),
                    coordinates=feature["center"],
                    address=feature.get("place_name"),
                ))
        except httpx.HTTPError:
            continue  # skip failed requests, keep going

    logger.info(f"Found {len(all_places)} places in bbox")
    return all_places


async def search_place(query: str, bbox: str, http_client: httpx.AsyncClient):
    """Search for a specific place within the city bbox."""
    settings = get_settings()
    url = f"{MAPBOX_URL}/{query}.json"
    params = {
        "access_token": settings.mapbox_token,
        "bbox": bbox,
        "types": "poi,place,locality",
        "limit": 5,
        "language": "en",
    }

    response = await http_client.get(url, params=params)
    response.raise_for_status()
    data = response.json()

    results = []
    for feature in data.get("features", []):
        results.append(PlaceResult(
            id=feature.get("id", ""),
            name=feature.get("text", "Unknown"),
            category=_guess_category(feature, query.lower()),
            coordinates=feature["center"],
            address=feature.get("place_name"),
        ))

    return results


def _guess_category(feature, search_term):
    """Figure out what kind of place this is."""
    props = feature.get("properties", {}).get("category", "").lower()

    mapping = {
        "beach": "beach", "fort": "fort", "temple": "temple",
        "church": "temple", "waterfall": "waterfall", "market": "market",
        "museum": "museum", "park": "park", "lake": "lake",
        "monument": "monument", "palace": "palace",
    }

    # Check Mapbox properties first
    for key, value in mapping.items():
        if key in props:
            return value

    # Fallback to search term
    for key, value in mapping.items():
        if key in search_term:
            return value

    return "attraction"
```

### 3.3 Controller — `backend/src/controllers/place_controller.py`

```python
# Validates input, calls service, wraps response

import httpx
from src.services import place_service
from src.models.place_model import PlacesResponse
from src.utils.api_error import ApiError


async def get_places(bbox: str, http_client: httpx.AsyncClient):
    results = await place_service.get_places(bbox, http_client)
    return PlacesResponse(bbox=bbox, results=results, count=len(results))


async def search_place(query: str, bbox: str, http_client: httpx.AsyncClient):
    if len(query.strip()) < 2:
        raise ApiError(400, "Query must be at least 2 characters")

    results = await place_service.search_place(query.strip(), bbox, http_client)
    return PlacesResponse(bbox=bbox, results=results, count=len(results))
```

### 3.4 Routes — `backend/src/routes/city_routes.py` (add to existing)

Add these routes to the existing file:

```python
# Add these BELOW the existing /search route in city_routes.py

from src.controllers import place_controller


@router.get("/places")
async def get_places(
    request: Request,
    bbox: str = Query(..., description="Bounding box: sw_lng,sw_lat,ne_lng,ne_lat"),
):
    """
    Get tourist places in a city.
    Example: GET /api/city/places?bbox=73.5,14.5,74.5,15.8
    """
    try:
        return await place_controller.get_places(bbox, request.app.state.http_client)
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)


@router.get("/places/search")
async def search_place_in_city(
    request: Request,
    q: str = Query(..., min_length=2, description="Place name"),
    bbox: str = Query(..., description="City bounding box"),
):
    """
    Search specific place in a city.
    Example: GET /api/city/places/search?q=baga+beach&bbox=73.5,14.5,74.5,15.8
    """
    try:
        return await place_controller.search_place(q, bbox, request.app.state.http_client)
    except ApiError as e:
        raise HTTPException(status_code=e.status_code, detail=e.message)
```

---

### 🧪 TEST: Tourist Places API

**Test 1 — Get places in Goa:**
`http://localhost:5000/api/city/places?bbox=73.6,14.8,74.3,15.8`

**Expected output (similar to):**

```json
{
  "bbox": "73.6,14.8,74.3,15.8",
  "results": [
    {
      "id": "poi.123456",
      "name": "Baga Beach",
      "category": "beach",
      "coordinates": [73.7513, 15.5552],
      "address": "Baga Beach, Goa, India"
    },
    {
      "id": "poi.789012",
      "name": "Aguada Fort",
      "category": "fort",
      "coordinates": [73.7735, 15.4922],
      "address": "Fort Aguada, Goa, India"
    }
  ],
  "count": 15
}
```

**Test 2 — Search specific place:**
`http://localhost:5000/api/city/places/search?q=dudhsagar&bbox=73.6,14.8,74.3,15.8`

**Test 3 — Swagger:**
Go to `http://localhost:5000/api-docs` and test both new endpoints.

✅ **If tests pass, build the frontend.**

---

### 3.5 Frontend — Category Colors

**`frontend/src/utils/constants.js`**

```js
// Colors for each place category — used on map markers and chips

export const CATEGORY_COLORS = {
  beach: '#22c55e',
  fort: '#f59e0b',
  temple: '#eab308',
  waterfall: '#06b6d4',
  market: '#ec4899',
  museum: '#8b5cf6',
  park: '#10b981',
  lake: '#0ea5e9',
  monument: '#d97706',
  palace: '#e11d48',
  attraction: '#6366f1',
  food: '#f97316',
  nightlife: '#a855f7',
  nature: '#ef4444',
};
```

### 3.6 Frontend — PlaceChips Component

**`frontend/src/components/PlaceChips.jsx`**

```jsx
// Shows selected places as small removable tags/chips

import useTripStore from '../store/tripStore';
import { CATEGORY_COLORS } from '../utils/constants';

export default function PlaceChips() {
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const removePlace = useTripStore((s) => s.removePlace);

  if (selectedPlaces.length === 0) return null;

  return (
    <div className="mt-4">
      {/* Header */}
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
            {/* Color dot */}
            <span className="w-2 h-2 rounded-full"
              style={{ backgroundColor: CATEGORY_COLORS[place.category] || '#6366f1' }} />

            {/* Name */}
            <span className="max-w-[120px] truncate">{place.name}</span>

            {/* Remove button — appears on hover */}
            <button onClick={() => removePlace(place.id)}
              className="text-brand-dim hover:text-red-400 ml-1 cursor-pointer
                opacity-0 group-hover:opacity-100 transition-opacity">
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Status text */}
      {selectedPlaces.length >= 2 ? (
        <p className="text-xs text-green-400 mt-2">✓ Route planning available</p>
      ) : (
        <p className="text-xs text-brand-dim mt-2">Select at least 2 places to plan a route</p>
      )}
    </div>
  );
}
```

### 3.7 Frontend — PlacesList Component

**`frontend/src/components/PlacesList.jsx`**

```jsx
// Shows all POIs in the destination — click "+" to add as chip

import { useState, useEffect } from 'react';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import useDebounce from '../hooks/useDebounce';
import api from '../services/api';
import { CATEGORY_COLORS } from '../utils/constants';

export default function PlacesList() {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  const destination = useMapStore((s) => s.destination);
  const bbox = useMapStore((s) => s.bbox);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const addPlace = useTripStore((s) => s.addPlace);

  // Fetch places when destination is selected
  useEffect(() => {
    if (!bbox) { setPlaces([]); return; }

    const fetchPlaces = async () => {
      setLoading(true);
      try {
        const data = await api.get('/api/city/places', { params: { bbox: bbox.join(',') } });
        setPlaces(data.results || []);
      } catch (err) {
        console.error('Failed to fetch places:', err);
      }
      setLoading(false);
    };

    fetchPlaces();
  }, [bbox]);

  // Search within city
  useEffect(() => {
    if (!debouncedSearch || debouncedSearch.length < 2 || !bbox) return;

    const doSearch = async () => {
      setLoading(true);
      try {
        const data = await api.get('/api/city/places/search', {
          params: { q: debouncedSearch, bbox: bbox.join(',') },
        });
        setPlaces(data.results || []);
      } catch (err) {
        console.error('Search failed:', err);
      }
      setLoading(false);
    };

    doSearch();
  }, [debouncedSearch, bbox]);

  // Reset search when destination changes
  useEffect(() => { setSearch(''); }, [destination]);

  if (!destination) return null;

  const isSelected = (id) => selectedPlaces.some((p) => p.id === id);

  return (
    <div className="mt-5">
      <h3 className="text-xs font-semibold text-brand-dim uppercase tracking-wider mb-3">
        Places to Visit
      </h3>

      {/* Search within city */}
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Find a specific place..."
        className="w-full px-3 py-2 rounded-lg text-sm mb-3
          bg-brand-card border border-brand-border text-brand-text
          placeholder-brand-dim focus:outline-none focus:border-brand-blue/40"
      />

      {/* Loading */}
      {loading && (
        <p className="text-sm text-brand-dim text-center py-4 animate-pulse">
          ⏳ Discovering places...
        </p>
      )}

      {/* Place list */}
      {!loading && (
        <div className="space-y-2 max-h-[300px] overflow-y-auto">
          {places.map((place) => {
            const selected = isSelected(place.id);
            return (
              <div key={place.id}
                onClick={() => !selected && addPlace(place)}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all
                  ${selected
                    ? 'bg-brand-blue/15 border border-brand-blue/30'
                    : 'bg-brand-card/40 border border-brand-border/30 hover:bg-brand-card/70'}
                `}>

                {/* Category color dot */}
                <span className="w-3 h-3 rounded-full flex-shrink-0"
                  style={{ backgroundColor: CATEGORY_COLORS[place.category] || '#6366f1' }} />

                {/* Name */}
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-brand-text font-medium truncate">{place.name}</p>
                  <p className="text-xs text-brand-dim capitalize">{place.category}</p>
                </div>

                {/* Add / Selected indicator */}
                {selected
                  ? <span className="text-brand-blue text-xs font-medium">✓</span>
                  : <span className="text-brand-dim hover:text-brand-blue text-lg">+</span>
                }
              </div>
            );
          })}

          {places.length === 0 && !loading && (
            <p className="text-sm text-brand-dim text-center py-4">No places found</p>
          )}
        </div>
      )}
    </div>
  );
}
```

### 3.8 Frontend — Map Markers for POIs

**`frontend/src/components/PlaceMarkers.jsx`**

```jsx
// Draws colored dots on the map for each POI
// Selected places get a white border + glow effect

import { useEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import useMapStore from '../store/mapStore';
import useTripStore from '../store/tripStore';
import { CATEGORY_COLORS } from '../utils/constants';

export default function PlaceMarkers({ places }) {
  const map = useMapStore((s) => s.map);
  const selectedPlaces = useTripStore((s) => s.selectedPlaces);
  const addPlace = useTripStore((s) => s.addPlace);
  const markersRef = useRef([]);

  useEffect(() => {
    if (!map) return;

    // Remove old markers
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    // Create new markers
    places.forEach((place) => {
      const isSelected = selectedPlaces.some((p) => p.id === place.id);
      const color = CATEGORY_COLORS[place.category] || '#6366f1';

      // Create a colored circle element
      const dot = document.createElement('div');
      dot.style.width = isSelected ? '16px' : '12px';
      dot.style.height = isSelected ? '16px' : '12px';
      dot.style.background = color;
      dot.style.borderRadius = '50%';
      dot.style.border = `2px solid ${isSelected ? '#fff' : 'rgba(255,255,255,0.3)'}`;
      dot.style.cursor = 'pointer';
      dot.style.transition = 'transform 0.2s';
      dot.style.boxShadow = `0 0 ${isSelected ? 12 : 6}px ${color}80`;

      // Hover effect
      dot.onmouseenter = () => { dot.style.transform = 'scale(1.4)'; };
      dot.onmouseleave = () => { dot.style.transform = 'scale(1)'; };

      // Click to add
      dot.onclick = () => addPlace(place);

      // Popup with name
      const popup = new mapboxgl.Popup({ offset: 12, closeButton: false })
        .setHTML(`
          <div style="font-family:Inter,sans-serif">
            <p style="font-weight:600;font-size:13px">${place.name}</p>
            <p style="font-size:11px;opacity:0.7;text-transform:capitalize">${place.category}</p>
          </div>
        `);

      const marker = new mapboxgl.Marker({ element: dot })
        .setLngLat(place.coordinates)
        .setPopup(popup)
        .addTo(map);

      markersRef.current.push(marker);
    });

    // Cleanup on unmount
    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, [map, places, selectedPlaces, addPlace]);

  return null; // renders directly to map, no JSX needed
}
```

### 3.9 Frontend — Update App.jsx + Sidebar

**`frontend/src/App.jsx`** — replace completely:

```jsx
import { useState, useEffect } from 'react';
import MapContainer from './components/MapContainer';
import PlaceMarkers from './components/PlaceMarkers';
import Sidebar from './components/Sidebar';
import PlaceChips from './components/PlaceChips';
import PlacesList from './components/PlacesList';
import useMapStore from './store/mapStore';
import api from './services/api';

export default function App() {
  const [places, setPlaces] = useState([]);
  const bbox = useMapStore((s) => s.bbox);

  // When destination changes, fetch its places for map markers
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

      <Sidebar>
        <PlaceChips />
        <PlacesList />
      </Sidebar>
    </div>
  );
}
```

---

### 🧪 TEST: Tourist Places (Frontend)

Start both backend and frontend, open `http://localhost:5173`:

| Step | What you do | What should happen |
|------|-------------|-------------------|
| 1 | Search "Goa" → select | Map flies to Goa |
| 2 | Wait 1-2 seconds | Colored dots appear on map (beaches=green, forts=amber, etc.) |
| 3 | Hover a dot | Dot grows bigger, popup shows name |
| 4 | Sidebar shows "Places to Visit" | List of POIs with category color dots |
| 5 | Click "+" on a place | Chip appears at top saying "Selected Places 1/5" |
| 6 | Add another place | Second chip. Text says "✓ Route planning available" |
| 7 | Hover chip → click × | Chip is removed |
| 8 | Add 5 places | 6th place can't be added (max 5) |
| 9 | Type "dudhsagar" in place search | Results filter to Dudhsagar Falls |
| 10 | Click a dot on map | Place gets added as chip |

✅ **If all 10 tests pass, you're done with Part 1!**

---

## ✅ Part 1 Complete

| What you built | Backend | Frontend |
|----------------|---------|----------|
| Project setup | Config, logger, error handling, app factory | Vite, Tailwind, Mapbox, Zustand |
| Health check | `GET /api/health` | — |
| City search | `GET /api/city/search?q=goa` | SearchBar + autocomplete + map flyTo |
| Tourist places | `GET /api/city/places?bbox=...` | PlacesList + PlaceChips + map markers |
| Place search | `GET /api/city/places/search?q=...&bbox=...` | In-sidebar search |

**Next Part covers:**
- Feature 4: Route Planning (AI agent + OSRM road route + green line on map)
- Feature 5: Stay Recommendations (AI agent + stay pins + detail drawer)
- Feature 6: POI Explorer (AI agent + category pins + context-aware drawer)

Say **"next"** when ready.
