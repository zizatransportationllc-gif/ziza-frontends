# Frontend Standalone Mode

Each frontend is now standalone:
- `web-customer`
- `web-driver`
- `web-admin`

## What changed
- a local copy of `packages/shared/src` is embedded into each app under `src/shared`
- Vite alias `@shared` now points to the app-local `src/shared`
- each frontend Dockerfile copies only its own app directory
- no frontend Docker build depends on `packages/shared`

## Goal
Prevent cross-app coupling and make each frontend build independently.
