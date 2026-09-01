# Loads .env values into a simple object
# We use @lru_cache so this only runs once (Singleton pattern)

import os
from functools import lru_cache
from dotenv import load_dotenv

load_dotenv()  # reads .env file


class Settings:
    def __init__(self):
        self.port = int(os.getenv("PORT", 5000))
        self.frontend_url = os.getenv(
            "FRONTEND_URL",
            "http://localhost:5173"
        )
        
        # Groq API Keys (Split across agents for load balancing & avoiding rate limits)
        # Key 1: Planning agents (Route Planner, Itinerary Builder, Stay Recommender)
        raw_key_1 = (os.getenv("GROQ_API_KEY_1") or os.getenv("GROQ_API_KEY", "")).strip()
        self.groq_api_key_1 = raw_key_1 if not raw_key_1.startswith("your_") else ""

        # Key 2: Logistics & Economics agents (Travel Route, Rental, Budget, POI Explorer)
        raw_key_2 = (
            os.getenv("GROQ_API_KEY_2")
            or os.getenv("GROQ_SECONDARY_API_KEY")
            or os.getenv("GROQ_STAY_API_KEY")
            or ""
        ).strip()
        self.groq_api_key_2 = (
            raw_key_2 if raw_key_2 and not raw_key_2.startswith("your_")
            else self.groq_api_key_1
        )
        
        # Primary default key & models for backward compatibility
        self.groq_api_key = self.groq_api_key_1
        self.groq_stay_api_key = self.groq_api_key_1
        self.groq_model = os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b")
        self.model_name = self.groq_model
        self.model_temperature = float(os.getenv("MODEL_TEMPERATURE", 0.3))
        self.groq_stay_model = os.getenv("GROQ_STAY_MODEL") or self.groq_model


        # External Free APIs (OpenStreetMap ecosystem)
        self.osrm_url = os.getenv("OSRM_URL", "https://router.project-osrm.org")
        self.overpass_url = os.getenv("OVERPASS_URL", "https://overpass-api.de/api/interpreter")
        self.nominatim_url = os.getenv(
            "NOMINATIM_URL",
            "https://nominatim.openstreetmap.org",
        )


@lru_cache(maxsize=1)
def get_settings():
    """Call this anywhere to get config. Only creates one Settings object ever."""
    return Settings()