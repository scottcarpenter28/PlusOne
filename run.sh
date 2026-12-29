#!/usr/bin/env bash
# Deploy or refresh the PlusOne production stack.
#
# Usage:
#   ./run.sh           start (or restart) the stack with locally available images
#   ./run.sh --pull    refresh images from GHCR first, then start
#
# What it does:
#   1. start postgres and wait until it is healthy
#   2. apply database migrations (alembic upgrade head — idempotent, so
#      re-running is safe and a no-op when the schema is up to date)
#   3. start backend + frontend
#   4. smoke-check the frontend

set -euo pipefail
cd "$(dirname "$0")"

COMPOSE="docker compose -f docker-compose.prod.yml"

PULL=false
if [[ "${1:-}" == "--pull" ]]; then
  PULL=true
fi

if [[ "$PULL" == true ]]; then
  echo "==> Pulling latest images from GHCR"
  $COMPOSE pull
fi

echo "==> Starting postgres"
$COMPOSE up -d postgres

echo "==> Waiting for postgres to become healthy"
for i in $(seq 1 30); do
  if $COMPOSE exec -T postgres pg_isready -U postgres -d fitness_tracker >/dev/null 2>&1; then
    break
  fi
  if (( i == 30 )); then
    echo "postgres did not become healthy in time" >&2
    $COMPOSE logs postgres || true
    exit 1
  fi
  sleep 2
done

echo "==> Applying database migrations"
$COMPOSE run --rm backend alembic upgrade head

echo "==> Starting backend and frontend"
$COMPOSE up -d backend frontend

echo "==> Smoke-checking the frontend"
for i in $(seq 1 15); do
  if curl -fsS http://localhost:3000/ >/dev/null 2>&1; then
    echo "PlusOne is up: http://localhost:3000"
    exit 0
  fi
  sleep 2
done

echo "Frontend did not respond in time. Check logs:" >&2
echo "  docker compose -f docker-compose.prod.yml logs frontend" >&2
exit 1