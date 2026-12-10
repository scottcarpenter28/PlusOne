FROM python:3.12-slim

# Install system deps for building native packages
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc libc-dev libpq-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copy requirements first for better Docker layer caching
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY . .

# Expose port for uvicorn
EXPOSE 8000

# Run with reload in dev mode
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]
