.PHONY: frontend-start frontend-stop backend-start backend-stop start-all stop-all rebuild-all migrate-up migrate-down migrate-init migrate-autogenerate deploy

# ── Production deployment ──────────────────────────────────────────

deploy:
	./run.sh --pull

frontend-start:
	docker compose -f frontend/docker-compose.yml up -d

frontend-stop:
	docker compose -f frontend/docker-compose.yml down

backend-start:
	docker compose -f backend/docker-compose.yml up -d

backend-stop:
	docker compose -f backend/docker-compose.yml down

start-all:
	docker compose up -d

stop-all:
	docker compose down

rebuild-all:
	docker compose up -d --build --force-recreate

migrate-up:
	bash backend/scripts/migrate.sh upgrade-head

migrate-down:
	bash backend/scripts/migrate.sh downgrade-one

migrate-init:
	bash backend/scripts/migrate.sh init

migrate-autogenerate:
	bash backend/scripts/migrate.sh autogenerate $(msg)

# ── Linting & formatting ───────────────────────────────────────────

.PHONY: lint format check-all lint.frontend lint.backend format.frontend format.backend

lint: lint.frontend lint.backend
lint.frontend:
	npm --prefix frontend run lint
lint.backend:
	ruff check backend/

format: format.frontend format.backend
format.frontend:
	npm --prefix frontend run format
format.backend:
	black backend/ && ruff format backend/

check-all: lint format

# ── Testing ────────────────────────────────────────────────────────

.PHONY: test test-frontend test-backend test-all

test: test-all

test-frontend:
	docker compose -f docker-compose.test.yml up --abort-on-container-exit frontend-test && \
	docker compose -f docker-compose.test.yml down

test-backend:
	docker compose -f docker-compose.test.yml up --build --abort-on-container-exit backend-test postgres-test && \
	docker compose -f docker-compose.test.yml down

.PHONY: test-db
test-db:
	bash backend/scripts/test_db_setup.sh

test-all: test-backend test-frontend
