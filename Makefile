.PHONY: frontend-start frontend-stop backend-start backend-stop start-all stop-all rebuild-all migrate-up migrate-down migrate-init migrate-autogenerate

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
