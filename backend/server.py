import uvicorn
from src.app import create_app
from src.config.index import get_settings

app = create_app()

if __name__ == "__main__":
    settings = get_settings()
    uvicorn.run("server:app", host="127.0.0.1", port=settings.port, reload=True)

