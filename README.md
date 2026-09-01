# TripCraft: Map-First AI Travel Planner 🗺️✨

## 🌟 The Problem
Existing travel platforms like MakeMyTrip, Goibibo, and Booking.com excel at booking flights and hotels. However, they fall short when it comes to providing a cohesive, **map-based itinerary planning experience** during the trip-building phase.

When travelers select multiple places to visit, they face several challenges:
- Difficulty in understanding the geographic relationship between chosen locations.
- Finding an efficient visiting order.
- Calculating actual driving routes and travel times.
- Finding suitable accommodations conveniently located near all selected places.

Users are often forced to juggle multiple apps, manually comparing locations and piecing together their itineraries.

---

## 💡 The Solution
**TripCraft** revolutionizes travel planning by making it **map-first**. It unifies the entire process into one seamless workflow:

`Destination ➔ Places ➔ Route ➔ Stay ➔ Itinerary ➔ Transit ➔ Rental ➔ Budget`

Instead of forcing users across multiple apps, TripCraft provides a connected experience:
1. **Search** for any destination in India.
2. **Discover** real tourist attractions and hidden gems directly on the interactive map.
3. **Select** multiple places of interest.
4. **Get an AI-optimized route** with actual road distances, driving times, and OSRM turn-by-turn road geometry.
5. **Find nearby stays** strategically based on the selected locations and route using real OpenStreetMap data.
6. **Generate a day-by-day itinerary**, transit options (train/flight/bus), local rentals, and realistic expense breakdown.

---

## 🏗️ Architecture & Tech Stack
TripCraft is built with a modern, responsive, and robust tech stack utilizing a powerful multi-agent AI backend.

### Frontend 🖥️
- **React 19 & Vite**: Ultra-fast web framework for building the user interface.
- **Tailwind CSS**: Utility-first styling for a sleek, modern, and responsive design.
- **MapLibre GL & React-Leaflet**: Powerful, interactive, map-first geographic visualization.
- **Zustand**: Lightweight and fast global state management.
- **Socket.io-Client**: Real-time communication for live agent status streaming and dynamic map updates.

### Backend ⚙️
- **FastAPI & Uvicorn**: High-performance asynchronous Python backend framework.
- **LangChain Ecosystem**: Powering the AI agents with Groq LLMs.
- **Dual API Key Load Balancing**: Splits agent workload across two keys (`GROQ_API_KEY` and `GROQ_API_KEY_2`) to prevent rate limits.
- **7-Agent Orchestration**:
  - `Route Planner Agent`: Optimizes waypoint visiting order to minimize travel distance.
  - `Stay Recommender Agent`: Contextual accommodation discovery near itinerary waypoints.
  - `POI Explorer Agent`: Discovers local spots and cultural landmarks.
  - `Itinerary Builder Agent`: Generates day-by-day schedules with realistic timings and tips.
  - `Transit & Travel Route Agent`: Finds inter-city transit (trains, flights, buses).
  - `Rental Agent`: Suggests local self-drive cars, scooters, and bike rentals.
  - `Budget Agent`: Aggregates and calculates a comprehensive expense breakdown.
- **Python-SocketIO**: Asynchronous ASGI websocket server for live streaming agent execution progress.

---

## 🚀 Key Features

* **Interactive Map Discovery:** Explore destinations dynamically. The map is your main interface, not an afterthought.
* **Multi-Stop Route Optimization:** Computes the fastest order of stops and maps real driving paths.
* **Contextual Stay Recommendations:** Accommodations strategically positioned along your route to minimize travel fatigue.
* **Live 7-Agent Pipeline:** Watch each specialized AI agent execute sequentially with live UI progress indicators.
* **Dual API Key Support:** Built-in rate limit protection and load balancing.

---

## 🛠️ Getting Started

You can run TripCraft in multiple ways:
1. **[Method 1: Quick Run via Docker Hub (Fastest — Pre-built Images)](#-method-1-quick-run-via-docker-hub-fastest--no-build-needed)**
2. **[Method 2: Docker Compose (Build from Source)](#-method-2-docker-compose-build-from-source)**
3. **[Method 3: Manual Docker Build & Run (Individual Containers)](#-method-3-manual-docker-commands-with-volume-mounting)**
4. **[Method 4: Standard Local Development (Vite + Python Virtual Environment)](#-method-4-standard-local-development)**

---

### 🔑 Environment Variables Setup

Before running via any method, set up your backend environment variables:

1. In the `backend/` directory, create a `.env` file:
   ```bash
   cp backend/.env.example backend/.env
   ```
2. Open `backend/.env` and add your **Groq API Keys** ([Get free keys from Groq Console](https://console.groq.com)):
   ```env
   # Server Configuration
   PORT=8000
   FRONTEND_URL=http://localhost:5173

   # Groq API Keys (Dual-Key Load Balancing)
   # Key 1: Route Planner, Itinerary Builder, Stay Recommender
   GROQ_API_KEY=gsk_your_primary_groq_key_here

   # Key 2: Transit Agent, Rental Agent, Budget Agent, POI Explorer
   GROQ_API_KEY_2=gsk_your_secondary_groq_key_here

   GROQ_MODEL=qwen/qwen3.8-27b
   ```

---

## 🐳 Method 1: Quick Run via Docker Hub (Fastest — No Build Needed)

Run the pre-built images directly from Docker Hub in 3 simple commands (make sure Docker is running):

```bash
# 1. Create a shared container network
docker network create tripcraft-net

# 2. Run the Backend container (Replace with your Groq API keys)
docker run -d --name backend --network tripcraft-net -p 8000:8000 \
  -e GROQ_API_KEY="YOUR_PRIMARY_GROQ_KEY" \
  -e GROQ_API_KEY_2="YOUR_SECONDARY_GROQ_KEY" \
  sanket7085/tripcraft-backend:latest

# 3. Run the Frontend container
docker run -d --name frontend --network tripcraft-net -p 5000:5000 \
  sanket7085/tripcraft-frontend:latest
```

> **Open in browser:** [http://localhost:5000](http://localhost:5000)

---

## 🚀 Method 2: Docker Compose (Build from Source)

Run the entire application (Backend + Frontend + Nginx + WebSockets) with one command.

The `docker-compose.yml` automatically **mounts your `backend/.env` file** containing your API keys into the backend container (`./backend/.env:/app/.env:ro`), so any API key changes on your host machine take effect immediately without rebuilding!

### 1. Build and Start Services
```bash
# From the project root directory:
docker compose up --build -d
```
*(On older Docker versions, use `docker-compose up --build -d`)*

### 2. Check Container Status
```bash
docker compose ps
```

### 3. View Live Logs
```bash
# View logs from all services:
docker compose logs -f

# View backend logs only:
docker compose logs -f backend

# View frontend logs only:
docker compose logs -f frontend
```

### 4. Access the Application
- **Frontend**: [http://localhost:5000](http://localhost:5000)
- **Backend API & Swagger Docs**: [http://localhost:8000/api-docs](http://localhost:8000/api-docs)

### 5. Stop Containers
```bash
docker compose down
```

---

## 📦 Method 3: Manual Docker Commands (With Volume Mounting)

If you prefer building and running each Docker container individually, you can **mount your API keys** either via a volume mount (`-v`) or `--env-file`.

### 1. Create a Dedicated Docker Network
```bash
docker network create tripcraft-net
```

### 2. Build and Run the Backend Container
```bash
# 1. Build backend image
docker build -t tripcraft-backend ./backend

# 2. Run backend container with API keys mounted directly:
# Option A: Volume mount .env (recommended - live key updates without container recreation)
# On Windows PowerShell:
docker run -d \
  --name tripcraft-backend \
  --network tripcraft-net \
  -p 8000:8000 \
  -v "${PWD}/backend/.env:/app/.env:ro" \
  tripcraft-backend

# On Linux / macOS:
docker run -d \
  --name tripcraft-backend \
  --network tripcraft-net \
  -p 8000:8000 \
  -v "$(pwd)/backend/.env:/app/.env:ro" \
  tripcraft-backend

# Option B: Pass via --env-file
docker run -d \
  --name tripcraft-backend \
  --network tripcraft-net \
  -p 8000:8000 \
  --env-file ./backend/.env \
  tripcraft-backend
```

### 3. Build and Run the Frontend Container (Nginx)
```bash
# 1. Build frontend image
docker build -t tripcraft-frontend ./frontend

# 2. Run frontend container
docker run -d \
  --name tripcraft-frontend \
  --network tripcraft-net \
  -p 5000:5000 \
  tripcraft-frontend
```

### 4. Manage Containers
```bash
# View running containers
docker ps

# Check backend logs
docker logs -f tripcraft-backend

# Stop and remove containers
docker stop tripcraft-frontend tripcraft-backend
docker rm tripcraft-frontend tripcraft-backend
docker network rm tripcraft-net
```

---

## 💻 Method 4: Standard Local Development

Use this method if you want to develop or modify source code with live hot-reloading.

### 1. Prerequisites
- **Node.js**: v20+
- **Python**: v3.11+

### 2. Backend Setup
```bash
cd backend

# Create virtual environment
python -m venv venv

# Activate virtual environment:
# Windows (PowerShell):
.\venv\Scripts\Activate.ps1
# Windows (CMD):
.\venv\Scripts\activate.bat
# macOS / Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start FastAPI server
python server.py
# (Runs on http://localhost:8000)
```

### 3. Frontend Setup (in a new terminal)
```bash
cd frontend

# Install npm dependencies
npm install

# Start Vite dev server
npm run dev
# (Runs on http://localhost:4173 or http://localhost:5173)
```

### 4. Access the App
Open your browser at [http://localhost:5173](http://localhost:5173) or [http://localhost:4173](http://localhost:4173).

---

## 🔧 Docker Troubleshooting

| Issue | Cause | Solution |
| :--- | :--- | :--- |
| **Port 8000 or 5000 already in use** | Another process is using the port. | Change port binding in `docker-compose.yml` (e.g. `"8001:8000"` or `"5001:5000"`) or stop the occupying process. |
| **`401 Invalid API Key`** | Missing or placeholder Groq keys. | Verify that `GROQ_API_KEY` and `GROQ_API_KEY_2` in `backend/.env` have valid keys starting with `gsk_`. |
| **WebSocket / Socket.IO connection failed** | Container network issue. | Ensure both containers share the same network (`tripcraft-net` or docker compose default network). |
| **Frontend changes not reflecting** | Docker cached older build. | Rebuild images with `docker compose build --no-cache` or `docker compose up --build -d`. |

---

*Built with ❤️ for a better, map-first travel experience.*
