# syntax=docker/dockerfile:1.5
FROM node:20-alpine
WORKDIR /repo

ENV NODE_ENV=development
ENV npm_config_registry=https://registry.npmjs.org/
ENV NPM_CONFIG_REGISTRY=https://registry.npmjs.org/
ENV npm_config_audit=false
ENV npm_config_fund=false
ENV npm_config_progress=false
ENV npm_config_loglevel=warn

# Copy only install-time metadata first, so dependency installation is isolated
# from the rest of the application source and validated in the same layer.
COPY apps/web-driver/package.json ./apps/web-driver/package.json
COPY apps/web-driver/tsconfig.json ./apps/web-driver/tsconfig.json
COPY apps/web-driver/vite.config.ts ./apps/web-driver/vite.config.ts
COPY apps/web-driver/index.html ./apps/web-driver/index.html
COPY apps/web-driver/.npmrc ./apps/web-driver/.npmrc

WORKDIR /repo/apps/web-driver

RUN rm -rf node_modules /root/.npm /tmp/npm-cache \
 && npm cache clean --force || true \
 && npm install --no-audit --no-fund --cache=/tmp/npm-cache --registry=https://registry.npmjs.org/ \
 && npm install --no-audit --no-fund --cache=/tmp/npm-cache --registry=https://registry.npmjs.org/ typescript vite @vitejs/plugin-react @types/react @types/react-dom \
 && test -x node_modules/.bin/tsc \
 && test -x node_modules/.bin/vite

# Copy source only after dependency validation
COPY apps/web-driver/src ./src

RUN npm run build

EXPOSE 3001
CMD ["npm","run","dev","--","--host","0.0.0.0","--port","3001"]
