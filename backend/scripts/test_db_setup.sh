#!/usr/bin/env bash
# Create and prepare the local PostgreSQL test database.
#
# The dev postgres from the root docker-compose.yml (exposes port 5432)
# hosts the test database. Table schemas are provisioned automatically on
# the first pytest run (Base.metadata.create_all in the pg_client fixture),
# so this script only needs to ensure the database itself exists.
#
# Usage: make test-db   (or run this script directly)
# Reset: docker compose exec postgres psql -U postgres \
#        -c "DROP DATABASE IF EXISTS fitness_tracker_test"

set -euo pipefail

TEST_DATABASE_URL="${TEST_DATABASE_URL:-postgresql+psycopg2://postgres:postgres@localhost:5432/fitness_tracker_test}"
TEST_DB_NAME="${TEST_DB_NAME:-fitness_tracker_test}"

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
COMPOSE="docker compose -f ${REPO_ROOT}/docker-compose.yml"

# Start the dev postgres (idempotent)
$COMPOSE up -d postgres

# Wait until it accepts connections
for _ in $(seq 1 30); do
    if $COMPOSE exec -T postgres pg_isready -U postgres -q 2>/dev/null; then
        break
    fi
    sleep 1
done

if ! $COMPOSE exec -T postgres pg_isready -U postgres -q 2>/dev/null; then
    echo "ERROR: postgres did not become ready in time" >&2
    exit 1
fi

# Create the test database if it doesn't already exist
if [ "$($COMPOSE exec -T postgres psql -U postgres -tAc \
        "SELECT 1 FROM pg_database WHERE datname = '${TEST_DB_NAME}'")" = "1" ]; then
    echo "Database '${TEST_DB_NAME}' already exists — skipping create."
else
    $COMPOSE exec -T postgres psql -U postgres -c "CREATE DATABASE ${TEST_DB_NAME}"
fi

echo "Test database ready."
echo "  URL: ${TEST_DATABASE_URL}"
echo "  Run: cd backend && pytest tests/test_exercise_update_delete.py tests/test_record_update_delete.py -v"