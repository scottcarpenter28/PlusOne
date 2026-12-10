.PHONY: frontend-start frontend-stop

frontend-start:
	docker compose -f frontend/docker-compose.yml up -d

frontend-stop:
	docker compose -f frontend/docker-compose.yml down
