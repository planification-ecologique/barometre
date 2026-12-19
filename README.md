# Baromètre de la planification écologique

Application web de visualisation des indicateurs du [baromètre de la planification écologique](https://barometre.planification-ecologique.gouv.fr) — tableau de bord interactif basé sur le [Système de design de l'État (DSFR)](https://www.systeme-de-design.gouv.fr/).

## Stack

- **Vue 2** + Vue Router + Vuex
- **Chart.js** pour les graphiques
- **DSFR** (@gouvfr/dsfr)
- Données : exports CSV [Grist](https://www.getgrist.com/) + cache JSON des indicateurs régionaux [Écolab](https://api.indicateurs.ecologie.gouv.fr/) (IRPE)

## Prérequis

- Node.js 21+
- npm

## Installation locale

```bash
cd app
npm install
cp .env.example .env
# Éditer .env si besoin (token Écolab pour rafraîchir le cache régional)
npm run serve
```

L'application est disponible sur [http://localhost:8080](http://localhost:8080).

Les copies locales Grist (`app/public/grist-backups/`) et le cache IRPE (`app/public/irpe-backups/`) sont versionnées : le serveur de développement peut s'en servir si les sources distantes sont indisponibles.

### Variables d'environnement

| Variable | Description | Obligatoire |
|----------|-------------|-------------|
| `VUE_APP_ENV` | `dev`, `qualif` ou `prod`. Les routes `/staging` ne sont enregistrées que si la valeur n'est pas `prod`. | Oui pour les builds ; en local, absence = `dev` |
| `VUE_APP_PREFIX_PATH` | Préfixe URL (vide pour prod gov.fr ; `/pr/N/` pour previews PR) | Non (défaut : `/`) |
| `VUE_APP_TRACKING` | Domaine analytics Eulerian | Non |
| `VUE_APP_ECOLAB_API_TOKEN` | Token Bearer API Écolab (rafraîchir le cache IRPE ; repli API si un fichier cache manque) | Recommandé pour `download-irpe-cache` |

Voir `app/.env.example` pour le modèle complet. `app/.env.production` et `app/.env.qualif` sont utilisés par les builds correspondants.

> **Note :** le token Écolab est injecté au build et visible dans le bundle client. Utiliser un token à droits limités.

## Scripts npm

| Commande | Description |
|----------|-------------|
| `npm run serve` | Serveur de développement |
| `npm run build` | Build production |
| `npm run build_qualif` | Build environnement qualif (`--mode qualif`) |
| `npm run build:pages` | Build GitHub Pages (télécharge d'abord les backups Grist et le cache IRPE, puis copie `index.html` vers `404.html`) |
| `npm run download-grist-csvs` | Télécharge les CSV Grist indicateurs, leviers et documents vers `app/public/grist-backups/` |
| `npm run download-irpe-cache` | Met à jour le cache JSON IRPE dans `app/public/irpe-backups/` (token Écolab requis ; `--force` pour ignorer l'âge du cache) |
| `npm run lint` / `npm run lint:eslint` | ESLint |
| `npm run lint:format` | Contrôle Prettier |
| `npm run test:unit` | Tests unitaires Jest |

## Déploiement production (GitHub Pages)

**URL cible :** [https://barometre.planification-ecologique.gouv.fr/](https://barometre.planification-ecologique.gouv.fr/)

L'application est déployée via **GitHub Pages** avec un **domaine personnalisé** (racine du domaine, `VUE_APP_PREFIX_PATH` vide). Le fallback SPA est assuré par `404.html` (généré par `npm run build:pages`).

Si la variable Actions `PAGES_CUSTOM_DOMAIN` est vide, le workflow publie sans fichier `CNAME` et sert le site sous le préfixe `/barometre/` : [https://planification-ecologique.github.io/barometre/](https://planification-ecologique.github.io/barometre/).

### 1. Configurer GitHub

1. **Settings → Pages → Build and deployment** : source = **Deploy from a branch**, branche **`gh-pages`**, dossier **`/ (root)`**.
2. **Settings → Pages → Custom domain** : `barometre.planification-ecologique.gouv.fr` puis activer **Enforce HTTPS** (après propagation DNS).
3. **Settings → Secrets and variables → Actions** :
   - Secret `VUE_APP_ECOLAB_API_TOKEN` — token API Écolab pour le build CI et le cache IRPE.
   - Variable `VUE_APP_TRACKING` — le workflow de déploiement utilise `phdd.barometre.planification-ecologique.gouv.fr` si la variable est vide.
   - Variable `PAGES_CUSTOM_DOMAIN` — domaine custom ; vide = repli `github.io` (voir ci-dessus).

### 2. Configurer le DNS

Chez le gestionnaire DNS de `planification-ecologique.gouv.fr` :

| Type | Nom | Valeur |
|------|-----|--------|
| CNAME | `barometre` | `planification-ecologique.github.io` |

Le workflow publie un fichier `CNAME` sur la branche `gh-pages` lorsque `PAGES_CUSTOM_DOMAIN` est renseignée ; le record DNS ci-dessus pointe le sous-domaine vers GitHub Pages.

### 3. Workflows

| Workflow | Déclencheur | Rôle |
|----------|-------------|------|
| [`ci.yml`](.github/workflows/ci.yml) | push `main` / `master` / `qualif`, et pull requests | Lint ESLint, tests unitaires, build |
| [`deploy-github-pages.yml`](.github/workflows/deploy-github-pages.yml) | push `main` / `master`, ou lancement manuel | Production : `https://barometre.planification-ecologique.gouv.fr/` |
| [`preview-github-pages.yml`](.github/workflows/preview-github-pages.yml) | PR ouverte / mise à jour | Preview : `https://barometre.planification-ecologique.gouv.fr/pr/<numéro>/` (ou l'URL `github.io` équivalente) |
| [`cleanup-preview-github-pages.yml`](.github/workflows/cleanup-preview-github-pages.yml) | PR fermée | Supprime `pr/<numéro>/` |
| [`cache-irpe.yml`](.github/workflows/cache-irpe.yml) | tous les jours à 04:00 UTC, ou lancement manuel | Lance `download-grist-csvs` et `download-irpe-cache --force`, puis commit sur `main` si les fichiers ont changé |

Chaque PR reçoit un commentaire avec le lien de prévisualisation.

### Déploiement manuel

```bash
cd app
VUE_APP_PREFIX_PATH= VUE_APP_ENV=prod npm run build:pages
# Publier le contenu de app/dist sur gh-pages (racine)
# Inclure CNAME (barometre.planification-ecologique.gouv.fr) et .nojekyll
```

`npm run build:pages` exécute d'abord `download-grist-csvs` et `download-irpe-cache`.

## Sources de données

### Grist (CSV publics)

Les URLs sont centralisées dans `app/src/config/gristUrls.json`. Des copies de secours sont dans `app/public/grist-backups/` ; l'application s'en sert lorsque l'API Grist est indisponible.

`npm run download-grist-csvs` met à jour `grist-indicators.csv`, `grist-leviers.csv` et `grist-documents.csv`. Les fichiers `grist-taxonomie.csv`, `grist-chantiers.csv` et `grist-engagements.csv` sont aussi présents dans ce dossier ; ce script ne les télécharge pas.

### API Écolab (IRPE)

Indicateurs au niveau régional. À l'exécution, l'application lit d'abord `app/public/irpe-backups/` (`meta.json` et `indicators/<id>.json`). En cas d'absence d'un fichier, elle interroge l'API Écolab (`https://api.indicateurs.ecologie.gouv.fr/cubejs-api/v1`), ce qui nécessite `VUE_APP_ECOLAB_API_TOKEN`.

Le cache est rafraîchi par `npm run download-irpe-cache` et par le workflow [`cache-irpe.yml`](.github/workflows/cache-irpe.yml).

## Environnement de staging

Hors production (`VUE_APP_ENV` différent de `prod`), les routes suivantes chargent les données Grist de staging (`GRIST_URLS.staging` dans `gristUrls.json`) :

- `/staging` et `/staging/dashboard`
- `/staging/etat-environnement`
- `/staging/chantiers`
- `/staging/recherche`

Une bannière rouge signale le mode staging. En production, un chemin `/staging…` est redirigé vers l'équivalent hors staging.

## Structure du projet

```
barometre/
├── app/                      # Application Vue.js
│   ├── src/
│   │   ├── components/       # Composants UI et graphiques
│   │   ├── views/            # Pages
│   │   ├── services/         # Grist, Écolab, analytics, retours
│   │   └── config/           # URLs Grist, routes
│   ├── public/               # Assets statiques, backups Grist, cache IRPE
│   ├── scripts/              # download-grist-csvs, download-irpe-cache
│   ├── functions/            # Cloud Function Firebase de réception des retours
│   └── tests/                # Tests unitaires Jest
└── .github/workflows/        # CI, cache IRPE, déploiement GitHub Pages
```

Le formulaire de retour du site appelle la Cloud Function `submitFeedback` (projet Firebase `barometre-sgpe`). Les paramètres attendus sont dans `app/functions/.env.example`.

## Sécurité

- Ne jamais committer `.env`, certificats (`certs/`), clés privées.
- Utiliser `app/.env.example` comme référence.
- Le token Écolab est visible dans le bundle client : utiliser un token à droits limités.

## Licence

À définir avant publication (ex. [Licence Ouverte Etalab 2.0](https://github.com/etalab/licence-ouverte/blob/master/LO.md) pour une application de l'État).

## Contribuer

1. Fork → branche feature → PR.
2. Tester localement (`npm run serve`, `npm run lint`, `npm run test:unit`).
3. Vérifier qu'aucun secret n'est introduit (`git diff` + scan regex).
