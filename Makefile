.PHONY: help build up down restart logs shell-server shell-client seed migrate clean

help: ## Show this help message
	@echo 'Usage: make [target]'
	@echo ''
	@echo 'Available targets:'
	@awk 'BEGIN {FS = ":.*?## "} /^[a-zA-Z_-]+:.*?## / {printf "  %-15s %s\n", $$1, $$2}' $(MAKEFILE_LIST)

build: ## Build Docker images
	docker-compose build

build-dev: ## Build Docker images for development
	docker-compose -f docker-compose.dev.yml build

up: ## Start containers (production)
	docker-compose up -d

up-dev: ## Start containers (development)
	docker-compose -f docker-compose.dev.yml up -d

down: ## Stop containers
	docker-compose down
	docker-compose -f docker-compose.dev.yml down

restart: ## Restart containers
	docker-compose restart
	docker-compose -f docker-compose.dev.yml restart

logs: ## View logs
	docker-compose logs -f

logs-server: ## View server logs
	docker-compose logs -f server

logs-client: ## View client logs
	docker-compose logs -f client

shell-server: ## Open shell in server container
	docker-compose exec server sh

shell-client: ## Open shell in client container
	docker-compose exec client sh

migrate: ## Run database migrations
	docker-compose exec server npm run prisma:migrate

seed: ## Seed database with sample data
	docker-compose exec server npm run prisma:seed

init-db: migrate seed ## Initialize database (migrate + seed)

clean: ## Remove containers, volumes, and images
	docker-compose down -v --rmi all
	docker-compose -f docker-compose.dev.yml down -v --rmi all

clean-data: ## Remove database data (keep containers)
	rm -rf server/prisma/dev.db
	rm -rf server/prisma/dev.db-journal
	rm -rf server/prisma/migrations

