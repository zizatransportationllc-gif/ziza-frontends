#!/usr/bin/env bash
set -euo pipefail

echo "[release] backend compile"
python -m compileall -q apps/api

echo "[release] backend tests"
pytest -q apps/api/tests

check_front () {
  local dir="$1"
  echo "[release] frontend install/build: $dir"
  cd "$dir"
  rm -rf node_modules
  if [ -f package-lock.json ]; then
    npm ci --include=dev --registry=https://registry.npmjs.org/
  else
    npm install --include=dev --no-audit --no-fund --registry=https://registry.npmjs.org/
  fi
  npm run build
  cd - >/dev/null
}

check_front apps/web-customer
check_front apps/web-driver
check_front apps/web-admin

echo "[release] docker build api"
docker build -t ziza-api-check apps/api
echo "[release] docker build web-customer"
docker build -t ziza-web-customer-check apps/web-customer
echo "[release] docker build web-driver"
docker build -t ziza-web-driver-check apps/web-driver
echo "[release] docker build web-admin"
docker build -t ziza-web-admin-check apps/web-admin

echo "[release] all checks passed"
