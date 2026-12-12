#!/usr/bin/env node
/**
 * Cap Sixième — Générateur automatique de plans 3D cohérents (Gemini API · gemini-nano-banana-2.1)
 *
 * Utilise notre image de référence Merveille & Zézé (cine_zeze/hd_frames/ep01_maths_s1.jpg)
 * pour générer de nouveaux décors 3D 16:9 cohérents pour chaque scène d'un épisode :
 *   - cine_zeze/hd_frames/<epId>_<scId>.jpg  (HD pour gen_cine_clips_gemini.js)
 *   - images_cine/<epId>_<scId>.jpg          (prêt pour l'app hors-ligne)
 *
 * Usage PowerShell :
 *   node scripts/gen_cine_images_gemini.js ep05_maths_ops --dry-run
 *   node scripts/gen_cine_images_gemini.js ep05_maths_ops --scene=s1
 *   node scripts/gen_cine_images_gemini.js ep05_maths_ops
 */

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const EPISODES = JSON.parse(fs.readFileSync(path.join(ROOT, "cine_zeze", "episodes.json"), "utf8"));
const HD_DIR = path.join(ROOT, "cine_zeze", "hd_frames");
const IMG_DIR = path.join(ROOT, "images_cine");
const REF_IMG = path.join(HD_DIR, "ep01_maths_s1.jpg");

const args = process.argv.slice(2);
const epArg = args.find((a) => !a.startsWith("--")) || "ep05_maths_ops";
const DRY_RUN = args.includes("--dry-run");
const FORCE = args.includes("--force");
const sceneArg = (args.find((a) => a.startsWith("--scene=")) || "").split("=")[1] || "";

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
const MODEL = env.GEMINI_IMAGE_MODEL || process.env.GEMINI_IMAGE_MODEL || "gemini-nano-banana-2.1";

function extractImageBlock(data) {
  if (data?.output_image?.data) return data.output_image;
  if (Array.isArray(data?.steps)) {
    for (let i = data.steps.length - 1; i >= 0; i--) {
      const st = data.steps[i];
      if (st?.type === "model_output" && Array.isArray(st.content)) {
        for (let j = st.content.length - 1; j >= 0; j--) {
          const c = st.content[j];
          if (c?.type === "image" && c.data) return c;
        }
      }
    }
  }
  return null;
}

function buildImagePrompt(ep, sc) {
  const cleanDir = (sc.visualPrompt || "")
    .replace(/\b(Pixar|Disney)\b\/?/gi, "stylized ")
    .replace(/flapping ears/gi, "smiling warmly");
  return [
    `Using the attached reference image for exact character identity, create a new 16:9 widescreen stylized 3D animated children's film illustration.`,
    `Keep the exact same two characters: Merveille (10-year-old Ivorian girl, cornrow braids with orange-white-green beads, sky-blue short-sleeve uniform blouse, navy skirt) and Zézé (small grey African elephant calf standing solidly on all four feet, wearing an orange-white-green striped scarf).`,
    `New scene: ${cleanDir || ep.titre}.`,
    `Vibrant warm tropical sunlight, clean composition, NO text, NO letters, NO numbers, NO watermarks.`
  ].join(" ");
}

async function generateSceneImage(prompt, outHd, outWeb) {
  const input = [];
  if (fs.existsSync(REF_IMG)) {
    input.push({ type: "image", data: fs.readFileSync(REF_IMG).toString("base64"), mime_type: "image/jpeg" });
  }
  input.push({ type: "text", text: prompt });

  const res = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
    method: "POST",
    headers: {
      "x-goog-api-key": API_KEY,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ model: MODEL, input })
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(`Gemini Image API ${res.status}: ${JSON.stringify(data).slice(0, 300)}`);

  const img = extractImageBlock(data);
  if (!img || !img.data) throw new Error(`Aucune image retournée : ${JSON.stringify(data).slice(0, 300)}`);

  const buf = Buffer.from(img.data, "base64");
  fs.mkdirSync(path.dirname(outHd), { recursive: true });
  fs.mkdirSync(path.dirname(outWeb), { recursive: true });
  fs.writeFileSync(outHd, buf);
  fs.writeFileSync(outWeb, buf);
}

async function main() {
  const ep = EPISODES.find((e) => e.id === epArg);
  if (!ep) throw new Error(`Épisode introuvable : ${epArg}`);

  const scenes = ep.scenes.filter((s) => !sceneArg || s.id === sceneArg);
  const keyHint = API_KEY ? `...${API_KEY.slice(-4)}` : "aucune";
  console.log(`Ciné Zézé Images 3D (${MODEL}) — ${ep.id} (${scenes.length} scène(s)) | Clé : ${keyHint}`);

  for (const sc of scenes) {
    const outHd = path.join(HD_DIR, `${ep.id}_${sc.id}.jpg`);
    const outWeb = path.join(IMG_DIR, `${ep.id}_${sc.id}.jpg`);
    const prompt = buildImagePrompt(ep, sc);

    if (DRY_RUN) {
      console.log(`  [DRY] ${sc.id} -> ${path.relative(ROOT, outHd)}`);
      continue;
    }
    if (!API_KEY) throw new Error("Clé GEMINI_API_KEY manquante dans .env.gemini.");
    if (!FORCE && fs.existsSync(outHd)) {
      console.log(`  [SKIP] ${path.relative(ROOT, outHd)} existe déjà (--force pour régénérer).`);
      continue;
    }
    console.log(`  [GEN] ${sc.id} en cours…`);
    await generateSceneImage(prompt, outHd, outWeb);
    console.log(`  [OK]  ${path.relative(ROOT, outHd)} (${(fs.statSync(outHd).size / 1024).toFixed(0)} Ko)`);
  }
}

main().catch((err) => {
  console.error(err.message || err);
  process.exit(1);
});
