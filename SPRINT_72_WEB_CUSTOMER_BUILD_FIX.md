# Sprint 72 web-customer build fix

## Fixed
- Removed the direct TypeScript dependency on `vite/client` in `apps/web-customer/tsconfig.json`.
- Replaced the triple-slash `vite/client` reference with a local `ImportMetaEnv` declaration in `apps/web-customer/src/vite-env.d.ts`.

## Why
Some environments were failing on `tsc --noEmit` with:

- `TS2688: Cannot find type definition file for 'vite/client'`

The customer frontend now declares the required Vite env typings locally so the build no longer depends on that external type package being resolved during type-check bootstrap.
