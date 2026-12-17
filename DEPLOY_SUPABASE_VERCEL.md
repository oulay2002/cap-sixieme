# 🚀 Déployer Cap Sixième sur Supabase et Vercel

Ce guide rassemble tout ce qu’il faut pour héberger **Cap Sixième** sur **Vercel** (PWA complète 100 % hors-ligne + endpoints serverless) et activer la **sauvegarde cloud familiale optionnelle** sur **Supabase** (réservée à l’Espace Parent, sans compte pour l’enfant).

> **Principe clé :** tant que `SUPABASE_URL` et `SUPABASE_ANON_KEY` ne sont pas configurées sur Vercel, `/api/cloud-config` renvoie `{ "enabled": false }` et l’application fonctionne exactement comme avant (100 % locale, zéro requête réseau pour l’enfant).

---

## Partie 1 — Configurer Supabase

### 1. Créer le projet
1. Connectez-vous sur [https://supabase.com](https://supabase.com) et créez un nouveau projet (ex. `cap-sixieme`, région la plus proche : `eu-west-1` ou `eu-west-3`).
2. Notez deux valeurs dans **Project Settings → API** (ou **API Keys**) :
   - **Project URL** (`SUPABASE_URL`, format `https://xxxx.supabase.co`)
   - **anon / publishable key** (`SUPABASE_ANON_KEY`)
   > ⚠️ **Ne jamais copier la clé `service_role` ou `sb_secret_...`** dans Vercel côté client ou dans le dépôt Git. `/api/cloud-config` la refusera automatiquement par sécurité.

### 2. Appliquer le schéma SQL et les règles RLS
La migration se trouve dans [`supabase/migrations/20261217000001_init_family_cloud_sync.sql`](./supabase/migrations/20261217000001_init_family_cloud_sync.sql).

- **Option A — Depuis le tableau de bord Supabase (SQL Editor) :**
  1. Ouvrez **SQL Editor → New query**.
  2. Copiez-collez tout le contenu de `supabase/migrations/20261217000001_init_family_cloud_sync.sql` et cliquez sur **Run**.
- **Option B — Via Supabase CLI :**
  ```powershell
  npx supabase login
  npx supabase link --project-ref VOTRE_PROJECT_REF
  npm run db:push
  ```

Ce script crée :
- `public.family_profiles` (profil adulte lié à `auth.users`) ;
- `public.family_backups` (dernière sauvegarde complète de la famille, max 3 Mo, numéro de révision incrémenté automatiquement) ;
- `public.family_backup_revisions` (archivage automatique des **5 dernières révisions** précédentes) ;
- la fonction RPC `public.delete_my_cloud_backups()` (droit à l’effacement des données cloud) ;
- le verrouillage complet par **Row Level Security (RLS)** : aucun accès `anon`, chaque utilisateur authentifié ne voit et ne modifie que ses propres lignes (`(SELECT auth.uid()) = user_id`).

### 3. Configurer l’authentification Supabase
Dans **Authentication → URL Configuration** :
- **Site URL** : votre URL de production (`https://www.capsixieme.app`)
- **Redirect URLs** : ajoutez `https://www.capsixieme.app/**`, `https://capsixieme.app/**` et `https://*.vercel.app/**` (pour les aperçus).
- Dans **Authentication → Providers → Email** : vérifiez que **Enable Email provider** est activé (confirmation par e-mail activée recommandée pour les parents).

---

## Partie 2 — Déployer sur Vercel

### 1. Importer le dépôt GitHub
1. Allez sur [https://vercel.com/new](https://vercel.com/new) et importez le dépôt `oulay2002/cap-sixieme`.
2. Vercel lit automatiquement [`vercel.json`](./vercel.json) et [`.vercelignore`](./.vercelignore) :
   - **Framework Preset** : `Other` (`framework: null`)
   - **Build Command** : `npm run build`
   - **Output Directory** : `dist`

### 2. Ajouter les variables d’environnement
Dans **Vercel → Project Settings → Environment Variables** (ou via l’intégration officielle **Supabase** du Vercel Marketplace) :
- `SUPABASE_URL` = `https://votre-projet.supabase.co`
- `SUPABASE_ANON_KEY` = `votre-cle-publique-anon-ou-publishable`

Cochez **Production** et **Preview**, puis lancez un **Redeploy** si vous ajoutez ces variables après le premier déploiement.

### 3. Vérifier les endpoints après déploiement
Ouvrez dans votre navigateur (en remplaçant par votre domaine Vercel) :
- `https://votre-app.vercel.app/api/health` → doit renvoyer `{"ok":true,"service":"cap-sixieme","supabaseConfigured":true,...}`
- `https://votre-app.vercel.app/api/cloud-config` → doit renvoyer `{"enabled":true,"url":"https://...","anonKey":"..."}`
- `https://votre-app.vercel.app/sw.js` → doit répondre avec `Cache-Control: no-cache, no-store, must-revalidate`

---

## Partie 3 — Tests post-déploiement & Google Play Store

### Tests rapides dans l’application
1. Ouvrez l’application en mode élève : vérifiez dans l’onglet Réseau (DevTools) qu’**aucun appel Supabase ou `/api/cloud-config`** n’est effectué pour l’enfant.
2. Ouvrez l’**Espace Parent → Transfert vers un autre téléphone** :
   - Créez un compte parent (ou connectez-vous).
   - Cliquez sur **Sauvegarder maintenant**, puis vérifiez la ligne créée dans **Supabase → Table Editor → `family_backups`**.
   - Cliquez sur **Restaurer depuis le cloud** depuis une fenêtre de navigation privée (ou à l’étape 1 de l’accueil dans « J’ai déjà Cap Sixième sur un autre téléphone ») et vérifiez que le profil, les étoiles et les séances reviennent bien.
   - Testez le mode hors-ligne (coupez le réseau) : l’application doit s’ouvrir normalement grâce au Service Worker.

### Rappels Google Play Store (*Conçu pour les familles* & TWA)
- **Politique de confidentialité (`privacy.html`) & fiche « Sécurité des données » :**
  - Si vous activez la sauvegarde cloud Supabase en production sur l’URL publiée sur le Play Store, mettez à jour [`privacy.html`](./privacy.html) et le formulaire *Sécurité des données* de la Play Console pour mentionner la synchronisation cloud facultative protégée par compte adulte (e-mail parent + données de progression chiffrées en transit HTTPS, supprimables à tout moment).
- **Digital Asset Links & TWA :**
  - Si vous basculez l’application Play Store de `oulay2002.github.io` vers votre domaine Vercel, mettez à jour `host`, `startUrl`, `iconUrl`, `maskableIconUrl` et `webManifestUrl` dans [`twa-manifest.json`](./twa-manifest.json) et remplacez l’empreinte SHA-256 dans [`.well-known/assetlinks.json`](./.well-known/assetlinks.json) (copiée dans `dist/.well-known/assetlinks.json` lors du build).

## Contenus dynamiques (v282)

Les textes des cours, sujets et quiz (62 blocs, ~0,9 Mo) peuvent être modifiés dans Supabase sans redéployer.

- Table `cap6_content` (migration `20261217132447_cap6_content.sql`) : lecture publique, **aucune écriture depuis l'appli**.
- Les textes intégrés dans `cap-sixieme.html` restent la référence. L'appli ne télécharge que les blocs **modifiés** (`rev > 0`) et les utilise **à l'ouverture suivante**, après contrôle (même forme, aucune leçon ni clé supprimée).
- Hors ligne, Supabase en panne ou donnée douteuse : l'appli garde ses textes intégrés. Si un lancement plante après une mise à jour, elle revient seule aux textes intégrés et met cette version de côté.
- Sons, vidéos et images restent sur Vercel.

Remplir la table (une fois, puis après chaque nouvelle version de l'appli), sur ton ordinateur :

```bash
npm i --no-save jsdom
SUPABASE_URL=https://ewhhvjrqrvzjxvwhqnrf.supabase.co SUPABASE_SERVICE_ROLE_KEY=ta_cle_secrete npm run content:push
```

Les blocs que tu as modifiés dans Supabase sont gardés (ajoute `--force` pour les écraser). La clé `service_role` ne va jamais dans Vercel, GitHub ou le code.

Modifier un texte : tableau de bord Supabase > Table Editor > `cap6_content` > la ligne du bloc > colonne `data`. `rev` augmente tout seul. Pour annuler, remets `rev` à 0 : les téléphones oublient leur copie.

Limite connue : une leçon **ajoutée** apparaît dans sa liste, mais pas forcément dans les index construits au démarrage (par ex. `ALL`). Modifier une leçon existante fonctionne partout.
