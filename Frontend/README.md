# FormulaTrack • Interface de course

Compatible avec Milleboy2007/FormulaTrack, branche develop, commit 9748c32b700f2c251625dc4da4d80db36b44cd85. Le projet contient uniquement le frontend et un lanceur local. L’API NestJS et son code Python restent dans le dépôt d’origine.

## Installation sous Windows

1. Extraire le dossier frontend à côté de backend dans FormulaTrack. Vérifier que le même dossier parent contient backend/src et frontend/src.
2. Utiliser Node.js 24 et npm. Conserver la configuration existante dans backend/.env. Il faut MONGO_URI avec /f1app avant le point d’interrogation et un JWT_SECRET privé. Le port de l’API est 3001 par défaut. Aucun secret ne va dans frontend.
3. Arrêter les autres serveurs FormulaTrack avant de démarrer les deux services. Dans PowerShell, depuis FormulaTrack, exécuter les commandes suivantes.

    cd frontend
    npm ci
    npm start

Ouvrir http://127.0.0.1:5173 une fois NestJS démarré. Fermer avec Ctrl+C. Le lanceur installe les dépendances Nest si nécessaire, compile l’API et crée un lien temporaire vers le dossier Python attendu par le service. Il ne change pas les sources de l’API. Pour utiliser un backend déjà démarré, lancer uniquement npm run dev. Le proxy utilise FT_BACKEND_URL dans frontend/.env si le serveur est ailleurs. Pour un déploiement, servir dist derrière un proxy /api vers NestJS.

## Utilisation

Créer un compte ou se connecter. Le jeton est conservé en mémoire. Actualiser la page demande une nouvelle connexion. Le bouton dans l’en-tête déconnecte le compte. Le choix Administration exige un compte avec le rôle admin. La connexion ouvre le tableau administrateur dès que le serveur confirme les droits. L’onglet Atlas reste un service externe indépendant.

Choisir une saison et une course. Classement affiche les résultats paginés et les positions en fin de tour. Analyses Gold utilise /api/v1/sessions/{sessionKey}/gold. Comparaison récupère toutes les pages de tours et mesure la régularité de deux pilotes. Atlas applique le filtre sessionKey si le champ est autorisé dans Charts.

## Administration et collecte

Seuls les comptes ayant déjà le rôle admin dans le backend voient Admin. Le bouton de lancement demande confirmation puis déclenche POST /api/v1/data-update/start. Cette opération peut écrire dans MongoDB. GET /api/v1/data-update/status retourne le processus courant et la dernière exécution. Les graphiques locaux gardent jusqu’à 50 exécutions observées pendant la visite. L’historique complet dépend du tableau Admin dans Atlas. L’intégration publique de ingestion_runs est bloquée selon les paramètres fournis. Utiliser le lien Atlas avec un compte autorisé. Un iframe public ne protège pas les données par le rôle NestJS.

Pour la collecte, installer requests, pandas, numpy, pymongo et python-dotenv dans le Python du backend. Indiquer au besoin le chemin absolu de python.exe dans PYTHON_BIN du backend. Le cron du dépôt est prévu le lundi à 8 h à Toronto si le serveur fonctionne. Éviter une deuxième tâche Windows. Le script du dépôt lance déjà Gold. Un code de sortie 0 ne garantit pas que chaque session a réussi. Vérifier failedSessions et updatedAt.

## Vérification

npm test exécute les tests unitaires. npm run build produit dist. Les essais navigateur ont utilisé NestJS develop et une base MongoDB locale avec des données synthétiques. La commande de collecte était simulée pour éviter une ingestion réelle. Les autorisations Atlas et la base distante restent à vérifier dans votre environnement.

## Photos des pilotes

Le frontend associe les photos aux pilotes par driverKey. Les portraits de public/pilotes viennent des médias de Formula 1 et des liens headshot_url fournis par OpenF1. Les adresses d’origine figurent dans public/pilotes/sources.json. Une même photo peut illustrer plusieurs saisons. La combinaison visible peut donc différer de l’écurie à la date de la course.

Si aucun portrait local ne correspond, le frontend utilise pictureUrl de la route /api/v1/pilotes, puis les initiales si la photo est absente ou inaccessible. La source des résultats et le backend restent inchangés.
