#!/usr/bin/env node
/**
 * Cap Sixième — Assembleur automatique de vidéos MP4 pour Ciné Zézé (FFmpeg)
 *
 * Combine pour chaque scène (s1..s6) d'un épisode :
 *   - Le clip 3D animé s'il existe : cine_zeze/clips/<epId>_<scId>.mp4 (Veo / Kling / Runway / Hedra)
 *   - Sinon l'image 3D HD : cine_zeze/hd_frames/<epId>_<scId>.jpg (ou <epId>.jpg) avec zoom cinéma doux
 *   - La piste voix HD ElevenLabs : audio/cine/<epId>_<scId>.mp3
 *
 * Produit des MP4 universels (PC + Android + iOS, H.264 yuv420p + AAC + faststart) :
 *   - videos/cine/<epId>.mp4        (480p léger ~1.5–3 Mo pour Cap Sixième Web & Mobile)
 *
 * Usage PowerShell :
 *   node scripts/build_cine_mp4.js ep01_maths
 *   node scripts/build_cine_mp4.js ep01_maths --keep-clip-audio
 *   node scripts/build_cine_mp4.js --all
 */

const fs = require("fs");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const EPISODES = JSON.parse(fs.readFileSync(path.join(ROOT, "cine_zeze", "episodes.json"), "utf8"));
const CLIPS_DIR = path.join(ROOT, "cine_zeze", "clips");
const HD_DIR = path.join(ROOT, "cine_zeze", "hd_frames");
const IMG_DIR = path.join(ROOT, "images_cine");
const AUDIO_DIR = path.join(ROOT, "audio", "cine");
const OUT_DIR = path.join(ROOT, "videos", "cine");
const TMP_DIR = path.join(ROOT, "cine_zeze", ".tmp_build");

function findFfmpeg() {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) return process.env.FFMPEG_PATH;
  const r = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
  if (r.status === 0) return "ffmpeg";
  const py = spawnSync("python", ["-c", "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"], { encoding: "utf8" });
  if (py.status === 0 && py.stdout.trim() && fs.existsSync(py.stdout.trim())) return py.stdout.trim();
  throw new Error("FFmpeg introuvable. Installez FFmpeg ou imageio-ffmpeg.");
}

const FFMPEG = findFfmpeg();

function getDuration(filePath) {
  const res = spawnSync(FFMPEG, ["-i", filePath], { encoding: "utf8" });
  const txt = (res.stderr || "") + (res.stdout || "");
  const m = txt.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (!m) return 6;
  return parseInt(m[1], 10) * 3600 + parseInt(m[2], 10) * 60 + parseFloat(m[3]);
}

function pickImage(ep, scId) {
  const epId = ep.id;
  const candidates = [
    path.join(HD_DIR, `${epId}_${scId}.jpg`),
    path.join(IMG_DIR, `${epId}_${scId}.jpg`),
    path.join(HD_DIR, `${epId}.jpg`),
    path.join(IMG_DIR, `${epId}.jpg`),
    ep.image ? path.join(ROOT, ep.image.replace(/^\.\//, "")) : "",
  ].filter(Boolean);
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error(`Aucune image trouvée pour ${epId}_${scId}`);
  return found;
}

const KEEP_CLIP_AUDIO = process.argv.includes("--keep-clip-audio");
const VOICE_HD_FILTER = "highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=10:release=120,loudnorm=I=-16:TP=-1.5:LRA=11";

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
    const dur = getDuration(audioPath) + 0.55;
    const clipPath = path.join(CLIPS_DIR, `${ep.id}_${sc.id}.mp4`);
    const segOut = path.join(TMP_DIR, `${ep.id}_${sc.id}.mp4`);

    if (fs.existsSync(clipPath)) {
      if (KEEP_CLIP_AUDIO) {
        const clipDur = getDuration(clipPath);
        console.log(`  [${sc.id}] Clip 3D animé + voix HD masterisée (${clipDur.toFixed(1)}s)`);
        execFileSync(FFMPEG, [
          "-y", "-loglevel", "error",
          "-i", clipPath,
          "-vf", "scale=854:480:force_original_aspect_ratio=decrease,pad=854:480:(ow-iw)/2:(oh-ih)/2,fps=25,format=yuv420p",
          "-af", VOICE_HD_FILTER,
          "-c:v", "libx264", "-profile:v", "main", "-level", "3.1", "-preset", "fast", "-crf", "26",
          "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
          segOut
        ], { stdio: "inherit" });
      } else {
        console.log(`  [${sc.id}] Clip 3D animé + voix ElevenLabs HD (${dur.toFixed(1)}s)`);
        execFileSync(FFMPEG, [
          "-y", "-loglevel", "error",
          "-stream_loop", "-1",
          "-i", clipPath,
          "-i", audioPath,
          "-t", dur.toFixed(2),
          "-vf", "scale=854:480:force_original_aspect_ratio=decrease,pad=854:480:(ow-iw)/2:(oh-ih)/2,fps=25,format=yuv420p",
          "-af", VOICE_HD_FILTER,
          "-map", "0:v:0", "-map", "1:a:0",
          "-c:v", "libx264", "-profile:v", "main", "-level", "3.1", "-preset", "fast", "-crf", "26",
          "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
          segOut
        ], { stdio: "inherit" });
      }
    } else {
      const imgPath = pickImage(ep, sc.id);
      const frames = Math.max(25, Math.round(dur * 25));
      console.log(`  [${sc.id}] Image 3D (${path.basename(imgPath)}) + zoom doux + voix HD (${dur.toFixed(1)}s)`);
      execFileSync(FFMPEG, [
        "-y", "-loglevel", "error",
        "-loop", "1",
        "-i", imgPath,
        "-i", audioPath,
        "-t", dur.toFixed(2),
        "-vf", `scale=1024:-2,zoompan=z='min(zoom+0.00045,1.07)':d=${frames}:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=854x480:fps=25,format=yuv420p`,
        "-af", VOICE_HD_FILTER,
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "libx264", "-profile:v", "main", "-level", "3.1", "-preset", "fast", "-crf", "26",
        "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
        segOut
      ], { stdio: "inherit" });
    }
    segFiles.push(segOut);
  }

  const listPath = path.join(TMP_DIR, `${ep.id}_concat.txt`);
  fs.writeFileSync(listPath, segFiles.map((f) => `file '${f.replace(/\\/g, "/")}'`).join("\n"), "utf8");

  const mobileOut = path.join(OUT_DIR, `${ep.id}.mp4`);
  execFileSync(FFMPEG, [
    "-y", "-loglevel", "error",
    "-f", "concat", "-safe", "0", "-i", listPath,
    "-c", "copy", "-movflags", "+faststart",
    mobileOut
  ], { stdio: "inherit" });

  const kb = (fs.statSync(mobileOut).size / 1024).toFixed(0);
  console.log(`  OK : videos/cine/${ep.id}.mp4 (${kb} Ko)`);
}

function main() {
  const arg = process.argv[2];
  if (!arg) {
    console.log("Usage : node scripts/build_cine_mp4.js ep01_maths   (ou --all)");
    process.exit(0);
  }
  const targets = arg === "--all" ? EPISODES : EPISODES.filter((e) => e.id === arg);
  if (!targets.length) throw new Error(`Épisode introuvable : ${arg}`);
  for (const ep of targets) buildEpisode(ep);
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}

main();
