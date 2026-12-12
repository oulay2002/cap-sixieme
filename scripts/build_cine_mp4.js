#!/usr/bin/env node
/**
 * Cap Sixième — Assembleur automatique de vidéos MP4 pour Ciné Zézé (FFmpeg)
 *
 * Combine pour chaque scène (s1..s6) d'un épisode :
 *   - Le clip 3D animé s'il existe : cine_zeze/clips/<epId>_<scId>.mp4 (Veo / Kling / Runway / Hedra)
 *   - Sinon l'image 3D HD : cine_zeze/hd_frames/<epId>_<scId>.jpg (ou <epId>.jpg) avec zoom cinéma doux
 *   - La piste voix HD ElevenLabs : audio/cine/<epId>_<scId>.mp3
 *
 * Produit :
 *   - videos/cine/<epId>_1080p.mp4  (HD pour YouTube / TikTok / WhatsApp)
 *   - videos/cine/<epId>.mp4        (480p léger ~3-5 Mo pour le bouton "Vidéo MP4" de Cap Sixième)
 *
 * Usage PowerShell :
 *   node scripts/build_cine_mp4.js ep01_maths
 *   node scripts/build_cine_mp4.js --all
 */

const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const EPISODES = JSON.parse(fs.readFileSync(path.join(ROOT, "cine_zeze", "episodes.json"), "utf8"));
const CLIPS_DIR = path.join(ROOT, "cine_zeze", "clips");
const HD_DIR = path.join(ROOT, "cine_zeze", "hd_frames");
const IMG_DIR = path.join(ROOT, "images_cine");
const AUDIO_DIR = path.join(ROOT, "audio", "cine");
const OUT_DIR = path.join(ROOT, "videos", "cine");
const TMP_DIR = path.join(ROOT, "cine_zeze", ".tmp_build");

function checkFfmpeg() {
  try {
    execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
    execFileSync("ffprobe", ["-version"], { stdio: "ignore" });
  } catch (e) {
    throw new Error("FFmpeg/FFprobe introuvable dans PATH. Installez FFmpeg (ex: winget install Gyan.FFmpeg) puis relancez.");
  }
}

function getDuration(filePath) {
  const out = execFileSync("ffprobe", [
    "-v", "error",
    "-show_entries", "format=duration",
    "-of", "default=noprint_wrappers=1:nokey=1",
    filePath
  ], { encoding: "utf8" }).trim();
  const d = parseFloat(out);
  return Number.isFinite(d) && d > 0 ? d : 6;
}

function pickImage(epId, scId) {
  const candidates = [
    path.join(HD_DIR, `${epId}_${scId}.jpg`),
    path.join(IMG_DIR, `${epId}_${scId}.jpg`),
    path.join(HD_DIR, `${epId}.jpg`),
    path.join(IMG_DIR, `${epId}.jpg`),
  ];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error(`Aucune image trouvée pour ${epId}_${scId}`);
  return found;
}

function buildEpisode(ep) {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.mkdirSync(TMP_DIR, { recursive: true });
  const segFiles = [];

  console.log(`\n=== Assemblage ${ep.id} — ${ep.titre} ===`);
  for (const sc of ep.scenes) {
    const audioPath = path.join(AUDIO_DIR, `${ep.id}_${sc.id}.mp3`);
    if (!fs.existsSync(audioPath)) {
      throw new Error(`Audio manquant : ${audioPath}. Lancez d'abord : node scripts/gen_cine_voix.js --force`);
    }
    const dur = getDuration(audioPath) + 0.6; // légère respiration entre scènes
    const clipPath = path.join(CLIPS_DIR, `${ep.id}_${sc.id}.mp4`);
    const segOut = path.join(TMP_DIR, `${ep.id}_${sc.id}.mp4`);

    if (fs.existsSync(clipPath)) {
      console.log(`  [${sc.id}] Clip 3D animé + voix (${dur.toFixed(1)}s)`);
      execFileSync("ffmpeg", [
        "-y",
        "-stream_loop", "-1",
        "-i", clipPath,
        "-i", audioPath,
        "-t", dur.toFixed(2),
        "-vf", "scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,fps=25,format=yuv420p",
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "medium", "-crf", "22",
        "-c:a", "aac", "-b:a", "96k", "-ar", "44100", "-ac", "2",
        "-shortest",
        segOut
      ], { stdio: "inherit" });
    } else {
      const imgPath = pickImage(ep.id, sc.id);
      const frames = Math.max(25, Math.round(dur * 25));
      console.log(`  [${sc.id}] Image 3D (${path.basename(imgPath)}) + zoom doux + voix (${dur.toFixed(1)}s)`);
      execFileSync("ffmpeg", [
        "-y",
        "-loop", "1",
        "-i", imgPath,
        "-i", audioPath,
        "-t", dur.toFixed(2),
        "-vf", `scale=1600:-2,zoompan=z='min(zoom+0.0005,1.08)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=1280x720:fps=25,format=yuv420p`,
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "medium", "-crf", "22",
        "-c:a", "aac", "-b:a", "96k", "-ar", "44100", "-ac", "2",
        segOut
      ], { stdio: "inherit" });
    }
    segFiles.push(segOut);
  }

  const listPath = path.join(TMP_DIR, `${ep.id}_concat.txt`);
  fs.writeFileSync(listPath, segFiles.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"), "utf8");

  const hdOut = path.join(OUT_DIR, `${ep.id}_1080p.mp4`);
  const mobileOut = path.join(OUT_DIR, `${ep.id}.mp4`);

  console.log(`  → Fusion HD : ${path.relative(ROOT, hdOut)}`);
  execFileSync("ffmpeg", [
    "-y", "-f", "concat", "-safe", "0", "-i", listPath,
    "-c", "copy", "-movflags", "+faststart",
    hdOut
  ], { stdio: "inherit" });

  console.log(`  → Compression 480p mobile (Cap Sixième) : ${path.relative(ROOT, mobileOut)}`);
  execFileSync("ffmpeg", [
    "-y", "-i", hdOut,
    "-vf", "scale=854:480:force_original_aspect_ratio=decrease,pad=854:480:(ow-iw)/2:(oh-ih)/2",
    "-c:v", "libx264", "-crf", "28", "-preset", "medium",
    "-c:a", "aac", "-b:a", "64k", "-movflags", "+faststart",
    mobileOut
  ], { stdio: "inherit" });

  const kb = (fs.statSync(mobileOut).size / 1024).toFixed(0);
  console.log(`OK : ${ep.id}.mp4 prêt (${kb} Ko) !`);
}

function main() {
  checkFfmpeg();
  const arg = process.argv[2];
  if (!arg) {
    console.log("Usage : node scripts/build_cine_mp4.js ep01_maths   (ou --all)");
    process.exit(0);
  }
  const targets = arg === "--all" ? EPISODES : EPISODES.filter((e) => e.id === arg);
  if (!targets.length) throw new Error(`Épisode introuvable : ${arg}`);
  for (const ep of targets) buildEpisode(ep);
}

main();
