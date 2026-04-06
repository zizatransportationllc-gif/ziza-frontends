# Frontend cache analysis v4

Observed symptom: only `web-customer` could still fail on `test -x node_modules/.bin/tsc`
while the other frontends succeeded.

Most likely explanation:
- a previous `npm install` layer for `web-customer` was cached as successful
- but the resulting `node_modules` was incomplete
- because install and verification were not tightly isolated from the rest of the app source,
  Docker could keep reusing that stale layer

Fix applied:
- Dockerfiles now copy only install-time metadata first
- install and binary verification happen in the same layer
- application source is copied only after the dependency layer is validated

Goal:
- prevent a stale partially-successful dependency layer from being reused
- make customer/driver/admin Docker builds behave consistently
