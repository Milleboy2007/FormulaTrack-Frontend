# FormulaTrack • Interface de course

Frontend React (Vite) de FormulaTrack. Il consomme l’API NestJS du dépôt `Milleboy2007/FormulaTrack` (branche `develop`), sous le préfixe `/api/v1`. L’API et le code Python d’ingestion restent dans ce dépôt d’origine.

## Démarrage local

Prérequis : Node.js 20.19 ou plus récent (22 recommandé) et une API NestJS qui tourne (port 3001 par défaut).

```powershell
cd Frontend
npm ci
copy .env.example .env   # facultatif : FT_BACKEND_URL si l’API n’est pas sur 127.0.0.1:3001
npm run dev
```

Ouvrir http://127.0.0.1:5173. En développement, le proxy Vite relaie `/api` vers `FT_BACKEND_URL` : aucune configuration CORS n’est nécessaire.

`npm run dev:stack` lance en plus le backend, s’il se trouve dans un dossier `backend` voisin (`../backend` avec son `.env`). Le lanceur compile l’API sans modifier ses sources.

| Commande | Rôle |
| --- | --- |
| `npm run dev` | Serveur de développement avec proxy `/api` |
| `npm test` | Tests unitaires (`node --test`) |
| `npm run lint` | ESLint (règles React et hooks) |
| `npm run build` | Build de production dans `dist/` |
| `npm run check` | Lint, tests et build en une fois |

## Déploiement sur Render

Le fichier `render.yaml` à la racine du dépôt décrit un site statique.

1. Dans Render, choisir **New > Blueprint** et sélectionner ce dépôt. On peut aussi créer un *Static Site* à la main avec : Root Directory `Frontend`, Build Command `npm ci --include=dev && npm run build`, Publish Directory `dist`, et la règle de réécriture `/*` → `/index.html`.
2. Définir **`VITE_API_URL`** avec l’URL publique de l’API, sans `/api` final (par exemple `https://formulatrack-api.onrender.com`). Cette variable est lue **au build** : il faut redéployer après chaque modification.
3. Côté backend (service Render de l’API), ajouter l’URL du site dans **`CORS_ORIGIN`**, par exemple `https://formulatrack-frontend.onrender.com`. Plusieurs origines se séparent par des virgules. Sans cette étape, le navigateur bloque toutes les requêtes.

Si l’API dort (offre gratuite de Render), la première requête peut prendre près d’une minute. Le client attend jusqu’à 90 s avant d’afficher une erreur.

## Organisation du code

```
src/
  main.jsx, App.jsx        point d’entrée, garde d’authentification
  config.js                variables d’environnement (URL de l’API, Atlas)
  api/                     tout ce qui parle au backend
    client.js              fetch, jeton, délai, erreurs problem+json, pagination
    endpoints.js           chemins des contrôleurs NestJS
    index.js               services : authApi, raceApi, adminApi
    session.js             stockage du JWT et notification des 401
  auth/                    contexte d’authentification et page de connexion
  hooks/                   useResource (chargement annulable), useRaceCatalog
  components/              UI partagée : ui/, charts/, layout/, Portrait, Board
  features/                une page par onglet : overview, results, analytics, pace, atlas, admin, race
  lib/                     fonctions pures testées (analyses, courses, pilotes, filtre Atlas)
  styles/                  feuilles CSS (l’ordre d’import compte)
tests/                     tests unitaires node:test
```

Règles suivies :

- Les composants n’appellent jamais `fetch` directement. Ils passent par les services de `api/`.
- Toute requête est annulée quand la course ou l’onglet change (`AbortController`).
- Les calculs sont des fonctions pures dans `lib/` ou `features/*/*.js`, et ils sont testés.

## Utilisation

Créer un compte ou se connecter. Le jeton est conservé dans l’onglet (`sessionStorage`) : une actualisation garde la session, et la fermeture de l’onglet la termine. Toute réponse 401 de l’API ramène à l’écran de connexion. Le choix Administration exige un compte avec le rôle admin, confirmé par `GET /api/v1/auth/whoami`.

Choisir une saison et une course. Classement affiche les résultats et les positions en fin de tour. Analyses Gold utilise `/api/v1/sessions/{sessionKey}/gold`. Comparaison récupère toutes les pages de tours (100 par page) et mesure la régularité de deux pilotes. Atlas applique le filtre `sessionKey` si le champ est autorisé dans Charts.

## Administration et collecte

Seuls les comptes qui ont déjà le rôle admin dans le backend voient l’onglet Admin. Le bouton de lancement demande une confirmation, puis appelle `POST /api/v1/data-update/start`. Cette opération peut écrire dans MongoDB. `GET /api/v1/data-update/status` est interrogé toutes les 12 s. Les graphiques locaux gardent jusqu’à 50 exécutions observées pendant la visite. L’historique complet se trouve dans le tableau Admin d’Atlas.

Pour la collecte, installer requests, pandas, numpy, pymongo et python-dotenv dans le Python du backend (voir `PYTHON_BIN`). Un code de sortie 0 ne garantit pas que chaque session a réussi : vérifier `failedSessions` et `updatedAt`.

## Photos des pilotes

Les portraits de `public/pilotes` sont associés aux pilotes par `driverKey`. Les sources sont listées dans `public/pilotes/sources.json`. Sans portrait local, le frontend utilise `pictureUrl` de `/api/v1/pilotes`, puis les initiales.
