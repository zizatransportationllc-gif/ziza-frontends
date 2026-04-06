#!/usr/bin/env bash
set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"

echo "[tests] compiling backend"
python -m compileall -q "$PROJECT_ROOT/apps/api"

echo "[tests] running backend unit tests"
(
  cd "$PROJECT_ROOT/apps/api"
  pytest -q
)
