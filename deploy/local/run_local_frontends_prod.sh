#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

echo "[info] Building and starting production-like frontend containers on localhost:3000/3001/3002"
echo "[info] Expected backend:  http://localhost:8000"
echo "[info] Expected keycloak: http://localhost:8080"

docker compose -f deploy/local/docker-compose.frontends-prod.yml up --build -d

echo "[ok] web-customer: http://localhost:3000"
echo "[ok] web-driver:   http://localhost:3001"
echo "[ok] web-admin:    http://localhost:3002"
