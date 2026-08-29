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


@lru_cache(maxsize=1)
def get_settings():
    """Call this anywhere to get config. Only creates one Settings object ever."""
    return Settings()