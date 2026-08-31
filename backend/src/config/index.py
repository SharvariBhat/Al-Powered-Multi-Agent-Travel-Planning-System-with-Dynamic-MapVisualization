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
        
        # Groq (Routing & General LLM)
        self.groq_api_key = os.getenv("GROQ_API_KEY", "")
        self.groq_model = os.getenv("GROQ_MODEL", "qwen/qwen3.8-27b")
        self.model_name = self.groq_model
        self.model_temperature = float(os.getenv("MODEL_TEMPERATURE", 0.3))
        
        # Groq Stay Recommendation (dedicated key & model)
        self.groq_stay_api_key = os.getenv("GROQ_STAY_API_KEY") or self.groq_api_key
        self.groq_stay_model = os.getenv("GROQ_STAY_MODEL") or self.groq_model

        # Ollama (Local LLM — no API key needed)
        self.ollama_url = os.getenv("OLLAMA_URL", "http://localhost:11434")
        self.ollama_model = os.getenv("OLLAMA_MODEL", "qwen3:4b")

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