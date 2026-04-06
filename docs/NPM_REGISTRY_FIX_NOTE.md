This build forces npm to use the public npm registry inside frontend Docker builds.
It intentionally ignores any inherited proxy or internal registry configuration by setting:
- NPM_CONFIG_REGISTRY / npm_config_registry
- NPM_CONFIG_USERCONFIG / NPM_CONFIG_GLOBALCONFIG
- empty proxy / https-proxy values
and by passing --userconfig=/tmp/npm-public-registry.rc and --registry=https://registry.npmjs.org/
