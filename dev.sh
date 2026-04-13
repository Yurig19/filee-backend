#!/usr/bin/env bash
set -euo pipefail

# ─── Colors ───────────────────────────────────────────────────────────────────
RED='\033[0;31m'; GREEN='\033[0;32m'; YELLOW='\033[1;33m'; CYAN='\033[0;36m'; NC='\033[0m'
log()  { echo -e "${CYAN}[dev]${NC} $*"; }
ok()   { echo -e "${GREEN}[dev]${NC} $*"; }
warn() { echo -e "${YELLOW}[dev]${NC} $*"; }
err()  { echo -e "${RED}[dev]${NC} $*"; }

# ─── docker-compose binary (v1 com hífen, v2 como plugin) ────────────────────
if command -v docker-compose &>/dev/null; then
  DC="docker-compose"
elif docker compose version &>/dev/null 2>&1; then
  DC="docker compose"
else
  err "docker-compose not found. Install Docker Desktop or docker-compose."
  exit 1
fi

# ─── .env check ───────────────────────────────────────────────────────────────
if [ ! -f .env ]; then
  err ".env not found. Create and fill it before running:"
  echo "      cp .env.example .env"
  exit 1
fi

# ─── Infra (apenas postgres + rabbitmq) ───────────────────────────────────────
log "Starting infrastructure (postgres + rabbitmq)..."
$DC up -d postgres rabbitmq

# ─── Wait for postgres ────────────────────────────────────────────────────────
log "Waiting for postgres to be healthy..."
for i in $(seq 1 30); do
  if $DC exec -T postgres pg_isready -q 2>/dev/null; then
    ok "Postgres is ready."
    break
  fi
  if [ "$i" -eq 30 ]; then
    err "Postgres did not become healthy. Check: $DC logs postgres"
    exit 1
  fi
  sleep 2
done

# ─── Wait for rabbitmq ────────────────────────────────────────────────────────
log "Waiting for RabbitMQ to be healthy..."
for i in $(seq 1 30); do
  if $DC exec -T rabbitmq rabbitmq-diagnostics -q ping 2>/dev/null; then
    ok "RabbitMQ is ready."
    break
  fi
  if [ "$i" -eq 30 ]; then
    err "RabbitMQ did not become healthy. Check: $DC logs rabbitmq"
    exit 1
  fi
  sleep 2
done

# ─── Prisma ───────────────────────────────────────────────────────────────────
log "Generating Prisma client..."
pnpm exec prisma generate

log "Applying pending migrations..."
pnpm exec prisma migrate deploy

# ─── Start services ───────────────────────────────────────────────────────────
ok "Starting API Gateway and Notifications Service..."
echo ""

# Ctrl+C derruba os dois processos
trap 'echo ""; warn "Shutting down..."; kill "$GW_PID" "$NS_PID" 2>/dev/null; wait 2>/dev/null; ok "Done."; exit 0' SIGINT SIGTERM

pnpm start:dev:gateway &
GW_PID=$!

pnpm start:dev:notifications &
NS_PID=$!

wait "$GW_PID" "$NS_PID"
