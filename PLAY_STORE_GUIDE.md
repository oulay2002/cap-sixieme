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

⚠️ Android cherche ce fichier **à la racine du domaine** :
`https://oulay2002.github.io/.well-known/assetlinks.json`
et **pas** dans `https://oulay2002.github.io/cap-sixieme/.well-known/…`. Le fichier présent dans `dist/.well-known/` n’est donc jamais lu par Android.

1. Dans **Google Play Console → Configuration → Intégrité de l’application → Signature d’application**, copie l’empreinte **SHA-256** (forme `AB:CD:…`). Si tu testes aussi un APK signé avec ta propre clé (`android.keystore`), ajoute aussi son empreinte (`keytool -list -v -keystore android.keystore -alias capsixieme`).
2. Crée sur GitHub un dépôt nommé exactement **`oulay2002.github.io`** (c’est le site « racine » de ton compte), avec GitHub Pages activé sur sa branche principale.
3. Dans ce dépôt, ajoute :
   - un fichier vide **`.nojekyll`** (sinon le dossier `.well-known` n’est pas publié) ;
   - le fichier **`.well-known/assetlinks.json`**, copié depuis ce projet, en remplaçant `REMPLACER_PAR_EMPREINTE_SHA256_GOOGLE_PLAY_SIGNING` par l’empreinte (plusieurs empreintes possibles, séparées par des virgules dans la liste).
4. Vérifie : `https://oulay2002.github.io/.well-known/assetlinks.json` doit s’afficher, puis teste avec l’outil de Google : https://developers.google.com/digital-asset-links/tools/generator
5. L’application installée depuis le Play Store s’ouvrira alors en plein écran, sans barre d’adresse. Les mises à jour de Cap Sixième sur GitHub Pages arrivent automatiquement, sans republier d’APK.
