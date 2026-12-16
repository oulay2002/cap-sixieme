#!/usr/bin/env node
/**
 * Cap Sixième — Générateur de voix ivoirienne HD (ElevenLabs)
 * Remplace les MP3 de Zézé (audio/zeze/*.mp3) et des dictées (audio/dict/*.mp3)
 * à partir de votre voix clonée ElevenLabs (100 % hors-ligne pour les élèves).
 *
 * Usage PowerShell :
 *   $env:ELEVENLABS_API_KEY="sk_..."
 *   $env:ELEVENLABS_VOICE_ID="votre_voice_id"
 *   node scripts/gen_voix_ivoirienne.js --dry-run          # Aperçu + coût en caractères
 *   node scripts/gen_voix_ivoirienne.js --only=zeze --force
 *   node scripts/gen_voix_ivoirienne.js --only=dict --force
 *   node scripts/gen_voix_ivoirienne.js --only=all --force
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const HTML_PATH = path.join(ROOT, "cap-sixieme.html");

const args = process.argv.slice(2);
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const onlyArg = (args.find((a) => a.startsWith("--only=")) || "--only=all").split("=")[1];
const voiceArg = (args.find((a) => a.startsWith("--voice=")) || "").split("=")[1] || "";

const API_KEY_ENV = process.env.ELEVENLABS_API_KEY || "";
const VOICE_ID_ENV = process.env.ELEVENLABS_VOICE_ID || "";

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
const API_KEY = API_KEY_ENV || localEnv.ELEVENLABS_API_KEY || "";
const VOICE_ID = voiceArg || process.env.ELEVENLABS_VOICE_ZEZE || localEnv.ELEVENLABS_VOICE_ZEZE || VOICE_ID_ENV || localEnv.ELEVENLABS_VOICE_ID || "";
const MODEL_ID = process.env.ELEVENLABS_MODEL_ID || localEnv.ELEVENLABS_MODEL_ID || "eleven_multilingual_v2";
const OUTPUT_FORMAT = "mp3_44100_128"; // Voix HD nette et chaleureuse sur mobile et PC

// 1. Les 10 clips de Zézé (mascotte & coach)
const ZEZE_CLIPS = [
  ["audio/zeze/hug_0.mp3", "Oh merci ! Ça chatouille mes grandes oreilles !"],
  ["audio/zeze/hug_1.mp3", "Gros câlin ! Avec toi, même les problèmes de maths ont peur !"],
  ["audio/zeze/hug_2.mp3", "Héhé, tu me fais trop sourire ! Je crois fort en toi !"],
  ["audio/zeze/hug_3.mp3", "Psst… tu es mon meilleur ami ! Cap sur la réussite ensemble !"],
  ["audio/zeze/hug_3_f.mp3", "Psst… tu es ma meilleure amie ! Cap sur la réussite ensemble !"],
  ["audio/zeze/hug_4.mp3", "Ma trompe fait un grand check avec toi ! Tu es génial !"],
  ["audio/zeze/hug_4_f.mp3", "Ma trompe fait un grand check avec toi ! Tu es géniale !"],
  ["audio/zeze/hug_done.mp3", "Câlin accepté ! Tu as assuré aujourd’hui, je veille sur tes étoiles !"],
  ["audio/zeze/coach_start.mp3", "Allez, on réussit cette série ensemble !"],
  ["audio/zeze/coach_ok.mp3", "Super série ! Continue sur cette lancée !"],
  ["audio/zeze/coach_retry.mp3", "Pas grave, on respire tranquillement et on essaie encore !"],
  ["audio/zeze/coach_streak.mp3", "Waouh, quelle série de bonnes réponses ! Tu es incroyable !"],
];

function extractDicteeJeuClips() {
  const html = fs.readFileSync(HTML_PATH, "utf8");
  const m = html.match(/const DICTEE_AUDIO_BANK=(\{[\s\S]*?\});/);
  if (!m) throw new Error("Bloc DICTEE_AUDIO_BANK introuvable dans cap-sixieme.html");
  const obj = Function("return " + m[1])();
  const out = [];
  for (const [cl, arr] of Object.entries(obj)) {
    arr.forEach((text, idx) => {
      out.push([`audio/dictee_jeu/${cl}_${idx}.mp3`, text]);
    });
  }
  return out;
}

function extractLectCm2Clips() {
  const html = fs.readFileSync(HTML_PATH, "utf8");
  const m = html.match(/const LECT=(\[[\s\S]*?\]);\r?\nfunction lect/);
  if (!m) throw new Error("Bloc LECT introuvable dans cap-sixieme.html");
  const groups = Function("return " + m[1])();
  const flat = groups.flat().filter((x) => x && x.x);
  return flat.map((item, idx) => [
    `audio/lect_cm2/${idx}.mp3`,
    `${item.t}.\n\n${item.x}`,
  ]);
}

function extractLectCeClips() {
  const html = fs.readFileSync(HTML_PATH, "utf8");
  const m = html.match(/const LECT_CE=(\[[\s\S]*?\]);/);
  if (!m) throw new Error("Bloc LECT_CE introuvable dans cap-sixieme.html");
  const arr = Function("return " + m[1])();
  return arr.map((item, idx) => [
    `audio/lect_ce/${idx}.mp3`,
    `${item.t}.\n\n${item.x}`,
  ]);
}

function extractRecitClips() {
  const html = fs.readFileSync(HTML_PATH, "utf8");
  const m = html.match(/const POEMES=(\[[\s\S]*?\n\]);/);
  if (!m) throw new Error("Bloc POEMES introuvable dans cap-sixieme.html");
  const arr = Function("return " + m[1])();
  return arr.map((p) => [
    `audio/recit/${p.id}.mp3`,
    `${p.t}.\n\n${p.txt}`,
  ]);
}

// 2. Extraction automatique des 36 dictées depuis cap-sixieme.html
function extractDictClips() {
  const html = fs.readFileSync(HTML_PATH, "utf8");
  const m = html.match(/const DICT=(\{[\s\S]*?\});\r?\nfunction dictQ/);
  if (!m) throw new Error("Bloc DICT introuvable dans cap-sixieme.html");
  const dictObj = Function("return " + m[1])();
  const out = [];
  for (const [lid, arr] of Object.entries(dictObj)) {
    arr.forEach((text, idx) => {
      out.push([`audio/dict/${lid}_${idx}.mp3`, text]);
    });
  }
  return out;
}

async function synthesize(text, voiceSettings) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(VOICE_ID)}?output_format=${OUTPUT_FORMAT}`;
  const body = JSON.stringify({
    text,
    model_id: MODEL_ID,
    voice_settings: voiceSettings,
  });
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "xi-api-key": API_KEY,
          "Content-Type": "application/json",
          Accept: "audio/mpeg",
        },
        body,
      });
      if (res.ok) {
        return Buffer.from(await res.arrayBuffer());
      }
      const errTxt = await res.text().catch(() => "");
      const err = new Error(`ElevenLabs HTTP ${res.status}: ${errTxt.slice(0, 200)}`);
      if ((res.status === 429 || res.status >= 500) && attempt < 3) {
        lastErr = err;
        await new Promise((r) => setTimeout(r, attempt * 1500));
        continue;
      }
      throw err;
    } catch (err) {
      lastErr = err;
      if (attempt < 3 && !/^ElevenLabs HTTP 4(?!29)/.test(err.message)) {
        await new Promise((r) => setTimeout(r, attempt * 1500));
        continue;
      }
      throw err;
    }
  }
  throw lastErr;
}

async function main() {
  const dictClips = extractDictClips();
  const jeuClips = extractDicteeJeuClips();
  const recitClips = extractRecitClips();
  const lectCeClips = extractLectCeClips();
  const lectCm2Clips = extractLectCm2Clips();
  let jobs = [];
  if (onlyArg === "zeze") jobs = ZEZE_CLIPS.map((c) => [...c, "zeze"]);
  else if (onlyArg === "dict") jobs = dictClips.map((c) => [...c, "dict"]);
  else if (onlyArg === "dictee_jeu") jobs = jeuClips.map((c) => [...c, "dict"]);
  else if (onlyArg === "recit") jobs = recitClips.map((c) => [...c, "recit"]);
  else if (onlyArg === "lect_ce") jobs = lectCeClips.map((c) => [...c, "recit"]);
  else if (onlyArg === "lect_cm2") jobs = lectCm2Clips.map((c) => [...c, "recit"]);
  else jobs = [...ZEZE_CLIPS.map((c) => [...c, "zeze"]), ...dictClips.map((c) => [...c, "dict"]), ...jeuClips.map((c) => [...c, "dict"]), ...recitClips.map((c) => [...c, "recit"]), ...lectCeClips.map((c) => [...c, "recit"]), ...lectCm2Clips.map((c) => [...c, "recit"])];

  const todo = jobs.filter(([rel]) => FORCE || !fs.existsSync(path.join(ROOT, rel)));
  const totalChars = todo.reduce((a, [, txt]) => a + txt.length, 0);

  console.log(`Mode: --only=${onlyArg} | Voice ID: ${VOICE_ID} | Total clips: ${jobs.length} | À générer: ${todo.length} | Caractères: ${totalChars}`);

  if (DRY_RUN) {
    todo.slice(0, 12).forEach(([rel, txt]) => console.log(`  - ${rel} (${txt.length} car.) : ${txt.slice(0, 70)}`));
    if (todo.length > 12) console.log(`  … et ${todo.length - 12} autres clips.`);
    console.log("\nDry-run terminé : aucun crédit ElevenLabs utilisé.");
    return;
  }

  if (!API_KEY || !VOICE_ID) {
    console.error("Erreur : définissez ELEVENLABS_API_KEY et ELEVENLABS_VOICE_ZEZE (ou ELEVENLABS_VOICE_ID) avant de lancer le script.");
    process.exit(1);
  }

  let ok = 0;
  for (const [rel, text, kind] of todo) {
    const dest = path.join(ROOT, rel);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    // Réglages adaptés : Zézé plus expressif, Dictées très posées et articulées
    const settings =
      kind === "zeze"
        ? { stability: 0.46, similarity_boost: 0.85, style: 0.38, use_speaker_boost: true }
        : kind === "recit"
          ? { stability: 0.56, similarity_boost: 0.86, style: 0.24, use_speaker_boost: true }
          : { stability: 0.66, similarity_boost: 0.88, style: 0.14, use_speaker_boost: true };

    process.stdout.write(`[${ok + 1}/${todo.length}] ${rel} ... `);
    const buf = await synthesize(text, settings);
    fs.writeFileSync(dest, buf);
    // Synchronise aussi dist/ si présent
    const distDest = path.join(ROOT, "dist", rel);
    if (fs.existsSync(path.join(ROOT, "dist"))) {
      fs.mkdirSync(path.dirname(distDest), { recursive: true });
      fs.writeFileSync(distDest, buf);
    }
    console.log(`OK (${(buf.length / 1024).toFixed(1)} Ko)`);
    ok++;
    await new Promise((r) => setTimeout(r, 350)); // pause douce anti-rate-limit
  }

  console.log(`\nTerminé ! ${ok} fichiers MP3 générés.`);
  console.log("Pensez ensuite à incrémenter STATIC_CACHE dans sw.js (ex. cap6-static-v2) puis déployer !");
}

main().catch((err) => {
  console.error("\nÉchec :", err.message);
  process.exit(1);
});
