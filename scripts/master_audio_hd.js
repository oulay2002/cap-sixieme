#!/usr/bin/env node
/**
 * Cap Sixième — Mastering HD des pistes audio MP3 (FFmpeg)
 * Applique un traitement voix broadcast (filtre passe-haut 80 Hz + compression douce +
 * normalisation -16 LUFS + encodage MP3 96k/128k) pour une voix claire et équilibrée sur mobile.
 *
 * Usage PowerShell :
 *   node scripts/master_audio_hd.js audio/cine
 *   node scripts/master_audio_hd.js audio/zeze
 */
const fs = require("fs");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const FILTER = "highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=10:release=120,loudnorm=I=-16:TP=-1.5:LRA=11";

function findFfmpeg() {
  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) return process.env.FFMPEG_PATH;
  const r = spawnSync("ffmpeg", ["-version"], { stdio: "ignore" });
  if (r.status === 0) return "ffmpeg";
  const py = spawnSync("python", ["-c", "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())"], { encoding: "utf8" });
  if (py.status === 0 && py.stdout.trim() && fs.existsSync(py.stdout.trim())) return py.stdout.trim();
  throw new Error("FFmpeg introuvable.");
}

const FFMPEG = findFfmpeg();
const targets = process.argv.slice(2);
if (!targets.length) {
  console.log("Usage : node scripts/master_audio_hd.js audio/cine [audio/zeze ...]");
  process.exit(0);
}

let count = 0;
for (const rel of targets) {
  const dir = path.join(ROOT, rel);
  if (!fs.existsSync(dir)) continue;
  const files = fs.readdirSync(dir).filter((f) => f.endsWith(".mp3"));
  console.log(`Mastering HD (${rel}) : ${files.length} fichier(s)…`);
  for (const f of files) {
    const full = path.join(dir, f);
    const tmp = full + ".tmp.mp3";
    execFileSync(FFMPEG, [
      "-y", "-loglevel", "error",
      "-i", full,
      "-af", FILTER,
      "-c:a", "libmp3lame", "-b:a", "96k", "-ar", "44100",
      tmp
    ], { stdio: "inherit" });
    fs.renameSync(tmp, full);
    count++;
  }
}
console.log(`Mastering HD terminé : ${count} fichier(s) MP3 optimisé(s).`);
