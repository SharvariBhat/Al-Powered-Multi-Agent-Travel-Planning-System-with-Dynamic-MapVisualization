import socketio
from src.config.logger import logger
from src.config.index import get_settings


settings  = get_settings()

sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=[settings.frontend_url, "http://localhost:5173", "*"],
)

@sio.event
async def connect(sid,environ):
    logger.info(f"⚡ Client connected: {sid}")
    await sio.emit("connection_status", {"status": "connected", "sid": sid}, to=sid)

@sio.event
async def disconnect(sid):
    logger.info(f"🔌 Client disconnected: {sid}")


async def emit_agent_progress(sid: str, agent_name: str, status: str, data=None):
    """
    Emit live progress update to a specific connected client.
    status: 'running' | 'completed' | 'failed'
    """
    await sio.emit(
        "agentUpdate",
        {
            "agent": agent_name,
            "status": status,
            "data": data,
        },
        to=sid,
    )