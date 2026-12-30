# قياس رضا المواطن(ة) — Mesure de la satisfaction des citoyen(ne)s

Application web bilingue (arabe / français) : **Spring Boot 3 (Java 17)** + **React 18 (Vite)**.

## Fonctionnalités

- **Questionnaire** sur 6 axes, chaque élément noté sur 3 degrés : راضٍ (satisfait), غير راضٍ (non satisfait), راضٍ نسبيا (moyennement satisfait).
  1. الولوج إلى الخدمات الجماعية : accès aux services communaux
  2. البنيات التحتية : routes, rues, espaces verts, éclairage public
  3. البنيات الثقافية : infrastructures culturelles
  4. البنيات الاقتصادية : infrastructures économiques
  5. البنيات الاجتماعية : infrastructures sociales
  6. البنيات الرياضية : infrastructures sportives
- **Questionnaire sans compte** : n'importe quel citoyen ouvre l'application, note les éléments et clique sur « Envoyer ». La réponse est anonyme. **Un seul envoi par navigateur** : un identifiant aléatoire est gardé dans le navigateur (localStorage) et le serveur refuse un 2e envoi avec le même identifiant (colonne `browser_id` unique).
- **Compte citoyen (facultatif)** : pour ceux qui le souhaitent. La réponse est liée au compte et peut être modifiée plus tard (une réponse par compte).
- **Administrateur** (authentification JWT) : seul à voir les **statistiques** (taux global, réponses avec ou sans compte, graphiques par axe et par élément), la liste des réponses et l'**export CSV**. Le serveur protège ces données avec `/api/admin/**`, réservé au rôle ADMIN.
- Interface **arabe (RTL) / français (LTR)** avec bouton de changement de langue.

## Démarrage

### 1. Backend (port 8090)

```bash
cd backend
mvnw.cmd spring-boot:run        # Windows
./mvnw spring-boot:run          # Linux / macOS
```
Maven n'a pas besoin d'être installé : le wrapper le télécharge.

**Base de données : MySQL (XAMPP), pilote `mysql-connector-j`.** Démarrez MySQL dans le panneau XAMPP avant le backend.
La base `satisfaction_citoyen` et ses tables sont créées automatiquement (utf8mb4, pour l'arabe).
Les réglages sont dans `backend/src/main/resources/application.properties` :
port **4306** (celui de XAMPP sur ce poste ; souvent 3306 ailleurs), utilisateur `root`, mot de passe vide.

Comptes créés au premier démarrage :

| Rôle | Identifiant | Mot de passe |
|---|---|---|
| Administrateur | `admin@commune.ma` | `admin123` |
| Citoyens de test | `citoyen1@test.ma` … `citoyen5@test.ma` | `test1234` |

**Données de test** : quand la base ne contient encore aucune réponse, l'application crée les 5 comptes de test (chacun avec sa réponse) et 60 réponses anonymes, réparties sur les 30 derniers jours.
En production, mettez `app.demo-data=false` dans `application.properties`.

### 2. Frontend (port 5173)

```bash
cd frontend
npm install
npm run dev
```
Ouvrir http://localhost:5173 : le questionnaire s'affiche directement, sans connexion. Les appels `/api` sont redirigés vers le backend par Vite (autre adresse : `API_URL=http://localhost:8081 npm run dev`).

## API

| Méthode | URL | Accès |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login` | public |
| GET | `/api/public/categories` | public |
| POST | `/api/public/survey` (réponse anonyme, en-tête `X-Browser-Id`) | public |
| GET | `/api/public/survey/status` (ce navigateur a-t-il répondu ?) | public |
| GET / POST | `/api/survey/me`, `/api/survey` (réponse liée au compte) | USER |
| GET | `/api/admin/statistics` | ADMIN |
| GET | `/api/admin/responses?page=0&size=20` | ADMIN |
| GET | `/api/admin/statistics/export` (CSV) | ADMIN |

Les axes et leurs éléments sont créés dans `backend/src/main/java/ma/commune/satisfaction/config/DataInitializer.java`. Ils ne sont créés que si la table `categories` est vide : pour les changer, modifiez ce fichier, puis videz les tables `answers`, `survey_responses`, `items` et `categories` (ou supprimez la base dans phpMyAdmin).

## Mise en ligne

Vercel n'héberge que le **frontend** (React). Le **backend** (Spring Boot) et la base **MySQL** doivent être hébergés ailleurs, puis le frontend doit connaître l'adresse du backend.

### 1. Base MySQL en ligne (ex. Aiven, gratuit)
Créez un service MySQL et notez l'hôte, le port, l'utilisateur et le mot de passe.

### 2. Backend (ex. Render, gratuit, avec le `backend/Dockerfile`)
New → Web Service → ce dépôt GitHub → Root Directory `backend`, Runtime **Docker**. Variables d'environnement :

| Variable | Exemple |
|---|---|
| `DB_URL` | `jdbc:mysql://HOTE:PORT/defaultdb?sslMode=REQUIRED` |
| `DB_USERNAME` / `DB_PASSWORD` | fournis par l'hébergeur MySQL |
| `JWT_SECRET` | une longue chaîne Base64 secrète (différente de celle du dépôt) |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | compte admin créé au 1er démarrage |

Les sites `https://*.vercel.app` sont déjà autorisés (CORS). Pour un autre domaine : `CORS_ORIGINS`.
Vérification : `https://VOTRE-BACKEND/api/public/categories` doit afficher les axes en JSON.

### 3. Frontend (Vercel)
Root Directory `frontend`. Variable d'environnement `VITE_API_URL` = adresse du backend (ex. `https://votre-backend.onrender.com`, sans `/api`), puis **Redeploy**.
`frontend/vercel.json` permet de recharger les pages (`/survey`, `/admin`…) sans erreur 404.
