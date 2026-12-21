#!/usr/bin/env bash
# Run Alembic migrations against the backend container.
# Usage: make migrate-up | migrate-down | migrate-init

set -euo pipefail

ACTION="${1:-help}"

case "$ACTION" in
  upgrade-head)
    docker compose exec backend alembic upgrade head
    ;;
  downgrade-one)
    docker compose exec backend alembic downgrade -1
    ;;
  init|init-db)
    docker compose exec backend alembic init alembic || true
    ;;
  autogenerate)
    MSG="${2:-}"
    if [ -z "$MSG" ]; then
      echo "Usage: $0 autogenerate <migration-message>"
      exit 1
    fi
    docker compose exec backend alembic revision --autogenerate -m "$MSG"
    ;;
  *)
    echo "Usage: $0 {upgrade-head|downgrade-one|init}"
    exit 1
    ;;
esac
