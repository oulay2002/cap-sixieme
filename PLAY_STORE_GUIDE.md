# 📱 Publier Cap Sixième sur le Google Play Store (APK / AAB TWA)

Cap Sixième (`v280`) est prête pour Google Play : **PWA 100 % hors-ligne**, manifeste conforme (`manifest.webmanifest`), icônes `any` + `maskable` 192/512 px, et **politique de confidentialité en ligne** (`https://www.capsixieme.app/privacy.html`).

---

## Étape 1 — Générer le fichier `.aab` (2 options)

### Option A (recommandée, 2 minutes, sans SDK Android) : PWABuilder
1. Ouvre **https://www.pwabuilder.com/** et colle l’URL :  
   `https://www.capsixieme.app/`
2. Clique sur **Package for Stores → Android (Google Play)** :
   - **Package ID** : `ci.capsixieme.app`
   - **Nom** : `Cap Sixième`
   - **Version** : `2.8.0` (versionCode `280`)
3. Télécharge le `.zip` : il contient **`app-release-bundle.aab`** (à téléverser sur Google Play Console), ta clé de signature **`signing.keystore`** (à garder précieusement !) et **`assetlinks.json`**.

### Option B (développeur local) : Bubblewrap CLI
OpenJDK est déjà installé sur ce PC. Lance :
```powershell
npx @bubblewrap/cli build
```
Cela lit directement [`twa-manifest.json`](./twa-manifest.json) et produit `app-release-bundle.aab` + `app-release-signed.apk`.

---

## Étape 2 — Fiche Google Play Console (textes prêts à copier)

- **Titre de l’application** : `Cap Sixième — CE1 à CM2 & CEPE`
- **Description courte (≤ 80 car.)** :  
  `Révision primaire CE1–CM2 & CEPE (Côte d’Ivoire), 100 % hors-ligne avec Zézé !`
- **Description complète** :  
  > Cap Sixième accompagne les élèves du primaire (CE1, CE2, CM1, CM2 et préparation au CEPE / entrée en 6e) selon le programme officiel de Côte d’Ivoire — **100 % hors-ligne et sans publicité**.
  >
  > • **Toutes les matières** : Mathématiques, Français, Dictées audio, Lecture, Sciences, Histoire-Géographie et EDHC (programme officiel MENA CE1 à CM2).  
  > • **Ciné Zézé (Dessins animés 3D)** : Merveille & Zézé expliquent les leçons clés (fractions, cycle de l'eau, homophones, 4 opérations, civisme…) avec quiz intégré et lien direct vers l'entraînement de sa classe.  
  > • **Préparation CEPE complète** : 20 sujets de Maths, 20 sujets de Français, examens blancs chronométrés, plan de révision automatique sur 7 jours, rédaction guidée en 3 étapes et fiches mémo illustrées imprimables.  
  > • **Voix claire hors-ligne** : dictées, récitations, lectures CE/CM2, fiches mémo et mode Jeunes Lecteurs (CE1) + ardoise de brouillon tactile en Maths.  
  > • **Jeux éducatifs** : Calcul mental en FCFA gradué par classe, le gbaka (billets à vérifier), Zézé Dash, L’enquête du village, Marché d’Adjamé, Lecture Karaoké…  
  > • **Espace Parent protégé par PIN** : suivi 14 jours, Bilan du dimanche écoutable et partageable sur WhatsApp en 1 clic, bilan imprimable PDF, sauvegarde cloud familiale facultative, mode confort de lecture (dyslexie) et mode Jour/Nuit.
- **URL de la politique de confidentialité (obligatoire)** :  
  `https://www.capsixieme.app/privacy.html`
- **Formulaire « Sécurité des données »** :  
  - *Par défaut (depuis v332, comptage anonyme + rapports de plantage, tous deux désactivables dans l’Espace Parent) :* répondre **Oui, l’appli collecte des données**, **non partagées** avec des tiers, **chiffrées en transit** (HTTPS), **collecte facultative** (le parent peut l’arrêter). Types à cocher :
    - *Identifiants de l’appareil ou autres identifiants* : numéro tiré au hasard par profil d’élève. Finalité : **Données analytiques**.
    - *Activité dans les applis › Autres actions dans l’appli* : la classe de l’élève et le jour d’ouverture. Finalité : **Données analytiques**.
    - *Infos et performances de l’appli › Journaux de plantage* et *Diagnostics* : rapports de plantage (PostHog). Finalité : **Données analytiques**.
    - Aucune donnée personnelle de l’enfant (prénom, réponses, e-mail) dans ces envois.
  - *Si la sauvegarde cloud parentale (Supabase) est activée :* déclarer la collecte facultative et initiée par l’adulte (e-mail parent + données d’avancement de l’application, chiffrées en transit HTTPS, non partagées avec des tiers, avec possibilité de suppression en 1 clic dans l’Espace Parent).
- **Public cible** : Enfants & Familles (6–12 ans) — conforme au programme *Conçu pour les familles* (0 pub, 0 achat intégré).

---

## Étape 3 — Supprimer la barre d’adresse Chrome (Digital Asset Links)

⚠️ Android lit ce fichier **à la racine du domaine** :  
`https://www.capsixieme.app/.well-known/assetlinks.json`

1. Dans **Google Play Console → Configuration → Intégrité de l’application → Signature d’application**, copie l’empreinte **SHA-256**.
2. Remplace `REMPLACER_PAR_EMPREINTE_SHA256_GOOGLE_PLAY_SIGNING` dans [`.well-known/assetlinks.json`](./.well-known/assetlinks.json) (copié automatiquement dans `dist/.well-known/assetlinks.json` lors du build Vercel), puis pousse sur `main`.
3. Vérifie `https://www.capsixieme.app/.well-known/assetlinks.json` : l’app s’ouvrira en **plein écran natif** sans barre d’adresse, et toutes tes futures mises à jour Vercel arriveront automatiquement sans republier d’APK !
