FROM python:3.11

WORKDIR /app

# Install system dependencies if any are needed (e.g., for building extensions)
# RUN apt-get update && apt-get install -y gcc

# Copy requirements and install
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy the rest of the backend source code
COPY . .

# Expose the FastAPI port
EXPOSE 8000

# Run the Uvicorn server, binding to all interfaces (0.0.0.0)
CMD ["uvicorn", "server:app", "--host", "0.0.0.0", "--port", "8000"]
