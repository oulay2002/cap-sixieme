"use strict";
/**
 * Cap Sixième — /api/voix?t=<phrase>
 * Lit une phrase avec la voix de Zézé (ElevenLabs).
 *  1. Si la phrase a déjà été créée, elle est relue depuis Vercel Blob (aucun caractère consommé).
 *  2. Sinon, elle est créée une seule fois (dans la limite mensuelle VOIX_MONTH_CAP), gardée pour tous les enfants.
 *  3. Quota atteint ou service en panne : réponse 429/503, l'application reprend la voix du téléphone.
 *  Protections (critique 45 C6) : phrase de 200 caractères au plus, qui ressemble à du français d'école ;
 *  au plus VOIX_IP_HOUR (40) créations par heure et par adresse IP (les phrases déjà gardées sont servies sans compter) ;
 *  en-tête x-cap6-voix-seul: 1 → on sert seulement une phrase déjà créée (404 « absente » sinon), sans rien créer.
 * La réponse est mise en cache par le CDN (même phrase = même adresse).
 */
const crypto = require("crypto");

const MODEL = "eleven_multilingual_v2";
const FORMAT = "mp3_22050_32"; // 32 kb/s mono : léger pour les forfaits mobiles
const MAX_LEN = 200;
const ALLOWED = /^[0-9A-Za-zÀ-ÖØ-öø-ÿŒœÆæ’'‘«»“”"\s.,;:!?…()\-–—\/%+=×÷°€]+$/u;

function norm(t) {
  return String(t || "").normalize("NFC").replace(/[\u00A0\u202F]/g, " ").replace(/\s+/g, " ").trim();
}

/* ressemble à une phrase d'école en français (pas d'adresse, pas de suite de lettres, pas de gros mots) */
const MOTS_FR = /(^|[\s'’(«"])(le|la|les|l|de|des|du|d|un|une|et|est|a|as|ai|ont|sont|suis|es|à|au|aux|en|il|elle|ils|elles|on|que|qui|qu|ne|pas|pour|dans|sur|avec|par|tu|je|j|nous|vous|ce|cette|ces|c|son|sa|ses|ton|ta|tes|mon|ma|mes|combien|quel|quelle|quels|quelles|fait|font|plus|moins|fois|égale|bravo|oui|non|très|bien|s|se|y|ou|où|mais|comme|quand)(?=$|[\s'’.,;:!?…)»"])/i;
const GROS = /(^|[^a-zà-ÿ])(merde|putain|put1|connard|connasse|conne|salope|salaud|encul|pute|nique|niquer|ntm|fdp|bite|couille|chier|bordel|pédé|pd|tapette|nègre|negro|bâtard|batard|enfoiré|crève|suicide|tuer|sexe|porno|drogue|con)(?=$|[^a-zà-ÿ])/i;
function scolaire(t) {
  if (GROS.test(t)) return false;
  if (/(https?|www\.|\.com|\.ci\b|\.fr\b)/i.test(t)) return false;
  if (/([A-Za-zÀ-ÿ])\1{3,}/.test(t)) return false; // « aaaa »
  const mots = t.split(/[\s'’\-–—\/]+/).filter((w) => /[A-Za-zÀ-ÿ0-9]/.test(w));
  if (mots.some((w) => w.replace(/[^A-Za-zÀ-ÿ]/g, "").length > 25)) return false;
  const lettres = (t.match(/[A-Za-zÀ-ÿŒœÆæ]/g) || []).length, chiffres = (t.match(/\d/g) || []).length;
  if (lettres < 2 || chiffres > lettres) return false;
  if (mots.length >= 4 && !MOTS_FR.test(t)) return false; // une phrase de 4 mots ou plus a au moins un petit mot français
  return true;
}

/* limite par adresse IP : en mémoire (instance chaude) et dans Blob (toutes les instances), seulement pour les créations */
const IP_MEM = new Map();
function ipOf(req) {
  const h = (req && req.headers) || {};
  return String(h["x-real-ip"] || String(h["x-forwarded-for"] || "").split(",")[0] || "").trim() || "?";
}
function ipCapOf(env) {
  const n = parseInt(env.VOIX_IP_HOUR || "", 10);
  return Number.isFinite(n) && n >= 0 ? n : 40;
}

function capOf(env) {
  const n = parseInt(env.VOIX_MONTH_CAP || "", 10);
  return Number.isFinite(n) && n >= 0 ? n : 12000;
}

async function readText(stream) {
  return Buffer.from(await new Response(stream).arrayBuffer());
}

function fail(res, code, error) {
  res.statusCode = code;
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify({ error }));
}

function sendMp3(res, buf, method) {
  res.statusCode = 200;
  res.setHeader("Content-Type", "audio/mpeg");
  res.setHeader("Content-Length", String(buf.length));
  res.setHeader("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable");
  res.end(method === "HEAD" ? undefined : buf);
}

module.exports = async (req, res) => {
  const method = String((req && req.method) || "GET").toUpperCase();
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (method !== "GET" && method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return fail(res, 405, "method");
  }
  const env = process.env;
  const API_KEY = String(env.ELEVENLABS_API_KEY || "").trim();
  const VOICE = String(env.ELEVENLABS_VOICE_ZEZE || "").trim();
  if (!API_KEY || !VOICE || !env.BLOB_READ_WRITE_TOKEN) return fail(res, 503, "not_configured");
  // seulement depuis l’application (fetch avec cet en-tête), pas depuis un lecteur audio ou un site extérieur
  if (String((req.headers && req.headers["x-cap6-voix"]) || "") !== "1") return fail(res, 403, "app");

  let t = "";
  try {
    t = norm(new URL(req.url, "http://local").searchParams.get("t"));
  } catch (e) {
    t = "";
  }
  if (!t || t.length > MAX_LEN || !ALLOWED.test(t) || !/[A-Za-zÀ-ÿ0-9]/.test(t)) return fail(res, 400, "text");
  // depuis une autre adresse que l'application : refusé (le navigateur indique l'origine)
  const site = String((req.headers && req.headers["sec-fetch-site"]) || "");
  if (site && site !== "same-origin" && site !== "none") return fail(res, 403, "origin");

  const { get, put } = require("@vercel/blob");
  const key = crypto.createHash("sha256").update(VOICE + "|" + MODEL + "|" + FORMAT + "|" + t).digest("hex").slice(0, 32);
  const path = `voix/${key.slice(0, 2)}/${key}.mp3`;

  // 1. Déjà créée ?
  try {
    const g = await get(path, { access: "private" });
    if (g && g.statusCode === 200 && g.stream) return sendMp3(res, await readText(g.stream), method);
  } catch (e) {
    /* absente : on continue */
  }
  if (method === "HEAD") return fail(res, 404, "absent");
  // l'application demande seulement les phrases existantes (après une limite) : rien n'est créé
  if (String((req.headers && req.headers["x-cap6-voix-seul"]) || "") === "1") return fail(res, 404, "absente");
  if (!scolaire(t)) return fail(res, 403, "texte");

  // 1 bis. Limite par adresse IP (créations seulement)
  const hour = new Date().toISOString().slice(0, 13);
  const ipKey = crypto.createHash("sha256").update(hour + "|" + VOICE + "|" + ipOf(req)).digest("hex").slice(0, 24);
  const ipCap = ipCapOf(env);
  const ipPath = `voix/_ip/${hour}/${ipKey}.json`;
  let ipN = 0;
  {
    const m = IP_MEM.get(ipKey);
    if (m) ipN = m;
    try {
      const g = await get(ipPath, { access: "private", useCache: false });
      if (g && g.statusCode === 200 && g.stream) ipN = Math.max(ipN, parseInt((await readText(g.stream)).toString("utf8"), 10) || 0);
    } catch (e) {
      /* pas encore de compteur */
    }
    if (IP_MEM.size > 5000) IP_MEM.clear();
  }
  if (ipN >= ipCap) return fail(res, 429, "ip");
  IP_MEM.set(ipKey, ipN + 1);
  try {
    await put(ipPath, String(ipN + 1), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "text/plain" });
  } catch (e) {
    /* le compteur en mémoire suffit */
  }

  // 2. Limite du mois
  const month = new Date().toISOString().slice(0, 7);
  const upath = `voix/_usage/${month}.json`;
  let usage = { chars: 0, n: 0 };
  try {
    const u = await get(upath, { access: "private", useCache: false });
    if (u && u.statusCode === 200 && u.stream) usage = Object.assign(usage, JSON.parse((await readText(u.stream)).toString("utf8")));
  } catch (e) {
    /* pas encore de compteur ce mois-ci */
  }
  if (usage.chars + t.length > capOf(env)) return fail(res, 429, "quota");

  // 3. Création avec ElevenLabs
  let buf;
  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(VOICE)}?output_format=${FORMAT}`, {
      method: "POST",
      headers: { "xi-api-key": API_KEY, "content-type": "application/json", accept: "audio/mpeg" },
      body: JSON.stringify({
        text: t,
        model_id: MODEL,
        voice_settings: { stability: 0.56, similarity_boost: 0.86, style: 0.24, use_speaker_boost: true }
      })
    });
    if (!r.ok) return fail(res, r.status === 429 ? 429 : 503, "tts_" + r.status);
    buf = Buffer.from(await r.arrayBuffer());
  } catch (e) {
    return fail(res, 503, "tts");
  }
  if (!buf || buf.length < 500) return fail(res, 503, "tts_empty");

  try {
    await put(path, buf, { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "audio/mpeg" });
    usage.chars += t.length;
    usage.n += 1;
    await put(upath, JSON.stringify(usage), { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
  } catch (e) {
    /* le son est quand même renvoyé */
  }
  return sendMp3(res, buf, method);
};

module.exports.norm = norm;
module.exports.scolaire = scolaire;
