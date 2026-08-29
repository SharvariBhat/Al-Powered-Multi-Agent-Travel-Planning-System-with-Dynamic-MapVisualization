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