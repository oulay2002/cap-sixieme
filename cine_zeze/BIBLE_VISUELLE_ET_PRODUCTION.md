# 🎬 Ciné Zézé — Bible Visuelle & Guide de Production Vidéo 3D

Ce guide permet de produire des **vidéos pédagogiques 3D animées** (style Pixar / *Moyé et l'éducation financière*) avec **Merveille** et **Zézé** comme acteurs principaux pour **Cap Sixième** (Mathématiques, Éveil au milieu, Français, EDHC), tout en alimentant directement la section **« 🎬 Ciné Zézé »** de l'application hors-ligne.

---

## 1. Bible des Personnages (Cohérence 3D)

Pour que toutes les scènes générées par IA (Veo, Kling, Runway, Imagen) se ressemblent d'un épisode à l'autre, utiliser **toujours** ces descriptions de référence (en anglais dans les outils vidéo IA) :

### 👧 Merveille (Héroïne — Élève de CM2, 10 ans)
- **Rôle** : Curieuse, chaleureuse, pédagogue, encourage toujours son ami Zézé et le spectateur.
- **Prompt de cohérence 3D** :
  > `Merveille, an adorable 10-year-old Ivorian girl in vibrant Pixar/Disney 3D animation style, warm rich brown skin, expressive big dark brown eyes, bright friendly smile, neat shoulder-length black cornrow braids with small colorful beads (orange, white, green), wearing a crisp sky-blue short-sleeve Ivorian primary school uniform blouse and navy skirt, carrying a small green backpack.`

### 🐘 Zézé (Mascotte — Éléphanteau malicieux)
- **Rôle** : Compagnon attachant qui pose les questions naïves, fait des petites erreurs rigolotes (dédramatise l'erreur), célèbre les bonnes réponses avec sa trompe.
- **Prompt de cohérence 3D** :
  > `Zézé, a cute small anthropomorphic baby grey African elephant in Pixar/Disney 3D animation style, big expressive friendly eyes, oversized floppy ears, cheerful smile, wearing a small striped scarf in Côte d'Ivoire colors (orange, white, and forest green) around his neck, expressive trunk.`

### 👩 Personnages secondaires récurrents
- **Tantie (commerçante au marché)** : souriante, pagne coloré ivoirien (motifs kita/wax), foulard assorti.
- **Maître / Maîtresse** : bienveillant(e), craie à la main devant le tableau noir de classe.

---

## 2. Gabarit Pédagogique en 6 Temps (Modèle « Moyé » — ~3 min)

| Temps | Durée | Contenu | Rythme & Effets |
| :--- | :--- | :--- | :--- |
| **1. Générique d'intro** | 6 s | Merveille & Zézé + titre doré animé « Ciné Zézé » + matière | Djembé & balafon joyeux |
| **2. Accroche face caméra** | 25 s | Merveille salue les amis et pose une question du quotidien ivoirien | Plan moyen lumineux, sourire caméra |
| **3. Saynète dialoguée** | 50 s | Mise en situation drôle entre Merveille, Zézé (et Tantie ou camarades) | Champ/contre-champ, geste expressif |
| **4. Explication illustrée** | 35 s | Règle claire + schémas/mots-clés pop-up à l'écran | Mots-clés en gros (Baloo 2, orange/vert) |
| **5. Mini-quiz « À toi de jouer ! »** | 40 s | 2 questions, pause 4 s (main à l'oreille), bravo + applaudissements | Son d'applaudissements + réponse écrite |
| **6. « 3 choses à retenir » + fin** | 30 s | 3 points courts numérotés + au revoir de la main + générique de fin | Musique de fin + logo Cap Sixième |

---

## 3. Pipeline de Production Hybride (App + Vidéos MP4)

Tous les épisodes sont centralisés dans **`cine_zeze/episodes.json`**. À partir de ce fichier unique :

1. **Voix HD ivoiriennes (ElevenLabs)** :
   ```powershell
   node scripts/gen_cine_voix.js --dry-run   # Aperçu du coût en caractères
   node scripts/gen_cine_voix.js --force     # Génère audio/cine/<ep>_<scene>.mp3
   ```
   - L'application Cap Sixième lit automatiquement ces MP3 hors-ligne (avec repli automatique sur la synthèse vocale du téléphone si un MP3 n'est pas encore généré).

2. **Images clés & Clips vidéo 3D IA** :
   - Les 4 visuels de référence sont déjà dans `images_cine/`.
   - Chaque scène de `cine_zeze/episodes.json` contient un champ `visualPrompt` prêt à copier dans **Google Veo 3**, **Kling** ou **Runway** (en utilisant l'image de `images_cine/` comme *Image-to-Video* pour garder les mêmes visages).

3. **Montage & Export (CapCut ou FFmpeg)** :
   - Assembler les clips 3D + les pistes `audio/cine/*.mp3` + titres « À toi de jouer ! » + musique douce.
   - **Export Réseaux sociaux** (YouTube / TikTok / WhatsApp) : MP4 1080p.
   - **Export App Cap Sixième (léger)** : compresser en 480p (~3–5 Mo) avec FFmpeg :
     ```powershell
     ffmpeg -i ep01_1080p.mp4 -vf "scale=854:480" -c:v libx264 -crf 28 -preset medium -c:a aac -b:a 64k -movflags +faststart videos/cine/ep01_maths.mp4
     ```
   - Dès qu'un fichier `videos/cine/<id>.mp4` est présent (ou hébergé en ligne), le lecteur **Ciné Zézé** propose un bouton **« 🎬 Voir la vidéo MP4 »** en plus du **« 📖 Mode Capsule interactive (hors-ligne) »**.
