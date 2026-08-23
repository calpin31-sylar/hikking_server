# Hiking Server — Serveur de gestion de randonnées

Un site web pour organiser des randonnées : les membres consultent les sorties publiées et s'y inscrivent. Les administrateurs créent les randonnées, les séjours et gèrent les utilisateurs.

---

## 1. C'est quoi, concrètement ?

- Un **serveur Node.js** (Express) qui fournit une API et sert les pages web.
- Une **base de données SQLite** : un simple fichier (`data/hiking.db`), pas de serveur de base de données à installer.
- Deux interfaces web :
  - **Site membre** : `http://localhost:18000` (liste des randos et séjours publiés, inscription…)
  - **Administration** : `http://localhost:18000/admin` (créer des randos / séjours, gérer les utilisateurs, la base…)

L'accueil membre lit **directement** les tables `events` et `sejour`. Une sortie n'apparaît que si elle est **active** et que sa **date d'activation** est vide ou déjà passée.

---

## 2. Démarrage rapide (sur ce PC)

> Prérequis : Node.js v14 ou plus récent ([nodejs.org](https://nodejs.org)).

```bash
# 1. Récupérer le projet
git clone https://github.com/calpin31-sylar/hikking_server.git
cd hikking_server

# 2. Installer les dépendances
npm install

# 3. Créer le fichier .env (voir section 4)

# 4. Lancer le serveur
npm run dev
```

Puis ouvrir `http://localhost:18000` dans le navigateur. C'est tout.

---

## 3. Les commandes utiles

| Commande | À quoi ça sert |
|----------|----------------|
| `npm run dev` | Lance le serveur en mode développement (redémarre tout seul quand on modifie un fichier) |
| `npm start` | Lance le serveur en mode production |
| `npm run migrate` | Met à jour la structure de la base de données (ajoute les colonnes/tables manquantes, sans effacer les données) |
| `npm run backup` | Crée une sauvegarde de la base de données |

> `npm run migrate` peut échouer sur une base déjà à jour (colonne en double sur une ancienne migration). Dans ce cas, lancer uniquement la migration manquante, par exemple : `node -e "require('./src/migrations/drop_activite').migrate()"` .

---

## 4. Le fichier `.env` (configuration)

Fichier à créer à la racine du projet. **Important sous Windows : l'enregistrer en UTF-8.**

```env
PORT=18000
JWT_SECRET=une_longue_phrase_secrete_au_hasard

# Pour l'envoi d'emails (vérification de compte, notifications) :
EMAIL_USER=votre_email@gmail.com
EMAIL_PASS=votre_mot_de_passe_application_google
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
```

| Variable | Rôle |
|----------|------|
| `PORT` | Port du serveur web (18000 chez nous) |
| `JWT_SECRET` | Clé secrète pour signer les jetons de connexion. Ne jamais la partager |
| `EMAIL_*` | Identifiants pour envoyer des emails. **Si absents, le site fonctionne mais aucun email ne part** (et une erreur SMTP s'affiche au démarrage — c'est normal) |

---

## 5. Où sont les fichiers ?

```
hikking_server/
├── src/                  ← Le code du serveur (backend)
│   ├── server.js         ← Point d'entrée : démarre le serveur
│   ├── db.js             ← Connexion à la base SQLite
│   ├── routes/           ← Les routes de l'API (voir section 7)
│   ├── services/         ← Logique métier (emails, événements, utilisateurs)
│   ├── middleware/       ← Contrôles d'accès (connexion, droits admin)
│   ├── migrations/       ← Mises à jour de la structure de la base
│   └── scripts/          ← Outils (sauvegarde…)
├── public/               ← Les pages web (frontend)
│   ├── index.html        ← Page d'accueil / connexion
│   ├── users.html        ← Site membre (liste + inscriptions)
│   ├── admin-db.html     ← Interface d'administration
│   ├── css/admin.css     ← Style de l'admin
│   └── js/admin/         ← Code JavaScript de l'admin (modèle / vue / contrôleur)
│       └── materialDateTimePicker.js  ← Calendrier / horloge Material
├── data/
│   └── hiking.db         ← LA BASE DE DONNÉES (à ne jamais supprimer !)
├── uploads/              ← Photos de profil et documents envoyés
└── .env                  ← Configuration (à créer, jamais dans git)
```

---

## 6. La base de données

### Qui apparaît sur l'accueil ?

Une **randonnée** (`events`) ou un **séjour** (`sejour`) est visible si :

1. `actif = 1` (interrupteur « Actif » dans l'admin)
2. **et** `dateActivation` est vide **ou** déjà passée (comparée à la date du jour)

Sinon la sortie existe en base (on peut la préparer à l'avance) mais n'est pas listée. Couper l'interrupteur = la retirer / l'annuler.

L'ancienne table `activite` (couche de publication) a été **supprimée**. Plus d'onglet Activités dans l'admin.

### Schéma (qui est relié à quoi)

```mermaid
erDiagram
    users ||--o{ events : "crée / anime"
    users ||--o{ participants : "s'inscrit"
    events ||--o{ participants : "inscrits rando"
    sejour ||--o{ participants : "inscrits séjour"
    users ||--o{ sejour : "crée"

    users {
        int id PK
        text email UK
        text password "hashé"
        text firstName
        text lastName
        bool admin
        bool superAdmin
        bool organizer
    }
    events {
        int id PK
        text name
        text location
        datetime date
        int animateur FK
        int actif
        date dateActivation
        int createdBy FK
    }
    sejour {
        int id PK
        text titre
        date dateDebut
        date dateFin
        int actif
        date dateActivation
        int createdBy FK
    }
    participants {
        int id PK
        int userId FK
        int eventId "id rando ou séjour"
        text itemType "event ou sejour"
        text status
    }
```

### Détail des tables

**`users` — les comptes**

| Colonne | Type | Explication |
|---------|------|-------------|
| id | INTEGER | Numéro unique du compte |
| email | TEXT | Email (unique, sert d'identifiant) |
| password | TEXT | Mot de passe chiffré (jamais en clair) |
| firstName / lastName | TEXT | Prénom / Nom |
| profilePicture | TEXT | Chemin de la photo de profil |
| verificationCode | TEXT | Code envoyé par email à l'inscription |
| isVerified | BOOLEAN | 1 = email vérifié |
| admin | BOOLEAN | 1 = administrateur |
| superAdmin | BOOLEAN | 1 = super administrateur |
| organizer | BOOLEAN | 1 = peut créer des randonnées, peut être choisi comme animateur |
| createdAt | DATETIME | Date de création du compte |

**`events` — les randonnées**

| Colonne | Type | Explication |
|---------|------|-------------|
| id | INTEGER | Numéro unique de la rando |
| name | TEXT | Titre de la randonnée |
| description | TEXT | Description libre |
| location | TEXT | Lieu |
| startPoint | TEXT | Point de rendez-vous |
| date | DATETIME | Date et heure de départ |
| duration | INTEGER | Durée en heures |
| difficulty | TEXT | `facile`, `moyenne` ou `difficile` (formulaire de modification) |
| effortIPB | INTEGER | Cotation effort / IBP (1 à 200) |
| technicite | INTEGER | Technicité (1 à 5) |
| risques | INTEGER | Risques (1 à 5) |
| altitudeMin / altitudeMax | INTEGER | Altitudes en mètres |
| denivele | INTEGER | Dénivelé en mètres |
| distance | REAL | Distance en km |
| visiorando | INTEGER | Référence Visiorando |
| animateur | INTEGER | id de l'utilisateur organisateur qui anime la sortie |
| actif | INTEGER | 1 = pourra apparaître sur l'accueil (selon la date d'activation) |
| dateActivation | DATE | Date de mise en ligne (vide = dès que actif) |
| createdBy | INTEGER | id de l'utilisateur créateur |
| createdAt | DATETIME | Date de création de la fiche |

**`sejour` — les séjours de plusieurs jours**

| Colonne | Type | Explication |
|---------|------|-------------|
| id | INTEGER | Numéro unique |
| titre | TEXT | Nom du séjour |
| lieu | TEXT | Lieu |
| nbjour | REAL | Nombre de jours |
| dateDebut / dateFin | DATE | Dates du séjour |
| commentaire | TEXT | Notes libres |
| document | BLOB | Document joint (PDF…) |
| actif | INTEGER | Même règle de publication que les randonnées |
| dateActivation | DATE | Date de mise en ligne |
| createdBy | INTEGER | id du créateur |
| createdAt / updatedAt | DATETIME | Dates de création / modification |

**`participants` — qui est inscrit à quoi**

| Colonne | Type | Explication |
|---------|------|-------------|
| id | INTEGER | Numéro unique |
| userId | INTEGER | id de l'utilisateur |
| eventId | INTEGER | id de la randonnée **ou** du séjour |
| itemType | TEXT | `event` = randonnée, `sejour` = séjour (évite de mélanger deux ids identiques) |
| status | TEXT | `registered` (inscrit), `attended` (a participé), `canceled` (annulé) |
| registeredAt | DATETIME | Date d'inscription |

Contrainte d'unicité : un même utilisateur ne peut s'inscrire qu'une fois à la même sortie (`userId` + `eventId` + `itemType`).

---

## 7. Les routes de l'API

> **Comment lire :** `GET` = lire des données, `POST` = créer, `PUT` = modifier, `DELETE` = supprimer.
> 🔑 = il faut être connecté (jeton JWT dans l'en-tête `x-auth-token`). 👮 = il faut être admin.

Les inscriptions famille passent le `userId` dans le corps (register / unregister) ou en query (`?userId=` pour vérifier le statut).

### Authentification — `/api/auth`

| Méthode | Route | Ce que ça fait |
|---------|-------|----------------|
| POST | `/api/auth/register` | Créer un compte (email, mot de passe, prénom, nom) |
| POST | `/api/auth/verify` | Valider son email avec le code reçu |
| POST | `/api/auth/login` | Se connecter → renvoie le jeton JWT |
| POST | `/api/auth/change-password` | Changer son mot de passe |
| POST | `/api/auth/test-email` | Envoyer un email de test (débogage) |

Exemple de connexion :

```json
POST /api/auth/login
{ "email": "moi@exemple.com", "password": "mon_mot_de_passe" }
```

### Utilisateurs — `/api/users`

| Méthode | Route | Ce que ça fait |
|---------|-------|----------------|
| GET | `/api/users/me` 🔑 | Mon profil |
| POST | `/api/users/profile-picture` 🔑 | Envoyer ma photo de profil |
| GET | `/api/users/activities` 🔑 | Mes inscriptions (randonnées et séjours) |

### Randonnées — `/api/events`

| Méthode | Route | Ce que ça fait |
|---------|-------|----------------|
| GET | `/api/events` | Liste des randonnées (filtres : `dateFrom`, `dateTo`, `difficulty`, `published=true`) |
| GET | `/api/events/:id` | Détail d'une randonnée |
| POST | `/api/events` 🔑 | Créer une randonnée (organisateur ou admin) |
| PUT | `/api/events/:id` 🔑 | Modifier une randonnée |
| POST | `/api/events/:id/register` 🔑 | Inscrire un membre (`userId` optionnel pour la famille) |
| POST | `/api/events/:id/cancel` 🔑 | Annuler une inscription |
| POST | `/api/events/:id/unregister` 🔑 | Alias de cancel (désinscription famille) |
| GET | `/api/events/:id/registration` 🔑 | Suis-je inscrit ? |
| GET | `/api/events/:id/inscrits` 🔑 | Nombre d'inscrits |
| GET | `/api/events/:id/organisateurs` 🔑 | Nombre d'inscrits organisateurs (GOBB) |
| GET | `/api/events/:id/participants` | Liste des inscrits |
| POST | `/api/events/:id/notify` 🔑 | Envoyer un email aux inscrits |

`GET /api/events?published=true` : uniquement les randonnées actives dont la date d'activation est due. C'est ce que lit l'accueil.

### Séjours — `/api/sejours`

| Méthode | Route | Ce que ça fait |
|---------|-------|----------------|
| GET | `/api/sejours` | Liste des séjours (filtres : `dateDebut`, `dateFin`, `lieu`, `published=true`) |
| GET | `/api/sejours/:id` | Détail d'un séjour |
| GET | `/api/sejours/document/:id` | Télécharger le document joint |
| POST | `/api/sejours` 🔑👮 | Créer un séjour (avec document) |
| PUT | `/api/sejours/:id` 🔑👮 | Modifier un séjour |
| DELETE | `/api/sejours/:id` 🔑👮 | Supprimer un séjour |
| POST | `/api/sejours/:id/register` 🔑 | Inscrire un membre |
| POST | `/api/sejours/:id/unregister` 🔑 | Désinscrire un membre |
| GET | `/api/sejours/:id/registration` 🔑 | Suis-je inscrit ? |
| GET | `/api/sejours/:id/inscrits` 🔑 | Nombre d'inscrits |
| GET | `/api/sejours/:id/organisateurs` 🔑 | Nombre d'inscrits organisateurs |
| GET | `/api/sejours/:id/participants` 🔑 | Liste des inscrits |

`GET /api/sejours?published=true` : même règle de publication que les randonnées.

### Administration — `/api/admin` (réservé aux admins)

| Méthode | Route | Ce que ça fait |
|---------|-------|----------------|
| GET | `/api/admin/db/users` | Tous les utilisateurs |
| GET | `/api/admin/db/events` | Toutes les randonnées |
| GET | `/api/admin/db/participants` | Toutes les inscriptions |
| POST | `/api/admin/db/query` | Exécuter une requête SQL libre (prudence !) |
| GET | `/api/admin/db/test-connection` | Tester la connexion à la base |
| GET | `/api/admin/db/integrity` | Vérifier l'intégrité de la base |
| GET | `/api/admin/db/errors` | Erreurs récentes de la base |
| GET | `/api/admin/db/backup` | Créer une sauvegarde |
| GET | `/api/admin/db/backups` | Liste des sauvegardes |
| GET | `/api/admin/db/restore/:filename` | Restaurer une sauvegarde |
| POST | `/api/admin/user/privileges` | Modifier les droits admin d'un utilisateur |
| POST | `/api/admin/user/organizer` | Donner / retirer le statut Organisateur |

Onglets admin : Utilisateurs, Randonnées, Participants, Séjours, Créer une randonnée, Gestion des utilisateurs, Débogage, Sauvegarde. Plus d'onglet Activités.

> ⚠️ Bug connu : le bouton « Envoyer notification » de la page admin ne fait rien
> (aucun code JavaScript branché dessus, et la route backend `notify-event` a un
> chemin doublé). Utiliser `POST /api/events/:id/notify` à la place.

---

## 8. Le serveur de production (Raspberry Pi)

Le site public tourne sur un **Raspberry Pi** du réseau local :

| Quoi | Où |
|------|-----|
| Site public | http://sylar31.freeboxos.fr:18000 |
| Admin publique | http://sylar31.freeboxos.fr:18000/admin |
| Machine | Raspberry Pi — `pi@192.168.1.3` (connexion SSH par clé, sans mot de passe) |
| Projet sur le Pi | `/home/pi/hikking_server` (branche `v3.1`) |
| Gestionnaire | `pm2` (processus `hikking-server`, relance automatique au démarrage du Pi) |

### Déployer une nouvelle version

Ne déployer **que sur demande explicite**. Tester d'abord en local (`http://localhost:18000`).

```powershell
# 1. Depuis le PC : pousser le code sur GitHub
git push origin v3.1

# 2. Mettre à jour le Pi et redémarrer le serveur
ssh pi@192.168.1.3 "cd ~/hikking_server && git pull origin v3.1 && npm install --no-audit && pm2 restart hikking-server"
```

Le `package.json` du Pi a un ajout local (`jspdf`) : le préserver en cas de conflit au pull (stash / pop).

### Consulter les logs du Pi

```powershell
ssh pi@192.168.1.3 "pm2 logs hikking-server --lines 50 --nostream"
```

> ⚠️ La base `data/hiking.db` du Pi contient les **vraies données** : ne jamais la remplacer par celle du PC.
> Au premier déploiement de cette version, la migration `drop_activite` recopie les inscriptions encore liées aux anciens ids d'activité vers les randonnées / séjours.

---

## 9. Historique des versions

### Version 1.4.0 (23/08/2026)
- **Publication** : champs `actif` et `dateActivation` sur les randonnées et les séjours. L'accueil lit `events` et `sejour` (`?published=true`), plus la table `activite`.
- **Suppression** de l'onglet / l'API / la table `activite`.
- **Inscriptions** stockées avec `itemType` (`event` ou `sejour`) pour ne pas mélanger les ids.
- **Animateur** sur chaque randonnée (utilisateur `organizer`). Colonne IBP dans la liste admin.
- **Sélecteur Material** (calendrier français, horloge 24 h) sur les dates admin. Flatpickr retiré.
- Inscription / désinscription sur la fiche membre via les boutons **+** / **−** (famille).

### Version 1.3.0 (23/08/2026)
- **Sélecteur de date/heure** (calendrier français, format jj/mm/aaaa, 24 h) dans la création de randonnée et le filtre des activités.
- **Interface admin modernisée** : boutons colorés et cohérents, champs qui ne débordent plus, onglets en pastilles.
- **Renommage** : « Titre Randonnée » et « Point de Rendez-vous » dans le formulaire de création.
- **Déploiement sur Raspberry Pi** avec pm2 + accès public via la Freebox.
- **Migration GitHub** : dépôt hébergé sur `calpin31-sylar/hikking_server`.

### Version 1.2.0 (23/05/2024)
- Rôle **Organisateur** (champ booléen `organizer` sur les utilisateurs) avec toggle dans l'admin et badge dans l'interface.

### Version 1.1.0 (22/05/2024)
- Correction du formulaire de changement de mot de passe dans l'admin.
- Informations admin incluses dans le jeton JWT ; logs détaillés ; requêtes transformées en promesses.
