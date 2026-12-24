#!/usr/bin/env node
/**
 * Cap Sixième — Générateur automatique de clips 3D animés parlants (Gemini API · gemini-omni-1.2-flash)
 *
 * Anime les personnages Merveille & Zézé (gestes, expressions, synchronisation labiale + voix française)
 * à partir des images HD de référence (cine_zeze/hd_frames/) et des dialogues de cine_zeze/episodes.json.
 * Enregistre chaque clip animé dans : cine_zeze/clips/<epId>_<scId>.mp4
 *
 * Configuration (clé protégée par .gitignore via .env.*) :
 *   Créez un fichier .env.gemini à la racine avec :
 *     GEMINI_API_KEY=votre_cle_api_google_ai_studio
 *
 * Usage PowerShell :
 *   node scripts/gen_cine_clips_gemini.js ep01_maths --dry-run            # Aperçu des requêtes (gratuit)
 *   node scripts/gen_cine_clips_gemini.js ep05_maths_ops --scene=s1       # 1 scène en 360p (économique, ~0,023 $/s)
 *   node scripts/gen_cine_clips_gemini.js ep05_maths_ops --res=720p       # Qualité HD 720p (~0,07 $/s)
 *   node scripts/build_cine_mp4.js ep05_maths_ops --keep-clip-audio       # Assembler le MP4 final
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const EPISODES = JSON.parse(fs.readFileSync(path.join(ROOT, "cine_zeze", "episodes.json"), "utf8"));
const HD_DIR = path.join(ROOT, "cine_zeze", "hd_frames");
const IMG_DIR = path.join(ROOT, "images_cine");
const CLIPS_DIR = path.join(ROOT, "cine_zeze", "clips");

const args = process.argv.slice(2);
const epArg = args.find((a) => !a.startsWith("--")) || "ep01_maths";
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const sceneArg = (args.find((a) => a.startsWith("--scene=")) || "").split("=")[1] || "";
const fetchIdArg = (args.find((a) => a.startsWith("--fetch=")) || "").split("=")[1] || "";
const resArg = (args.find((a) => a.startsWith("--res=")) || "--res=360p").split("=")[1] || "360p";

function loadEnvGemini() {
  const out = {};
  for (const name of [".env.gemini", ".env"]) {
    const p = path.join(ROOT, name);
    if (!fs.existsSync(p)) continue;
    for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
      const t = line.trim();
      if (!t || t.startsWith("#")) continue;
      const eq = t.indexOf("=");
      if (eq > 0) out[t.slice(0, eq).trim()] = t.slice(eq + 1).trim().replace(/^["']|["']$/g, "");
    }
  }
  return out;
}

const env = loadEnvGemini();
const API_KEY = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || "";
const KEY_SRC = env.GEMINI_API_KEY ? ".env.gemini" : (process.env.GEMINI_API_KEY ? "env" : "manquante");
const MODEL = env.GEMINI_VIDEO_MODEL || process.env.GEMINI_VIDEO_MODEL || "gemini-omni-1.2-flash";

function pickImage(ep, scId) {
  const epId = ep.id;
  const list = [
    path.join(HD_DIR, `${epId}_${scId}.jpg`),
    path.join(IMG_DIR, `${epId}_${scId}.jpg`),
    path.join(HD_DIR, `${epId}.jpg`),
    path.join(IMG_DIR, `${epId}.jpg`),
    ep.image ? path.join(ROOT, ep.image.replace(/^\.\//, "")) : "",
  ].filter(Boolean);
  const f = list.find((p) => fs.existsSync(p));
  if (!f) throw new Error(`Image introuvable pour ${epId}_${scId}`);
  return f;
}

function estimateDurationSec(dialogue) {
  const sec = Math.round(dialogue.length / 13) + 3;
  return Math.max(7, Math.min(15, sec));
}

/**
 * Découpe automatiquement un long dialogue (> 185 caractères, soit > ~13 s) aux limites de phrases
 * en sous-segments (ex: s3a, s3b, s3c) pour rester sous le plafond de 15 s de Gemini
 * et garantir 100 % de synchronisation labiale sans aucune coupure de phrase.
 */
function splitDialogueParts(dialogue, maxChars = 150) {
  const txt = String(dialogue || "").trim();
  if (txt.length <= maxChars) return [txt];
  const sentences = txt.match(/[^.!?…]+[.!?…]+(?:\s+|$)|[^.!?…]+$/g) || [txt];
  const parts = [];
  let cur = "";
  // Une phrase trop longue (> maxChars) est recoupée aux virgules / deux-points / points-virgules.
  const pieces = [];
  for (const raw of sentences) {
    const t = raw.trim();
    if (t.length <= maxChars) { pieces.push(t); continue; }
    let acc = "";
    for (const c of t.split(/(?<=[,:;])\s+/)) {
      if (acc && acc.length + 1 + c.length > maxChars) { pieces.push(acc); acc = c; }
      else acc = acc ? `${acc} ${c}` : c;
    }
    if (acc) pieces.push(acc);
  }
  for (const raw of pieces) {
    const s = raw.trim();
    if (!s) continue;
    if (cur && (cur.length + 1 + s.length) > maxChars) {
      parts.push(cur);
      cur = s;
    } else {
      cur = cur ? `${cur} ${s}` : s;
    }
  }
  if (cur) parts.push(cur);
  return parts.length ? parts : [txt];
}

function buildAnimationPrompt(ep, sc, dialogueText) {
  const line = (dialogueText || sc.dialogue)
    .replace(/Félix Houphouët-Boigny/gi, "le père fondateur du pays")
    .replace(/la loi Houphouët-Boigny/gi, "une grande loi historique")
    .replace(/Marie Koré/gi, "les courageuses héroïnes");
  const who = sc.speaker === "Zézé"
    ? "Zézé the friendly small grey elephant calf (wearing the orange-white-green scarf) speaks cheerfully with gentle trunk gestures, blinking eyes, and clear lip-sync while Merveille listens and smiles warmly"
    : "Merveille the 10-year-old Ivorian girl (in sky-blue school uniform and beaded cornrows) speaks warmly to camera with expressive hand gestures, natural blinking, and clear lip-sync while Zézé the small grey elephant reacts playfully beside her";
  const cleanDir = (sc.visualPrompt || "")
    .replace(/\b(Pixar|Disney)\b\/?/gi, "stylized ")
    .replace(/with his ears flapping/gi, "smiling warmly")
    .replace(/flapping ears/gi, "smiling warmly");
  return [
    `Animate this exact stylized 3D cartoon illustration smoothly without changing the characters' faces, clothes, or background.`,
    `Action: ${who}.`,
    cleanDir ? `Scene direction: ${cleanDir}` : "",
    `Spoken dialogue in natural, warm, joyful French (West African / Ivorian friendly children's educational cartoon voice), spoken clearly and completely before the clip ends: "${line}"`,
    `Soft gentle tropical ambient sound, no garbled text overlay, smooth 24fps 3D animated film.`
  ].filter(Boolean).join(" ");
}

function extractVideoBlock(data) {
  if (data?.output_video?.data || data?.output_video?.uri) return data.output_video;
  if (Array.isArray(data?.steps)) {
    for (let i = data.steps.length - 1; i >= 0; i--) {
      const st = data.steps[i];
      if (st?.type === "model_output" && Array.isArray(st.content)) {
        for (let j = st.content.length - 1; j >= 0; j--) {
          const c = st.content[j];
          if (c?.type === "video" && (c.data || c.uri)) return c;
        }
      }
    }
  }
  if (Array.isArray(data?.outputs)) {
    const v = data.outputs.find((o) => o?.type === "video" && (o.data || o.uri));
    if (v) return v;
  }
  return null;
}

async function saveVideoBlock(block, outPath) {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  if (block.data) {
    fs.writeFileSync(outPath, Buffer.from(block.data, "base64"));
    return;
  }
  if (block.uri) {
    const sep = block.uri.includes("?") ? "&" : "?";
    const u = block.uri.includes("key=") ? block.uri : `${block.uri}${sep}key=${encodeURIComponent(API_KEY)}`;
    const r = await fetch(u);
    if (!r.ok) throw new Error(`Téléchargement vidéo échoué (${r.status})`);
    fs.writeFileSync(outPath, Buffer.from(await r.arrayBuffer()));
    return;
  }
  throw new Error("Bloc vidéo sans data ni uri.");
}

async function fetchExistingClip(interactionId, outPath) {
  const url = `https://generativelanguage.googleapis.com/v1beta/interactions/${encodeURIComponent(interactionId)}?key=${encodeURIComponent(API_KEY)}`;
  const res = await fetch(url);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gemini API GET ${res.status}: ${JSON.stringify(data).slice(0, 300)}`);
  const block = extractVideoBlock(data);
  if (!block) throw new Error(`Aucune vidéo trouvée dans l'interaction : ${JSON.stringify(data).slice(0, 300)}`);
  await saveVideoBlock(block, outPath);
}

async function generateClip(imgPath, prompt, durationSec, outPath) {
  const base64Image = fs.readFileSync(imgPath).toString("base64");
  const url = `https://generativelanguage.googleapis.com/v1beta/interactions?key=${encodeURIComponent(API_KEY)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: MODEL,
      input: [
        { type: "image", data: base64Image, mime_type: "image/jpeg" },
        { type: "text", text: prompt }
      ],
      response_format: {
        type: "video",
        duration: `${durationSec}s`,
        resolution: resArg
      }
    })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(`Gemini API ${res.status}: ${JSON.stringify(data).slice(0, 300)}`);
  }

  const block = extractVideoBlock(data);
  if (!block) {
    throw new Error(`Aucune donnée vidéo retournée par l'API : ${JSON.stringify(data).slice(0, 400)}`);
  }
  await saveVideoBlock(block, outPath);
}

async function main() {
  const ep = EPISODES.find((e) => e.id === epArg);
  if (!ep) throw new Error(`Épisode introuvable : ${epArg}`);

  const scenes = ep.scenes.filter((s) => !sceneArg || s.id === sceneArg);
  if (!scenes.length) throw new Error(`Scène introuvable : ${sceneArg}`);

  const keyHint = API_KEY ? `...${API_KEY.slice(-4)} (${KEY_SRC})` : "aucune";
  console.log(`Ciné Zézé IA (${MODEL}, ${resArg}) — ${ep.id} (${scenes.length} scène(s)) | Clé : ${keyHint}`);

  if (fetchIdArg) {
    const sc = scenes[0];
    const outPath = path.join(CLIPS_DIR, `${ep.id}_${sc.id}.mp4`);
    console.log(`  [FETCH] Récupération gratuite de la vidéo déjà générée (${fetchIdArg})…`);
    await fetchExistingClip(fetchIdArg, outPath);
    const kb = (fs.statSync(outPath).size / 1024).toFixed(0);
    console.log(`  [OK]  ${path.relative(ROOT, outPath)} (${kb} Ko)`);
    return;
  }

  for (const sc of scenes) {
    const imgPath = pickImage(ep, sc.id);
    const parts = splitDialogueParts(sc.dialogue);
    const suffixes = parts.length === 1 ? [""] : parts.map((_, idx) => String.fromCharCode(97 + idx)); // a, b, c...

    for (let pIdx = 0; pIdx < parts.length; pIdx++) {
      const partText = parts[pIdx];
      const partId = `${sc.id}${suffixes[pIdx]}`;
      const outPath = path.join(CLIPS_DIR, `${ep.id}_${partId}.mp4`);
      const dur = estimateDurationSec(partText);
      const prompt = buildAnimationPrompt(ep, sc, partText);

      if (DRY_RUN) {
        console.log(`  [DRY] ${partId} (${dur}s, ${partText.length} car.) <- ${path.basename(imgPath)} -> ${path.relative(ROOT, outPath)}`);
        console.log(`        Dialogue: ${partText}`);
        continue;
      }
      if (!API_KEY) {
        throw new Error("Clé GEMINI_API_KEY manquante. Créez .env.gemini avec GEMINI_API_KEY=... (voir Google AI Studio).");
      }
      if (!FORCE && fs.existsSync(outPath)) {
        console.log(`  [SKIP] ${path.relative(ROOT, outPath)} existe déjà (utilisez --force pour régénérer).`);
        continue;
      }

      console.log(`  [GEN] ${partId} (${dur}s) en cours… (peut prendre 30–90 s)`);
      await generateClip(imgPath, prompt, dur, outPath);
      const kb = (fs.statSync(outPath).size / 1024).toFixed(0);
      console.log(`  [OK]  ${path.relative(ROOT, outPath)} (${kb} Ko)`);
    }
  }

  if (!DRY_RUN) {
    console.log(`\nTerminé ! Assemblez maintenant la vidéo finale avec :`);
    console.log(`  node scripts/build_cine_mp4.js ${ep.id} --keep-clip-audio`);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
