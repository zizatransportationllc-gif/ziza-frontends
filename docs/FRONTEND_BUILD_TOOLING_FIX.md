# Frontend Build Tooling Fix

This update reduces repeated frontend Docker build failures by:
- moving build tools (`typescript`, `vite`, `@vitejs/plugin-react`, React types) from `devDependencies` to `dependencies`
- removing the unstable `npm ci || npm install` fallback
- adding explicit checks that `tsc` and `vite` exist before running the build

This does not claim Docker was executed in this environment; it makes the build more deterministic from the project side.
