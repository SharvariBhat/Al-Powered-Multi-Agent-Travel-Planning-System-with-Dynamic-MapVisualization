import asyncio
from contextlib import asynccontextmanager

import httpx
import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.config.index import get_settings
from src.config.logger import logger
from src.config.socket import sio
from src.services.pipeline_service import run_full_pipeline
from src.utils.api_error import ApiError
from src.middleware.error_handler import (
    handle_api_error,
    handle_generic_error,
)
from src.routes.trip_routes import router as trip_router
from src.routes.city_routes import router as city_router
from src.routes.media_routes import router as media_router


_http_client: httpx.AsyncClient = None


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Runs on startup and shutdown."""
    global _http_client
    # Startup — create a reusable HTTP client
    _http_client = httpx.AsyncClient(timeout=30.0)
    app.state.http_client = _http_client

    logger.info("✅ Server started")

    yield

    # Shutdown — close the HTTP client
    await _http_client.aclose()

    logger.info("🛑 Server stopped")


@sio.on("planTrip")
async def handle_plan_trip(sid, data):
    """Handles pipeline trigger from Socket.IO client and runs full agent pipeline in background."""
    logger.info(f"🚀 planTrip received from SID {sid}")
    client = _http_client or httpx.AsyncClient(timeout=30.0)
    asyncio.create_task(run_full_pipeline(sid, data, client))


def create_app():
    settings = get_settings()

    fastapi_app = FastAPI(
        title="TripCraft API",
        docs_url="/api-docs",
        lifespan=lifespan,
    )

    # Allow frontend to call our API
    fastapi_app.add_middleware(
        CORSMiddleware,
        allow_origins=[settings.frontend_url, "http://localhost:5173", "*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Register error handlers
    fastapi_app.add_exception_handler(
        ApiError,
        handle_api_error,
    )

    fastapi_app.add_exception_handler(
        Exception,
        handle_generic_error,
    )

    # Register routes
    fastapi_app.include_router(trip_router, prefix="/api/trip")
    fastapi_app.include_router(city_router, prefix="/api/city")
    fastapi_app.include_router(media_router, prefix="/api/media")

    # Health check
    @fastapi_app.get("/api/health")
    async def health():
        return {
            "status": "OK",
            "service": "tripcraft",
        }

    # Wrap FastAPI with Socket.IO ASGI app
    combined_app = socketio.ASGIApp(sio, other_asgi_app=fastapi_app)
    return combined_app