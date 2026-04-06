# Deploy overlay

Ce dossier ajoute des scripts et des Dockerfiles de déploiement sans modifier le code applicatif du sprint 73.

## Objectifs
- garder le fonctionnement local existant via `docker-compose.yml`
- permettre un déploiement local des 3 frontends en mode production statique
- permettre un déploiement GCP Cloud Run indépendant pour `web-customer`, `web-driver`, `web-admin`

## Local
### Option 1 — stack locale d'origine
```bash
docker compose up --build
```

### Option 2 — frontends en mode production local
Démarrer d'abord le backend local d'origine :
```bash
docker compose up -d db keycloak api worker
```

Puis lancer les 3 frontends statiques :
```bash
bash deploy/local/run_local_frontends_prod.sh
```

URLs :
- http://localhost:3000
- http://localhost:3001
- http://localhost:3002

## GCP Cloud Run
1. Copier `deploy/gcp/env.example` vers un fichier `.env` ou exporter les variables.
2. Lancer :
```bash
bash deploy/gcp/deploy_frontends_cloudrun.sh
```

Le script build et déploie indépendamment les 3 frontends sur Cloud Run.
