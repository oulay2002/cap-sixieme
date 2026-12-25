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
 *   node scripts/build_cine_mp4.js ep04_edhc --keep-clip-audio --voix-hd=s3,s6
 *     → garde la voix des clips Veo (synchro labiale) SAUF pour s3 et s6, où l'on met la voix
 *       ElevenLabs complète (audio/cine/…mp3) sous le clip. À utiliser quand Veo a coupé la réplique.
 *
 * Carte « À retenir » : si cine_zeze/cartes_retenir/<epId>.jpg existe, elle est ajoutée à la fin
 * (10 s, en fondu sur la dernière image). --sans-carte pour ne pas l'ajouter.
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
const VOIX_HD = ((process.argv.find((a) => a.startsWith("--voix-hd=")) || "").split("=")[1] || "").split(",").filter(Boolean);
const SANS_CARTE = process.argv.includes("--sans-carte");
const ZOOM_SCHEMA_MAP = {
  ep01_maths:             { x: 0.35, y: 0.88, z: 1.65 },
  ep02_eveil:             { x: 0.55, y: 0.25, z: 1.55 },
  ep03_francais:          { x: 0.28, y: 0.35, z: 1.60 },
  ep04_edhc:              { x: 0.55, y: 0.68, z: 1.65 },
  ep05_maths_ops:         { x: 0.58, y: 0.85, z: 1.65 },
  ep06_eveil_ci:          { x: 0.50, y: 0.35, z: 1.55 },
  ep07_fr_temps:          { x: 0.48, y: 0.85, z: 1.70 },
  ep08_edhc_droits:       { x: 0.45, y: 0.45, z: 1.50 },
  ep09_eveil_digestion:   { x: 0.96, y: 0.42, z: 1.90 },
  ep10_eveil_respiration: { x: 0.92, y: 0.38, z: 1.90 },
  ep11_eveil_circulation: { x: 0.92, y: 0.42, z: 1.90 },
  ep12_fr_accords:        { x: 0.50, y: 0.42, z: 1.60 },
  ep13_maths_perim_aires: { x: 0.50, y: 0.42, z: 1.60 },
  ep14_maths_conversions: { x: 0.36, y: 0.68, z: 1.65 },
  ep15_fr_conjugaison:    { x: 0.92, y: 0.42, z: 1.85 },
  ep16_hist_independance: { x: 0.92, y: 0.42, z: 1.85 },
  ep17_geo_economie_ci:   { x: 0.92, y: 0.42, z: 1.85 },
  ep18_edhc_impots_instit:{ x: 0.92, y: 0.42, z: 1.85 },
};
const SANS_ZOOM = process.argv.includes("--sans-zoom");
const CARTES_DIR = path.join(ROOT, "cine_zeze", "cartes_retenir");
const CARTE_S = 10;
const VOICE_HD_FILTER = "highpass=f=80,acompressor=threshold=-18dB:ratio=2.5:attack=10:release=120,alimiter=limit=0.92,aresample=48000:async=1:first_pts=0";

function buildVideoFilter(epId, scId, durSec) {
  const base = "scale=854:480:force_original_aspect_ratio=decrease,pad=854:480:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=25,format=yuv420p,setpts=PTS-STARTPTS";
  const cfg = ZOOM_SCHEMA_MAP[epId];
  if (scId === "s3" && cfg && !SANS_ZOOM) {
    const totalFrames = Math.max(120, Math.round(durSec * 25));
    const inStart = Math.min(45, Math.round(totalFrames * 0.15));
    const inEnd = inStart + 35;
    const outStart = Math.max(inEnd + 20, totalFrames - 50);
    const outEnd = Math.max(outStart + 25, totalFrames - 12);
    const dz = (cfg.z - 1).toFixed(2);
    const zMax = cfg.z.toFixed(2);
    return `fps=25,scale=1280:720:force_original_aspect_ratio=decrease,pad=1280:720:(ow-iw)/2:(oh-ih)/2,zoompan=z='if(lt(in,${inStart}),1,if(lt(in,${inEnd}),1+${dz}*(in-${inStart})/${inEnd - inStart},if(lt(in,${outStart}),${zMax},if(lt(in,${outEnd}),${zMax}-${dz}*(in-${outStart})/${outEnd - outStart},1))))':x='(iw-iw/zoom)*${cfg.x}':y='(ih-ih/zoom)*${cfg.y}':d=1:s=854x480:fps=25,setsar=1,format=yuv420p,setpts=PTS-STARTPTS`;
  }
  return base;
}

// Image fixe : mouvement de caméra continu sur TOUTE la durée de la scène (pas de plateau figé).
// s3 (schéma au chevalet) : on s'approche du chevalet, on y reste en dérivant lentement, puis on recule.
// Autres scènes : zoom avant ou arrière lent en alternance, avec un léger travelling latéral.
function buildImageFilter(epId, scId, durSec) {
  const N = Math.max(25, Math.round(durSec * 25));
  const pre = "scale=1708:-2,setsar=1";
  const post = ":d=1:s=854x480:fps=25,setsar=1,format=yuv420p";
  const cfg = ZOOM_SCHEMA_MAP[epId];
  if (scId === "s3" && cfg && !SANS_ZOOM) {
    const zt = Math.min(cfg.z, 1.6).toFixed(3);
    const a = Math.round(N * 0.12), b = Math.round(N * 0.88);
    const z = `if(lt(on,${a}),1+(${zt}-1)*on/${a},if(lt(on,${b}),${zt}+0.10*(on-${a})/${b - a},${zt}+0.10-(${zt}-0.90)*(on-${b})/${N - b}))`;
    return `${pre},zoompan=z='${z}':x='(iw-iw/zoom)*${cfg.x}':y='(ih-ih/zoom)*${cfg.y}'${post}`;
  }
  const k = parseInt(String(scId).replace(/\D/g, ""), 10) || 1;
  const zin = k % 2 === 1;
  const z = zin ? `1+0.14*on/${N}` : `1.14-0.14*on/${N}`;
  const x0 = k % 3 === 0 ? 0.35 : k % 3 === 1 ? 0.5 : 0.62;
  const x1 = k % 3 === 0 ? 0.6 : k % 3 === 1 ? 0.5 : 0.38;
  return `${pre},zoompan=z='${z}':x='(iw-iw/zoom)*(${x0}+(${x1 - x0})*on/${N})':y='(ih-ih/zoom)*0.45'${post}`;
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
    const dur = getDuration(audioPath) + 0.55;
    const clipPath = path.join(CLIPS_DIR, `${ep.id}_${sc.id}.mp4`);
    const subClips = ["a", "b", "c", "d", "e", "f", "g", "h"]
      .map((s) => path.join(CLIPS_DIR, `${ep.id}_${sc.id}${s}.mp4`))
      .filter((p) => fs.existsSync(p));
    const segOut = path.join(TMP_DIR, `${ep.id}_${sc.id}.mp4`);

    if (subClips.length > 0 && KEEP_CLIP_AUDIO && !VOIX_HD.includes(sc.id)) {
      for (let idx = 0; idx < subClips.length; idx++) {
        const subPath = subClips[idx];
        const subOut = path.join(TMP_DIR, `${ep.id}_${sc.id}${String.fromCharCode(97 + idx)}.mp4`);
        const subDur = getDuration(subPath);
        const vf = buildVideoFilter(ep.id, sc.id, subDur);
        console.log(`  [${sc.id}${String.fromCharCode(97 + idx)}] Clip 3D animé découpé + synchro labiale (${subDur.toFixed(1)}s)${vf.includes("zoompan") ? " [gros plan]" : ""}`);
        execFileSync(FFMPEG, [
          "-y", "-loglevel", "error",
          "-i", subPath,
          "-vf", vf,
          "-af", `${VOICE_HD_FILTER},asetpts=PTS-STARTPTS`,
          "-shortest",
          "-c:v", "libx264", "-profile:v", "main", "-level", "3.1", "-preset", "fast", "-crf", "26",
          "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
          "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
          subOut
        ], { stdio: "inherit" });
        segFiles.push(subOut);
      }
      continue;
    }

    if (fs.existsSync(clipPath)) {
      if (KEEP_CLIP_AUDIO && !VOIX_HD.includes(sc.id)) {
        const clipDur = getDuration(clipPath);
        const vf = buildVideoFilter(ep.id, sc.id, clipDur);
        console.log(`  [${sc.id}] Clip 3D animé + voix HD masterisée (${clipDur.toFixed(1)}s)${vf.includes("zoompan") ? " [gros plan schéma]" : ""}`);
        execFileSync(FFMPEG, [
          "-y", "-loglevel", "error",
          "-i", clipPath,
          "-vf", vf,
          "-af", `${VOICE_HD_FILTER},asetpts=PTS-STARTPTS`,
          "-shortest",
          "-c:v", "libx264", "-profile:v", "main", "-level", "3.1", "-preset", "fast", "-crf", "26",
          "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
          "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
          segOut
        ], { stdio: "inherit" });
      } else {
        const vf = buildVideoFilter(ep.id, sc.id, dur);
        console.log(`  [${sc.id}] Clip 3D animé + voix ElevenLabs HD (${dur.toFixed(1)}s)${vf.includes("zoompan") ? " [gros plan schéma]" : ""}`);
        execFileSync(FFMPEG, [
          "-y", "-loglevel", "error",
          "-stream_loop", "-1",
          "-i", clipPath,
          "-i", audioPath,
          "-t", dur.toFixed(2),
          "-vf", vf,
          "-af", `${VOICE_HD_FILTER},asetpts=PTS-STARTPTS`,
          "-map", "0:v:0", "-map", "1:a:0",
          "-c:v", "libx264", "-profile:v", "main", "-level", "3.1", "-preset", "fast", "-crf", "26",
          "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
          "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
          segOut
        ], { stdio: "inherit" });
      }
    } else {
      const imgPath = pickImage(ep, sc.id);
      const frames = Math.max(25, Math.round(dur * 25));
      console.log(`  [${sc.id}] Image 3D (${path.basename(imgPath)}) + mouvement de caméra continu + voix HD (${dur.toFixed(1)}s)`);
      execFileSync(FFMPEG, [
        "-y", "-loglevel", "error",
        "-loop", "1", "-framerate", "25",
        "-i", imgPath,
        "-i", audioPath,
        "-t", dur.toFixed(2),
        "-vf", buildImageFilter(ep.id, sc.id, dur),
        "-af", VOICE_HD_FILTER,
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "libx264", "-profile:v", "main", "-level", "3.1", "-preset", "fast", "-crf", "26",
        "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
        "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
        segOut
      ], { stdio: "inherit" });
    }
    segFiles.push(segOut);
  }

  const cartePath = path.join(CARTES_DIR, `${ep.id}.jpg`);
  if (!SANS_CARTE && fs.existsSync(cartePath)) {
    const lastPng = path.join(TMP_DIR, `${ep.id}_last.png`);
    const carteOut = path.join(TMP_DIR, `${ep.id}_carte.mp4`);
    console.log(`  [carte] « À retenir » (${CARTE_S}s)`);
    execFileSync(FFMPEG, ["-y", "-loglevel", "error", "-sseof", "-0.3", "-i", segFiles[segFiles.length - 1], "-update", "1", "-q:v", "2", lastPng], { stdio: "inherit" });
    execFileSync(FFMPEG, [
      "-y", "-loglevel", "error",
      "-loop", "1", "-i", lastPng,
      "-loop", "1", "-i", cartePath,
      "-f", "lavfi", "-i", "anullsrc=r=48000:cl=stereo",
      "-filter_complex", `[0:v]scale=854:480,setsar=1[b];[1:v]scale=854:480,format=rgba,fade=t=in:st=0:d=0.7:alpha=1[c];[b][c]overlay=0:0,fade=t=out:st=${CARTE_S - 0.6}:d=0.6,fps=25,format=yuv420p[v]`,
      "-map", "[v]", "-map", "2:a", "-t", String(CARTE_S),
      "-c:v", "libx264", "-profile:v", "main", "-level", "3.1", "-preset", "fast", "-crf", "26",
      "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
      "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
      carteOut
    ], { stdio: "inherit" });
    segFiles.push(carteOut);
  }

  const mobileOut = path.join(OUT_DIR, `${ep.id}.mp4`);
  const concatInputs = [];
  const filterParts = [];
  for (let i = 0; i < segFiles.length; i++) {
    concatInputs.push("-i", segFiles[i]);
    filterParts.push(`[${i}:v]scale=854:480,setsar=1,fps=25,format=yuv420p,setpts=PTS-STARTPTS[v${i}];[${i}:a]aresample=48000:async=1:first_pts=0,asetpts=PTS-STARTPTS[a${i}]`);
  }
  const concatStreamList = segFiles.map((_, i) => `[v${i}][a${i}]`).join("");
  const filterComplex = `${filterParts.join(";")};${concatStreamList}concat=n=${segFiles.length}:v=1:a=1[vout][aout]`;

  execFileSync(FFMPEG, [
    "-y", "-loglevel", "error",
    ...concatInputs,
    "-filter_complex", filterComplex,
    "-map", "[vout]", "-map", "[aout]",
    "-c:v", "libx264", "-profile:v", "main", "-level", "3.1", "-preset", "fast", "-crf", "25",
    "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
    "-c:a", "aac", "-b:a", "128k", "-ar", "48000", "-ac", "2",
    "-movflags", "+faststart",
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
