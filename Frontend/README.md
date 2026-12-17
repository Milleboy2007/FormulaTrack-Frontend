# FormulaTrack — Frontend

Ce dossier contient uniquement le frontend. Il fonctionne avec le backend du repo FormulaTrack (NestJS).

## Lancement

1. Garde le dossier backend du repo et son fichier .env actuel.
2. Remplace seulement le dossier Frontend par celui-ci.
3. Depuis Frontend, dans PowerShell :

```powershell
npm ci
npm run dev
```

Ouvre http://localhost:5173. Le backend doit être lancé séparément.

## Configuration

Si le backend utilise le port 3001, aucun fichier .env frontend n'est nécessaire. Le proxy Vite envoie automatiquement les requêtes /api vers http://127.0.0.1:3001.

Si le backend démarre sur un autre port, crée Frontend/.env avec (par exemple pour 3000) :

```env
FT_BACKEND_URL=http://127.0.0.1:3000
```

Redémarre Vite après la modification. Ne place pas l'adresse MongoDB ni JWT_SECRET dans le frontend. Retire une ancienne variable VITE_API_URL si elle pointe vers un mauvais serveur.

## Données

Les comptes, favoris, pilotes, circuits, courses, chronos et analyses proviennent de l'API. Les fiches pilotes affichent les saisons et les écuries présentes dans la base, et les résultats manquants restent indisponibles. Aucun mode démo dans l'application. Les jeux de données synthétiques dans tests/ servent uniquement aux tests automatisés.

## Comparer mes chronos

Dans Mes chronos, choisis un circuit, entre ton temps au tour en secondes (par exemple 90.500) et enregistre-le. Choisis ensuite un pilote et une saison pour comparer ton meilleur temps avec le meilleur temps de référence fourni par le backend. Un écart positif signifie que ton tour est plus lent. Tu peux également ouvrir une fiche pilote et cliquer sur Me comparer à ce pilote.

## Administration

Sélectionne Administration sur l'écran de connexion et utilise un compte existant dont le rôle est `admin` dans le backend. Le frontend ne crée ni ne modifie les rôles. Le menu admin donne accès au statut des ingestions OpenF1, au lancement manuel, à l'historique disponible et à la liste des comptes (lecture seule). Les graphiques MongoDB Charts nécessitent toujours leur configuration existante.

## Vérifications

```powershell
npm test
npm run build
```

La compilation et les tests automatisés ont réussi. Les interactions principales ont aussi été vérifiées avec une API simulée, sans base réelle. Il reste à vérifier la connexion avec le backend du repo et la base MongoDB.
