#!/usr/bin/env bash
set -euo pipefail

PROJECT_ID="${PROJECT_ID:-7ab72fe6-c5cb-45dd-a75}"
REGION="${REGION:-us-east1}"
REPOSITORY="${REPOSITORY:-ziza-frontends}"
SERVICE_ACCOUNT_NAME="${SERVICE_ACCOUNT_NAME:-github-cloudrun-deployer}"

gcloud config set project "${PROJECT_ID}"

gcloud services enable   run.googleapis.com   artifactregistry.googleapis.com   cloudbuild.googleapis.com   iam.googleapis.com   iamcredentials.googleapis.com   sts.googleapis.com

gcloud artifacts repositories create "${REPOSITORY}"   --repository-format=docker   --location="${REGION}"   --description="Ziza frontend images" || true

gcloud iam service-accounts create "${SERVICE_ACCOUNT_NAME}"   --display-name="GitHub Cloud Run Deployer" || true

SA_EMAIL="${SERVICE_ACCOUNT_NAME}@${PROJECT_ID}.iam.gserviceaccount.com"

gcloud projects add-iam-policy-binding "${PROJECT_ID}"   --member="serviceAccount:${SA_EMAIL}"   --role="roles/run.admin"

gcloud projects add-iam-policy-binding "${PROJECT_ID}"   --member="serviceAccount:${SA_EMAIL}"   --role="roles/artifactregistry.writer"

gcloud projects add-iam-policy-binding "${PROJECT_ID}"   --member="serviceAccount:${SA_EMAIL}"   --role="roles/iam.serviceAccountUser"

echo "Artifact Registry: ${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPOSITORY}"
echo "Service Account: ${SA_EMAIL}"
