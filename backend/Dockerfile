# Production image for the PlusOne FastAPI backend.
# psycopg2-binary and cryptography ship manylinux wheels, so no build
# toolchain (gcc / libpq-dev) is needed.
FROM python:3.12-slim

WORKDIR /app

# Install dependencies first for better Docker layer caching
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy only what the production image needs (no tests, dev configs, or secrets)
COPY app ./app
COPY alembic ./alembic
COPY alembic.ini .

# Run as a non-root user
RUN useradd --create-home --uid 1000 appuser && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

# Production server: no --reload, no dev mode
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]