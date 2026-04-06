# Frontend standalone v3

This update hardens frontend Docker builds by making the install layer self-verifying:
- first install app dependencies
- then explicitly install build tooling locally in the app
- immediately verify `node_modules/.bin/tsc` and `node_modules/.bin/vite`

Goal: avoid a cached or partially successful install layer that still lacks TypeScript binaries.
