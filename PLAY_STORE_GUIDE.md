# 📱 Publier Cap Sixième sur le Google Play Store (APK / AAB TWA)

Cap Sixième est déjà configurée comme **PWA 100 % hors-ligne** conforme aux exigences Google Play (Trusted Web Activity / TWA).

## Option la plus simple (sans ligne de commande) : PWABuilder
1. Ouvre **https://www.pwabuilder.com/** et colle l’URL :
   `https://oulay2002.github.io/cap-sixieme/`
2. Clique sur **Package for Stores → Android (Google Play)** :
   - Package ID : `ci.capsixieme.app`
   - Nom : `Cap Sixième`
3. Télécharge le zip contenant le fichier **`.aab`** (pour Google Play Console) et le fichier **`assetlinks.json`**.

## Option développeur : Bubblewrap CLI
```powershell
npm install -g @bubblewrap/cli
bubblewrap build
```
Cela utilise directement le fichier [`twa-manifest.json`](./twa-manifest.json) déjà présent dans ce projet et produit `app-release-bundle.aab` + `app-release-signed.apk`.

## Supprimer la barre d’adresse Chrome (Digital Asset Links)
1. Dans **Google Play Console → Configuration → Intégrité de l’application → Signature d’application**, copie l’empreinte **SHA-256**.
2. Colle cette empreinte dans [`.well-known/assetlinks.json`](./.well-known/assetlinks.json) (à la place de `REMPLACER_PAR_EMPREINTE_SHA256_GOOGLE_PLAY_SIGNING`).
3. Synchronise `dist/` et pousse sur GitHub Pages : l’application s’ouvrira en plein écran natif comme une appli Android classique, et chaque mise à jour de GitHub Pages se mettra à jour automatiquement sans republier d’APK !
