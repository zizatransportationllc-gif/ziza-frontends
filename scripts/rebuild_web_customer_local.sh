#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR/apps/web-customer"
rm -rf node_modules package-lock.json
npm install --package-lock-only --registry=https://registry.npmjs.org/ --no-audit --no-fund
npm ci --registry=https://registry.npmjs.org/ --no-audit --no-fund
npm run build
