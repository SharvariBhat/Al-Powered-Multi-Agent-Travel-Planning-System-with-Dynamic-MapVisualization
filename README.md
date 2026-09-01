# TripCraft: Map-First AI Travel Planner 🗺️✨

## 🌟 The Problem
Existing travel platforms like MakeMyTrip, Goibibo, and Booking.com excel at booking flights and hotels. However, they fall short when it comes to providing a cohesive, **map-based itinerary planning experience** during the trip-building phase.

When travelers select multiple places to visit, they face several challenges:
- Difficulty in understanding the geographic relationship between chosen locations.
- Finding an efficient visiting order.
- Calculating actual driving routes and travel times.
- Finding suitable accommodations conveniently located near all selected places.

Users are often forced to juggle multiple apps, manually comparing locations and piecing together their itineraries.

## 💡 The Solution
**TripCraft** revolutionizes travel planning by making it **map-first**. It unifies the entire process into one seamless workflow:

`Destination ➔ Places ➔ Route ➔ Stay`

Instead of forcing users across multiple apps, TripCraft provides a connected experience:
1. **Search** for a destination.
2. **Discover** real tourist attractions directly on the interactive map.
3. **Select** multiple places of interest.
4. **Get an AI-optimized route** with actual road distances and travel times.
5. **Find nearby stays** strategically based on the selected locations and route.

---

## 🏗️ Architecture & Tech Stack
TripCraft is built with a modern, responsive, and robust tech stack utilizing a powerful multi-agent AI backend.

### Frontend 🖥️
- **React 19 & Vite**: Ultra-fast web framework for building the user interface.
- **Tailwind CSS**: Utility-first styling for a sleek, modern, and responsive design.
- **MapLibre GL & React-Leaflet**: Powerful, interactive, map-first geographic visualization.
- **Zustand**: Lightweight and fast global state management.
- **Socket.io-Client**: Real-time communication for dynamic map updates and AI agent responses.

### Backend ⚙️
- **FastAPI**: High-performance Python backend framework.
- **LangChain Ecosystem**: Powering the AI agents (exclusively using Groq for high-speed inference).
- **Multi-Agent Architecture**: Specialized AI agents working collaboratively to handle distinct parts of the travel planning process:
  - `POI Explorer`: Discovers points of interest.
  - `Route Planner`: Optimizes travel routes based on actual geographic data.
  - `Stay Recommender`: Suggests accommodations based on geographic constraints.
  - `Budget Agent`: Manages trip cost estimations.
  - `Rental Agent`: Handles vehicle rental suggestions.
  - `Itinerary Builder`: Stitches everything into a coherent plan.
- **Python-SocketIO**: Real-time websocket server for streaming updates to the client.

---

## 🚀 Key Features

*   **Interactive Map Discovery:** Explore destinations dynamically. The map is your main interface, not just an afterthought.
*   **AI-Powered Routing:** Intelligent multi-stop route optimization minimizing travel time and distance.
*   **Contextual Stay Recommendations:** Hotel suggestions intelligently placed based on your planned route, not just a generic city center.
*   **Multi-Agent Orchestration:** Specialized AI agents collaborate in the background to build your perfect trip seamlessly.
*   **Real-time Planning:** Watch your itinerary take shape on the map as the AI agents work and communicate in real-time.

---

## 🛠️ Getting Started

You can run TripCraft in two different ways depending on your preference:
- **[Method 1: Standard Local Development (GitHub Clone)](#method-1-standard-local-development-github-clone)**
- **[Method 2: Docker Setup (Containerized & Quick Run)](#method-2-docker-setup-containerized--quick-run)**

---

### Prerequisites
- **Node.js**: v20+
- **Python**: v3.11+
- **Docker & Docker Compose** *(only required for Method 2)*
- **Groq API Keys**: 2 keys recommended (`GROQ_API_KEY` and `GROQ_STAY_API_KEY`) to prevent rate limiting across multi-agent workflows.

---

### Method 1: Standard Local Development (GitHub Clone)

Use this method if you want to develop, test, or modify the source code directly.

#### 1. Clone the Repository
```bash
git clone <your-repo-url>
cd "major project"
```

#### 2. Backend Setup
```bash
cd backend
python -m venv venv

# Activate virtual environment
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env
# Open .env and add your Groq API keys:
# GROQ_API_KEY=your_general_api_key
# GROQ_STAY_API_KEY=your_stay_recommender_api_key

# Run backend server
uvicorn server:app --reload --port 8000
```

#### 3. Frontend Setup (in a new terminal)
```bash
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

#### 4. Access the App
Open your browser at `http://localhost:5173`.

---

### Method 2: Docker Setup (Containerized & Quick Run)

#### Option A: Run Directly via Docker Hub (Fastest — No Source Code Needed)
Run these 3 commands in your terminal (make sure Docker Desktop is running):

```bash
# 1. Create a shared network
docker network create tripcraft-net

# 2. Run the Backend container (Replace YOUR_KEY_HERE with your Groq API keys)
docker run -d --name backend --network tripcraft-net -p 8000:8000 -e GROQ_API_KEY="YOUR_KEY_HERE" -e GROQ_STAY_API_KEY="YOUR_KEY_HERE" sanket7085/tripcraft-backend:latest

# 3. Run the Frontend container
docker run -d --name frontend --network tripcraft-net -p 5000:5000 sanket7085/tripcraft-frontend:latest
```

Open your browser at `http://localhost:5000` to start planning!

#### Option B: Run with Docker Compose (From Source Code)
```bash
# 1. Configure environment variables
cp backend/.env.example backend/.env

# 2. Build and start services
docker-compose up -d --build

# 3. Open browser at http://localhost:5000
```

---

*Built for a better, map-first travel experience.*
