# web-customer Docker npm fix

This patch fixes the recurring `npm ci` failure during `web-customer` Docker builds.

## Root cause

The previous `apps/web-customer/package-lock.json` contained many tarball URLs pointing to an internal registry host from another environment. Inside Docker, `npm ci` reused those stale URLs and could fail with authentication errors or npm internal crashes such as `Exit handler never called!`.

## Fix applied

- removed the stale `apps/web-customer/package-lock.json` from the delivered project
- `apps/web-customer/Dockerfile` now:
  - uses `node:20-bookworm-slim` instead of Alpine
  - upgrades npm to `10.9.2`
  - generates a fresh lockfile inside the container against `https://registry.npmjs.org/`
  - runs `npm ci` only after that fresh lockfile exists
- `apps/web-customer/.npmrc` now forces public-registry host replacement
- `scripts/rebuild_web_customer_local.sh` now rebuilds `web-customer` the same way locally

## Expected outcome

`web-customer` installs its dependencies locally and independently from the other frontends, without reusing stale lockfile registry URLs from prior sprints or other machines.
