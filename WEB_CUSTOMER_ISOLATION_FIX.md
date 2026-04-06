# Web Customer Isolation Fix

## Root cause addressed
The recurring build issue came from a non-deterministic install path for `web-customer`:
- package versions were declared with ranges
- the Dockerfile did not use `package-lock.json`
- the image installed extra packages after the main install
- the app could drift depending on cache or registry state

## Fix applied
- `apps/web-customer/package.json` now pins exact versions
- tooling moved into `devDependencies`
- `apps/web-customer/.npmrc` forces exact, nested, local install behavior
- `apps/web-customer/Dockerfile` now copies `package-lock.json` and uses `npm ci`
- added `scripts/rebuild_web_customer_local.sh` for a clean isolated reinstall

## Validation
Run from the repository root:

```bash
bash scripts/rebuild_web_customer_local.sh
```

Or directly:

```bash
cd apps/web-customer
npm ci --no-audit --no-fund
npm run build
```
