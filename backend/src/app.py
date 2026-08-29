from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.config.index import get_settings
from src.config.logger import logger
from src.utils.api_error import ApiError
from src.middleware.error_handler import (
    handle_api_error,
    handle_generic_error,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Runs on startup and shutdown."""

    # Startup — create a reusable HTTP client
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
        docs_url="/api-docs",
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
    app.add_exception_handler(
        ApiError,
        handle_api_error,
    )

    app.add_exception_handler(
        Exception,
        handle_generic_error,
    )

    # Health check
    @app.get("/api/health")
    async def health():
        return {
            "status": "OK",
            "service": "tripcraft",
        }

    # Register routes
    from src.routes.city_routes import router as city_router

    app.include_router(
        city_router,
        prefix="/api/city",
    )

    return app