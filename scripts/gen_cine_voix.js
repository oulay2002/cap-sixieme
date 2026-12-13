#!/usr/bin/env node
/**
 * Cap Sixième — Générateur de voix HD (ElevenLabs) pour Ciné Zézé
 * Lit cine_zeze/episodes.json et génère :
 *   - audio/cine/<epId>_<sceneId>.mp3 (utilisés à la fois par l'app hors-ligne et le montage vidéo MP4)
 *   - cine_zeze/prompts_video_3d.md (prompts prêts à copier dans Veo / Kling / Runway)
 *
 * Usage PowerShell :
 *   node scripts/gen_cine_voix.js --dry-run      # Aperçu des répliques + coût caractères + export des prompts 3D
 *   node scripts/gen_cine_voix.js --only=ep01_maths --force
 *   node scripts/gen_cine_voix.js --force        # Génère tous les MP3 manquants/forcés
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const EPISODES_PATH = path.join(ROOT, "cine_zeze", "episodes.json");
const PROMPTS_OUT = path.join(ROOT, "cine_zeze", "prompts_video_3d.md");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const onlyArg = (args.find((a) => a.startsWith("--only=")) || "").split("=")[1] || "";

function loadLocalEnv() {
  const envFile = path.join(ROOT, ".env.elevenlabs");
  const out = {};
  if (!fs.existsSync(envFile)) return out;
  for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq > 0) out[t.slice(0, eq).trim()] = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
  }
  return out;
}

const localEnv = loadLocalEnv();
const API_KEY = process.env.ELEVENLABS_API_KEY || localEnv.ELEVENLABS_API_KEY || "";
const VOICE_DEFAULT = process.env.ELEVENLABS_VOICE_ID || localEnv.ELEVENLABS_VOICE_ID || "";
// Voix par défaut pour Ciné Zézé :
// - Merveille : Gigi (jBpfuIE2acCO8z3wKNLl) — voix jeune fille vive et naturelle
// - Zézé : Liam (TX3LPaxmHKxFdv7VOQHJ) — voix jeune, enjouée et bien distincte
const VOICE_MERVEILLE = process.env.ELEVENLABS_VOICE_MERVEILLE || localEnv.ELEVENLABS_VOICE_MERVEILLE || "jBpfuIE2acCO8z3wKNLl";
const VOICE_ZEZE = process.env.ELEVENLABS_VOICE_ZEZE || localEnv.ELEVENLABS_VOICE_ZEZE || "TX3LPaxmHKxFdv7VOQHJ";
const MODEL_ID = process.env.ELEVENLABS_MODEL_ID || localEnv.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2";
const OUTPUT_FORMAT = "mp3_44100_128";

const episodes = JSON.parse(fs.readFileSync(EPISODES_PATH, "utf8"));

// 1. Export automatique de la fiche des prompts vidéo 3D (Veo / Kling / Runway)
function exportPromptsMarkdown() {
  const lines = [
    "# 🎥 Prompts Vidéo 3D — Ciné Zézé (Merveille & Zézé)",
    "",
    "Utilisez chaque image de `images_cine/` comme **Image de référence (Image-to-Video)** puis copiez-collez le prompt de la scène dans **Veo 3**, **Kling** ou **Runway**, et associez l'audio correspondant dans `audio/cine/`.",
    ""
  ];
  for (const ep of episodes) {
    lines.push(`## Épisode ${ep.num} — ${ep.titre} (${ep.matiereLabel} · ${ep.niveau})`);
    lines.push(`- **Image clé** : \`${ep.image}\``);
    lines.push(`- **Vidéo cible** : \`${ep.videoUrl}\``);
    lines.push("");
    for (const sc of ep.scenes) {
      lines.push(`### ${sc.badge} — ${sc.speaker} (\`audio/cine/${ep.id}_${sc.id}.mp3\`)`);
      lines.push(`- **Dialogue** : « ${sc.dialogue} »`);
      if (sc.keyword) lines.push(`- **Mot-clé écran** : \`${sc.keyword}\``);
      if (sc.visualPrompt) lines.push(`- **Prompt vidéo 3D** : \`${sc.visualPrompt}\``);
      lines.push("");
    }
  }
  fs.writeFileSync(PROMPTS_OUT, lines.join("\n"), "utf8");
  console.log(`Prompts vidéo 3D exportés : ${path.relative(ROOT, PROMPTS_OUT)}`);
}

async function generateMp3(voiceId, text, outPath, speaker) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=${OUTPUT_FORMAT}`;
  const isZeze = speaker === "Zézé";
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "xi-api-key": API_KEY,
      "Content-Type": "application/json",
      Accept: "audio/mpeg",
    },
    body: JSON.stringify({
      text,
      model_id: MODEL_ID,
      voice_settings: isZeze
        ? { stability: 0.42, similarity_boost: 0.80, style: 0.48, use_speaker_boost: true }
        : { stability: 0.52, similarity_boost: 0.82, style: 0.30, use_speaker_boost: true },
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ElevenLabs ${res.status}: ${errText.slice(0, 200)}`);
  }
  const buf = Buffer.from(await res.arrayBuffer());
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, buf);
}

async function main() {
  exportPromptsMarkdown();

  const targets = episodes.filter((ep) => !onlyArg || ep.id === onlyArg);
  const clips = [];
  for (const ep of targets) {
    for (const sc of ep.scenes) {
      const voiceId = sc.speaker === "Zézé" ? VOICE_ZEZE : VOICE_MERVEILLE;
      clips.push({
        rel: `audio/cine/${ep.id}_${sc.id}.mp3`,
        speaker: sc.speaker,
        voiceId,
        text: sc.dialogue,
      });
    }
  }

  const totalChars = clips.reduce((s, c) => s + c.text.length, 0);
  console.log(`Ciné Zézé : ${clips.length} pistes audio (${targets.length} épisode(s)), ${totalChars} caractères au total.`);

  if (DRY_RUN) {
    for (const c of clips) {
      console.log(`  [DRY] ${c.rel} (${c.speaker}, ${c.text.length} car.)`);
    }
    return;
  }

  if (!API_KEY || !VOICE_DEFAULT) {
    throw new Error("Configurez ELEVENLABS_API_KEY et ELEVENLABS_VOICE_ID dans .env.elevenlabs (optionnel : ELEVENLABS_VOICE_MERVEILLE, ELEVENLABS_VOICE_ZEZE).");
  }

  let done = 0;
  for (const c of clips) {
    const full = path.join(ROOT, c.rel);
    if (!FORCE && fs.existsSync(full)) {
      console.log(`  [SKIP] ${c.rel}`);
      continue;
    }
    await generateMp3(c.voiceId, c.text, full, c.speaker);
    done++;
    console.log(`  [OK] ${c.rel}`);
  }
  console.log(`Terminé : ${done} piste(s) générée(s).`);
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
