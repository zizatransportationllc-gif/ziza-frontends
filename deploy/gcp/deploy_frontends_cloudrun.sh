#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-project-7ab72fe6-c5cb-45dd-a75}"
REGION="${REGION:-us-east1}"
ARTIFACT_REPOSITORY ="${REPOSITORY:-ziza-frontends}"
PLATFORM="${PLATFORM:-managed}"
ALLOW_UNAUTH="${ALLOW_UNAUTH:-true}"

CUSTOMER_SERVICE="${CUSTOMER_SERVICE:-ziza-web-customer}"
DRIVER_SERVICE="${DRIVER_SERVICE:-ziza-web-driver}"
ADMIN_SERVICE="${ADMIN_SERVICE:-ziza-web-admin}"

CUSTOMER_API_BASE_URL="${CUSTOMER_API_BASE_URL:-https://api.example.com}"
DRIVER_API_BASE_URL="${DRIVER_API_BASE_URL:-https://api.example.com}"
ADMIN_API_BASE_URL="${ADMIN_API_BASE_URL:-https://api.example.com}"

AUTH_MODE="${AUTH_MODE:-mock}"
KEYCLOAK_URL="${KEYCLOAK_URL:-https://auth.example.com}"
KEYCLOAK_REALM="${KEYCLOAK_REALM:-ziza}"
CUSTOMER_KEYCLOAK_CLIENT_ID="${CUSTOMER_KEYCLOAK_CLIENT_ID:-web-customer}"
DRIVER_KEYCLOAK_CLIENT_ID="${DRIVER_KEYCLOAK_CLIENT_ID:-web-driver}"
ADMIN_KEYCLOAK_CLIENT_ID="${ADMIN_KEYCLOAK_CLIENT_ID:-web-admin}"

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
cd "$ROOT_DIR"

required_vars=(
  PROJECT_ID REGION ARTIFACT_REPOSITORY TAG
  VITE_API_BASE VITE_KEYCLOAK_URL VITE_KEYCLOAK_REALM
  CUSTOMER_CLIENT_ID DRIVER_CLIENT_ID ADMIN_CLIENT_ID
  CUSTOMER_SERVICE_NAME DRIVER_SERVICE_NAME ADMIN_SERVICE_NAME
)
for name in "${required_vars[@]}"; do
  if [[ -z "${!name:-}" ]]; then
    echo "[error] Missing required variable: $name" >&2
    exit 1
  fi
done

MAX_INSTANCES="${MAX_INSTANCES:-5}"
MIN_INSTANCES="${MIN_INSTANCES:-0}"
MEMORY="${MEMORY:-512Mi}"
CPU="${CPU:-1}"

REPO_HOST="${REGION}-docker.pkg.dev"
REPO_PATH="${REPO_HOST}/${PROJECT_ID}/${ARTIFACT_REPOSITORY}"

echo "[info] project=$PROJECT_ID region=$REGION repository=$ARTIFACT_REPOSITORY tag=$TAG"

gcloud config set project "$PROJECT_ID" >/dev/null

gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com >/dev/null

if ! gcloud artifacts repositories describe "$ARTIFACT_REPOSITORY" --location "$REGION" >/dev/null 2>&1; then
  gcloud artifacts repositories create "$ARTIFACT_REPOSITORY"     --repository-format=docker     --location="$REGION"     --description="Ziza frontends"
fi

gcloud auth configure-docker "$REPO_HOST" --quiet

build_and_deploy() {
  local app="$1"
  local service_name="$2"
  local client_id="$3"
  local image="${REPO_PATH}/${app}:${TAG}"
  echo "[info] Building ${app} -> ${image}"
  docker buildx build     -f "deploy/gcp/${app}/Dockerfile.cloudrun"     --build-arg VITE_API_BASE="$VITE_API_BASE"     --build-arg VITE_KEYCLOAK_URL="$VITE_KEYCLOAK_URL"     --build-arg VITE_KEYCLOAK_REALM="$VITE_KEYCLOAK_REALM"     --build-arg VITE_KEYCLOAK_CLIENT_ID="$client_id"     -t "$image"     --push     .

  echo "[info] Deploying Cloud Run service ${service_name}"
  gcloud run deploy "$service_name"     --image "$image"     --region "$REGION"     --platform managed     --allow-unauthenticated     --port 8080     --min-instances "$MIN_INSTANCES"     --max-instances "$MAX_INSTANCES"     --memory "$MEMORY"     --cpu "$CPU"

  local url
  url="$(gcloud run services describe "$service_name" --region "$REGION" --format='value(status.url)')"
  echo "[ok] ${service_name}: ${url}"
}

build_and_deploy "web-customer" "$CUSTOMER_SERVICE_NAME" "$CUSTOMER_CLIENT_ID"
build_and_deploy "web-driver" "$DRIVER_SERVICE_NAME" "$DRIVER_CLIENT_ID"
build_and_deploy "web-admin" "$ADMIN_SERVICE_NAME" "$ADMIN_CLIENT_ID"
