# syntax=docker/dockerfile:1.7
FROM node:20-bookworm-slim
WORKDIR /repo

ENV NODE_ENV=development \
    npm_config_registry=https://registry.npmjs.org/ \
    NPM_CONFIG_REGISTRY=https://registry.npmjs.org/ \
    npm_config_audit=false \
    npm_config_fund=false \
    npm_config_progress=false \
    npm_config_loglevel=warn \
    npm_config_update_notifier=false \
    npm_config_prefer_online=true \
    npm_config_cache=/tmp/npm-cache

# Upgrade npm away from the buggy 10.8.2 release bundled in some Node 20 images.
RUN npm install -g npm@10.9.2 --no-audit --no-fund \
 && npm --version

# Copy only web-customer metadata first so installation stays isolated from the other frontends.
COPY apps/web-customer/package.json ./apps/web-customer/package.json
COPY apps/web-customer/tsconfig.json ./apps/web-customer/tsconfig.json
COPY apps/web-customer/vite.config.ts ./apps/web-customer/vite.config.ts
COPY apps/web-customer/index.html ./apps/web-customer/index.html
COPY apps/web-customer/.npmrc ./apps/web-customer/.npmrc

WORKDIR /repo/apps/web-customer

RUN rm -rf node_modules package-lock.json /root/.npm /tmp/npm-cache \
 && npm cache clean --force || true

# Generate a fresh lockfile against the public npm registry inside the container,
# then install from that lockfile. This avoids stale package-lock URLs coming from
# another environment and keeps web-customer fully local/isolated.
RUN npm install --package-lock-only --registry=https://registry.npmjs.org/ --no-audit --no-fund \
 && npm ci --registry=https://registry.npmjs.org/ --no-audit --no-fund \
 && test -x node_modules/.bin/tsc \
 && test -x node_modules/.bin/vite

# Copy the local customer source only after dependency resolution succeeded.
COPY apps/web-customer/src ./src

RUN npm run build

EXPOSE 3000
CMD ["npm","run","dev","--","--host","0.0.0.0","--port","3000"]
