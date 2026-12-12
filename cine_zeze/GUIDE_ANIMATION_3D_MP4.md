# 🎬 Guide Pas-à-Pas : Animer Merveille & Zézé en 3D (façon *Moyé*) et Assembler le MP4

Ce guide explique comment transformer l'**Épisode 1 (`ep01_maths` — Les fractions au marché)** (ou tout autre épisode) en **vraie vidéo 3D animée avec synchronisation labiale**, puis l'intégrer automatiquement dans Cap Sixième.

---

## Étape 1 — Préparer les ingrédients (déjà prêts dans votre dossier !)
- **6 images clés 3D HD** : `cine_zeze/hd_frames/ep01_maths_s1.jpg` à `s6.jpg`
- **6 voix HD ivoiriennes** : `audio/cine/ep01_maths_s1.mp3` à `s6.mp3`
- **6 prompts vidéo 3D** : [prompts_video_3d.md](prompts_video_3d.md)

---

## Étape 2 — Animer les personnages (Image-to-Video + Lip-Sync)

Vous avez le choix entre deux flux très simples :

### Option A — **Kling AI** (recommandé pour le Lip-Sync intégré)
1. Ouvrez **Kling AI → Image to Video** (format 16:9, durée 5 s ou 10 s).
2. Importez l'image HD de la scène (ex. `cine_zeze/hd_frames/ep01_maths_s1.jpg`).
3. Collez le `Prompt vidéo 3D` correspondant depuis [prompts_video_3d.md](prompts_video_3d.md).
4. Une fois le clip généré, cliquez sur **Lip Sync → Upload Audio** et sélectionnez `audio/cine/ep01_maths_s1.mp3`.
5. Téléchargez le clip final et enregistrez-le dans :
   - `cine_zeze/clips/ep01_maths_s1.mp4`
   - (répétez pour `s2` à `s6`).

### Option B — **Google Flow / Veo 3** (ou **Runway Gen-4** + **Hedra**)
1. Importez `cine_zeze/hd_frames/ep01_maths_s1.jpg` en *First Frame*.
2. Collez le prompt de la scène (vous pouvez préciser en plus : `smooth gentle Pixar 3D character gestures, natural blinking, warm sunlight`).
3. Pour la synchronisation labiale sur vos voix ElevenLabs, passez le clip dans **Hedra** ou **Sync.so** avec `audio/cine/ep01_maths_s1.mp3`.
4. Enregistrez chaque clip dans `cine_zeze/clips/ep01_maths_s1.mp4` … `s6.mp4`.

---

## Étape 3 — Assembler automatiquement la vidéo complète (FFmpeg)

Une fois vos clips dans `cine_zeze/clips/` (même si vous n'en avez animé qu'une partie, le script complète automatiquement les autres scènes avec les images HD !), lancez :

```powershell
cd "C:\Users\oulay\OneDrive\Bureau\Cap Sixieme"
node scripts/build_cine_mp4.js ep01_maths
```

Le script génère automatiquement :
1. **`videos/cine/ep01_maths_1080p.mp4`** : qualité HD prête pour **YouTube, TikTok et WhatsApp**.
2. **`videos/cine/ep01_maths.mp4`** : version légère **480p** (~3–5 Mo) directement lue par le bouton **« 🎬 Vidéo MP4 »** dans l'onglet **Ciné Zézé** de Cap Sixième !
