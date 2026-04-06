# Sprint 73 — web-driver + web-admin standalone UI refresh

## Scope
- No backend changes.
- No frontend file sharing across apps.
- `web-driver` and `web-admin` each keep their own local theme tokens and local CSS.

## web-driver
- Added local theme file: `apps/web-driver/src/theme/tokens.css`
- Reworked `apps/web-driver/src/styles.css`
- Updated local UI primitives:
  - `apps/web-driver/src/shared/ui/Button.tsx`
  - `apps/web-driver/src/shared/ui/Badge.tsx`
  - `apps/web-driver/src/shared/ui/NavItem.tsx`

## web-admin
- Added local theme file: `apps/web-admin/src/theme/tokens.css`
- Reworked `apps/web-admin/src/styles.css`
- Updated local UI primitives:
  - `apps/web-admin/src/shared/ui/Button.tsx`
  - `apps/web-admin/src/shared/ui/Badge.tsx`
  - `apps/web-admin/src/shared/ui/NavItem.tsx`
- Generated local lockfile for deterministic install:
  - `apps/web-admin/package-lock.json`

## Validation
- `cd apps/web-driver && npm ci --no-audit --no-fund && npm run build` ✅
- `cd apps/web-admin && npm install --no-audit --no-fund && npm run build` ✅
