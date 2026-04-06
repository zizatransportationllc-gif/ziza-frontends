# Sprint 72 — customer web UI refresh

Base used: `ziza-local-sprint-70-clean.zip`

## Delivered
- production-style customer dashboard refresh
- morphing CSS trip stepper
- live route card with OpenStreetMap embed and animated overlay
- auto-refresh for dashboard and track page
- richer payment/tip panel
- no backend changes

## Files changed
- `apps/web-customer/src/styles.css`
- `apps/web-customer/src/ui/Layout.tsx`
- `apps/web-customer/src/ui/pages/Dashboard.tsx`
- `apps/web-customer/src/ui/pages/Track.tsx`
- `apps/web-customer/src/ui/components.tsx`

## Validation note
The local container did not have the frontend node modules installed, so `npm run build` could not be fully validated here.
The TypeScript/Vite build stopped before bundling with:
- `Cannot find type definition file for 'vite/client'`

This is an environment dependency issue rather than a code-runtime backend issue.
