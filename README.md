# Elles · Formulaire d'adhésion

Formulaire d'adhésion en ligne du **club féminin Elles**, avec enregistrement des membres dans une base Postgres et un espace d'administration protégé pour suivre les inscriptions.

> **Elles — Club féminin** · *Ensemble, plus fortes.*
> Contacts du club : 77 244 51 44 · 77 416 97 85

---

## Sommaire

1. [Fonctionnalités](#fonctionnalités)
2. [Stack technique](#stack-technique)
3. [Structure du projet](#structure-du-projet)
4. [Installation en local](#installation-en-local)
5. [Base de données](#base-de-données)
6. [Déploiement sur Vercel](#déploiement-sur-vercel)
7. [Variables d'environnement](#variables-denvironnement)
8. [API](#api)
9. [Charte graphique](#charte-graphique)
10. [Sécurité et données personnelles](#sécurité-et-données-personnelles)
11. [Pistes d'évolution](#pistes-dévolution)

---

## Fonctionnalités

### Formulaire public (`/`)
- Formulaire en **4 étapes** : *Toi* → *Ta situation* → *Tes envies* → *Confirmation*.
- Validation à chaque étape, avec des messages en français et une vibration du champ en erreur.
- Numéro de téléphone **sénégalais** vérifié : 9 chiffres, préfixes 70, 75, 76, 77, 78, 33. Accepte les formats `+221 77…`, `77 123 45 67`, etc.
- **Brouillon** gardé dans le navigateur (`localStorage`) : si la page se ferme, les réponses sont conservées.
- Récapitulatif avant l'envoi, avec deux consentements : la conservation des données (obligatoire) et le droit à l'image (facultatif).
- **Anti-doublon** : un même numéro ne peut s'inscrire qu'une fois (HTTP 409).
- **Anti-robots** : champ piège invisible (`site`).
- Écran de bienvenue animé, avec un bouton **WhatsApp** pré-rempli vers l'équipe.

### Chatbot « Assistante Elles »
- Bulle en bas à droite du formulaire, et page dédiée **`/club`**.
- Chatbot **scénarisé et gratuit** : il comprend les questions tapées librement (sans accents, avec fautes de frappe, quelques mots en wolof) grâce à des mots-clés.
- Toutes les réponses viennent de **`src/content/club.md`**, une fiche modifiable sans coder (le mode d'emploi est en haut du fichier).
- Les lignes `[À COMPLÉTER : …]` sont cachées au public. Si une réponse est vide, le bot renvoie vers WhatsApp. Il n'invente jamais.

### Espace admin (`/admin`)
- Page de connexion `/admin/login` (identifiant + mot de passe). La session dure 12 h, dans un cookie signé (`src/lib/session.js`, `src/proxy.js`). Bouton « Se déconnecter ».
- Indicateurs : inscrites, inscriptions des 7 derniers jours, membres à contacter, membres validées.
- Répartition par **ville** (top 5) et par **centre d'intérêt**.
- Recherche par nom, numéro ou ville, et filtre par état.
- Fiche de chaque membre, avec un bouton WhatsApp direct qui envoie un message de bienvenue pré-rempli.
- Suivi de l'**état** de chaque membre : *Nouvelle → Contactée → Validée / Refusée*.
- **Export CSV** (`/api/admin/export`) : séparateur `;` et encodage UTF-8 avec BOM, pour qu'il s'ouvre directement dans Excel en français.

---

## Stack technique

| Élément | Choix |
|---|---|
| Framework | **Next.js 16** (App Router), JavaScript |
| UI | React 19, CSS pur (sans framework CSS) |
| Base de données | **PostgreSQL** (Neon via Vercel, ou Supabase) |
| Accès BDD | `pg` (node-postgres), SQL direct |
| Validation | `zod` |
| Hébergement | **Vercel** |
| Protection admin | Page de connexion + cookie signé, vérifié dans `src/proxy.js` (l'ancien `middleware.js` de Next 16) |

> Le projet utilise `pg` plutôt que Prisma, ce qui suffit pour une seule table. Pour passer à Prisma plus tard, le schéma de `sql/schema.sql` se traduit directement en modèle `Member`.

---

## Structure du projet

```
elles-adhesion/
├── public/
│   ├── logo-blanc.png        # Symbole du logo en blanc (fonds violets)
│   └── logo.jpg              # Symbole du logo en couleurs (fonds clairs)
├── scripts/
│   └── db-init.mjs           # Crée la table "members" (npm run db:init)
├── sql/
│   └── schema.sql            # Schéma de la base
├── src/
│   ├── app/
│   │   ├── layout.js         # Polices, métadonnées, couleur du thème
│   │   ├── globals.css       # Charte graphique + styles du formulaire
│   │   ├── icon.png          # Favicon
│   │   ├── page.js           # Formulaire d'adhésion (client)
│   │   ├── admin/
│   │   │   ├── page.js       # Tableau de bord des membres
│   │   │   ├── actions.js    # Server action : changer l'état d'une membre
│   │   │   └── admin.css     # Styles de l'admin
│   │   └── api/
│   │       ├── adhesion/route.js       # POST : enregistre une adhésion
│   │       └── admin/export/route.js   # GET : export CSV (protégé)
│   ├── lib/
│   │   └── db.js             # Pool Postgres + utilitaires (téléphone, états)
│   └── proxy.js              # Protection de /admin et /api/admin
├── .env.example
├── jsconfig.json             # Alias @/ → src/
├── next.config.mjs
└── package.json
```

---

## Installation en local

**Prérequis :** Node.js 20 ou plus, et une base Postgres (locale, Neon ou Supabase).

```bash
# 1. Installer les dépendances
npm install

# 2. Configurer l'environnement
cp .env.example .env
# puis remplir DATABASE_URL, ADMIN_USER, ADMIN_PASSWORD

# 3. Créer la table
npm run db:init

# 4. Lancer
npm run dev
```

- Formulaire : http://localhost:3000
- Admin : http://localhost:3000/admin

### Scripts

| Commande | Rôle |
|---|---|
| `npm run dev` | Serveur de développement |
| `npm run build` | Build de production |
| `npm start` | Lance le build |
| `npm run db:init` | Crée la table `members`. Peut être relancé sans risque (`IF NOT EXISTS`). |

---

## Base de données

### Table `members`

| Colonne | Type | Description |
|---|---|---|
| `id` | `bigserial` | Identifiant |
| `prenom`, `nom` | `text` | Identité |
| `telephone` | `text` **unique** | 9 chiffres, sans indicatif (`771234567`) |
| `tranche_age` | `text` | 18 – 24 ans, 25 – 34 ans, etc. |
| `ville` | `text` | Ville (tout le Sénégal) |
| `statut` | `text` | Étudiante, Entrepreneure, Salariée, etc. |
| `activite` | `text` | Activité ou domaine (facultatif) |
| `interets` | `text[]` | Centres d'intérêt choisis |
| `source` | `text` | Comment elle a connu Elles |
| `motivation` | `text` | Texte libre (facultatif) |
| `consent_data` | `boolean` | Accord de conservation des données (obligatoire) |
| `consent_image` | `boolean` | Accord pour les photos et vidéos |
| `etat` | `etat_membre` | `nouvelle` · `contactee` · `validee` · `refusee` |
| `notes` | `text` | Notes internes (prévu, pas encore dans l'UI) |
| `created_at`, `updated_at` | `timestamptz` | Horodatage |

Pour modifier les listes (statuts, centres d'intérêt, tranches d'âge, sources), change les tableaux en haut de `src/app/page.js`. Elles sont stockées en texte, donc aucune migration n'est nécessaire.

---

## Déploiement sur Vercel

1. **Pousser le projet sur GitHub**, puis l'importer dans Vercel (*Add New → Project*).
2. **Créer la base**, au choix :
   - **Neon (recommandé)** : dans le projet Vercel, onglet *Storage → Create Database → Neon*. Vercel ajoute `DATABASE_URL` tout seul.
   - **Supabase** : prendre l'URL du *pooler* (port 6543) pour `DATABASE_URL`, et l'URL directe (port 5432) pour `DIRECT_URL`.
3. **Ajouter les variables** dans *Settings → Environment Variables* : `ADMIN_USER`, `ADMIN_PASSWORD`, `NEXT_PUBLIC_WHATSAPP`.
4. **Créer la table** une fois, depuis ton poste :
   ```bash
   vercel env pull .env   # récupère les variables du projet
   npm run db:init
   ```
5. **Redéployer.** Le formulaire est sur `https://<projet>.vercel.app` et l'admin sur `/admin`.
6. *(Optionnel)* Ajouter un domaine, par exemple `adhesion.elles.sn`, dans *Settings → Domains*.

---

## Variables d'environnement

| Variable | Obligatoire | Description |
|---|---|---|
| `DATABASE_URL` | ✅ | Connexion Postgres (pooled de préférence) |
| `DIRECT_URL` | — | Connexion directe, utilisée seulement par `db:init` |
| `ADMIN_USER` | ✅ | Identifiant de l'espace admin |
| `ADMIN_PASSWORD` | ✅ | Mot de passe de l'admin. Choisir un mot de passe long. |
| `NEXT_PUBLIC_WHATSAPP` | — | Numéro qui reçoit les messages, format international sans `+` (par défaut `221772445144`) |

Sans `ADMIN_USER` ou `ADMIN_PASSWORD`, l'admin reste fermé : la page de connexion l'indique. En local, Neon range les variables dans `.env.local`. Dans le mot de passe, éviter `$` : Next.js l'interprète dans les fichiers `.env`.

---

## API

### `POST /api/adhesion`

```json
{
  "prenom": "Awa",
  "nom": "Diop",
  "telephone": "77 123 45 67",
  "trancheAge": "25 – 34 ans",
  "ville": "Saint-Louis",
  "statut": "Entrepreneure",
  "activite": "Cosmétiques",
  "interets": ["Bien-être", "Réseau et opportunités"],
  "source": "Facebook",
  "motivation": "…",
  "consentData": true,
  "consentImage": true
}
```

| Code | Signification |
|---|---|
| `200` | `{ ok: true, id }`, adhésion enregistrée |
| `400` | Champ manquant ou invalide, numéro incorrect, ou consentement non coché |
| `409` | Numéro déjà inscrit |
| `500` | Erreur serveur ou base de données |

### `GET /api/admin/export`
Export CSV de toutes les membres. Il demande l'authentification admin.

---

## Charte graphique

Identité visuelle d'**Elles**, tirée du logo : un profil de femme au foulard et des feuilles, dans des tons violets.

### Couleurs

| Rôle | Nom | Hex | Variable CSS | Usage |
|---|---|---|---|---|
| Principale | **Violet profond** | `#4A0063` | `--deep` | En-têtes, titres, fonds forts, lettrage du logo |
| Secondaire | **Violet royal** | `#7B0FA0` | `--vio` | Boutons, puces sélectionnées, chiffres clés |
| Accent | **Orchidée** | `#B026C8` | `--orc` | Focus, dégradés, mots mis en avant, animations |
| Accent clair | **Lilas vif** | `#D86BE8` | — | Feuilles décoratives |
| Fond clair | **Lilas clair** | `#F5ECF8` | `--soft` | Champs, encadrés, étiquettes |
| Fond de page | **Lilas très clair** | `#F7EFFA` | `--bg` | Fond général (thème clair) |
| Bordures | **Lilas gris** | `#E6D3EE` | `--line` | Bordures, séparateurs |
| Texte | **Prune encre** | `#2B1A35` | `--ink` | Texte courant |
| Texte secondaire | **Mauve gris** | `#6E5A78` | `--mut` | Sous-titres, aides |
| Erreur | **Framboise** | `#D23C5E` | `--err` | Messages d'erreur |
| Succès / WhatsApp | **Vert WhatsApp** | `#1FA855` | — | Boutons WhatsApp, état « Validée » |

**Dégradé de marque** (boutons principaux, barres) :
```css
background: linear-gradient(90deg, #7B0FA0, #B026C8);
```

**Thème sombre** : géré automatiquement avec `light-dark()`. Fond `#170020`, cartes `#24002F`, texte `#F3E8F7`.

### Typographie

| Usage | Police | Graisse | Taille |
|---|---|---|---|
| Titres (H1) | **Poppins** | 700 (Bold) | 32 – 48 px (`clamp`) |
| Titres d'étape (H2) | Poppins | 700 | 22 px |
| Texte courant | Poppins | 400 (Regular) | 16 px, interligne 1,55 |
| Boutons, libellés | Poppins | 600 (SemiBold) | 16 px |
| Petits textes | Poppins | 400 | 13 – 14 px (jamais moins de 13 px) |
| Signature « Club féminin » | **Dancing Script** | 600 | 24 px |

Les deux polices sont chargées depuis Google Fonts dans `src/app/layout.js`. Dancing Script sert **uniquement** à la signature, jamais pour du texte courant. Les champs restent en 16 px minimum pour éviter le zoom automatique sur iPhone.

### Logo

| Fichier | Usage |
|---|---|
| `public/logo-blanc.png` | Symbole blanc, sur fond violet (en-tête, admin) |
| `public/logo.jpg` | Symbole en couleurs, sur fond blanc (écran de réussite) |
| `src/app/icon.png` | Favicon |

Règles : ne jamais déformer, recolorer ni poser le logo sur une photo chargée. Lui laisser une marge d'air.

### Formes et composants

| Élément | Règle |
|---|---|
| Arrondis | Cartes **24 px** · champs et boutons **14 px** · puces **40 px** (pilule) |
| Ombre de carte | `0 24px 60px -24px rgba(74,0,99,.45)` |
| Cibles tactiles | **44 px** minimum (boutons, puces, cases) |
| Focus | Halo orchidée : `box-shadow: 0 0 0 4px` orchidée à 18 % |
| Feuilles décoratives | `border-radius: 0 100% 0 100%`, orchidée ou violet, opacité 35 % |

### Animations

| Animation | Où | Détail |
|---|---|---|
| `up` | Titres, carte | Apparition avec glissement vers le haut (18 px) |
| `pop` | Logo | Apparition avec rebond (`cubic-bezier(.2,1.4,.4,1)`) |
| `fl` | Feuilles de l'en-tête | Flottement lent, 9 s en boucle |
| `sin` / `sinb` | Changement d'étape | Glissement latéral de 40 px, avant ou arrière |
| Barre de progression | Haut de la carte | Remplissage `scaleX`, 0,6 s |
| Libellés flottants | Champs | Le libellé remonte au focus ou à la saisie |
| `ck` | Puces | Petit grossissement au clic |
| `sh` | Champ en erreur | Vibration horizontale |
| `dr` + `bs` | Écran de réussite | Cercle qui se dessine, puis feuilles qui s'envolent |
| `pl` | Bouton WhatsApp | Pulsation douce |

Toutes les animations sont **désactivées** si l'appareil demande moins de mouvement (`prefers-reduced-motion`).

### Ton éditorial

- **Tutoiement**, chaleureux et bienveillant (« Rejoins Elles », « Faisons connaissance »).
- Phrases courtes, sans jargon.
- Signature : **« Ensemble, plus fortes. »**
- Le club est ouvert à **toutes les femmes, partout au Sénégal**.

---

## Sécurité et données personnelles

- `/admin` et `/api/admin/*` sont protégés par `src/proxy.js`. Les server actions de l'admin passent aussi par `/admin`, donc par la même protection.
- Les données sont validées côté serveur avec `zod`, et les requêtes SQL sont **paramétrées** (pas d'injection possible).
- Le consentement à la conservation des données est **obligatoire** et enregistré.
- La page admin n'est pas indexée (`robots: noindex`).
- Ne jamais committer `.env` : il est déjà dans `.gitignore`.
- Les numéros des membres ne doivent pas sortir du bureau du club. Garder l'export CSV en lieu sûr.

---

## Pistes d'évolution

- [ ] Après un changement d'état dans l'admin, la liste ne se met pas toujours à jour sans recharger la page. Ajouter un `redirect("/admin")` dans `actions.js`, ou passer le sélecteur en composant client.
- [ ] Champ **notes internes** dans l'admin (la colonne `notes` existe déjà).
- [ ] Connexion admin avec **Clerk**, avec un compte par membre du bureau, à la place du mot de passe partagé.
- [ ] **Notification** automatique à chaque inscription (e-mail avec Resend, ou WhatsApp Business API).
- [ ] **Paiement de la cotisation** avec Wave ou Orange Money.
- [ ] **Carte de membre** numérique avec QR code.
- [ ] Pagination de l'admin au-delà de 500 membres.
- [ ] Limitation du nombre d'envois par adresse IP (rate limiting).

## Application « Elles Admin » (PWA)

L'espace du bureau (`/admin`) s'installe comme une application, sur téléphone ou ordinateur :
- **Android (Chrome)** et **ordinateur (Chrome, Edge)** : un bandeau « Installe l'app Elles Admin » apparaît en bas, touche **Installer**.
- **iPhone / iPad (Safari)** : touche le bouton **Partager**, puis **Sur l'écran d'accueil**.

Fichiers :
- `public/admin-app/` : identité de l'app (`manifest.webmanifest`), icônes, page « hors connexion ».
- `public/admin-sw.js` : service worker. **Il ne garde jamais les données des membres** sur l'appareil, seulement le design, le logo et la page « hors connexion ».
- `src/app/admin/layout.js` et `InstallationApp.js` : liaison avec l'app et bandeau d'installation.

L'installation demande le site en **HTTPS** (c'est le cas sur Vercel) ; en local, `http://localhost` fonctionne aussi. Le service worker n'est actif qu'avec `npm run build` puis `npm start` (pas avec `npm run dev`).

### Notifications push (nouvelles inscriptions)

1. Créer les clés (une seule fois) : `npm run push:cles -- ton.adresse@email.com`
   → ajoute `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` dans `.env.local` (la clé privée n'est jamais affichée).
2. Copier ces 3 variables dans Vercel (Settings > Environment Variables), puis redéployer.
3. Dans l'admin, toucher **Notifications** (cloche) et accepter. Une notification de test arrive.
   - iPhone : il faut d'abord **installer l'app** (Partager > Sur l'écran d'accueil), iOS 16.4 minimum.
   - Ne marche qu'avec la version finale (`npm run build` + `npm start`, ou Vercel), pas avec `npm run dev`.

L'écran verrouillé n'affiche que **le prénom et la ville** (jamais le numéro). Toucher l'alerte ouvre l'admin filtré sur les nouvelles inscriptions.
Ne relance pas `push:cles` pour changer les clés : tous les téléphones devraient réactiver les alertes.
