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
 *  Compteurs sûrs face aux demandes simultanées (critique 46 C3) :
 *   - dans une instance : la place par IP est prise en mémoire AVANT tout await (IP_MEM), et au plus
 *     CREATE_MAX créations à la fois (les autres attendent leur tour, file de CREATE_QUEUE au plus) ;
 *   - entre instances : chaque compteur gardé dans Blob est changé par écriture conditionnelle
 *     (ifMatch sur l'ETag lu, ou allowOverwrite:false pour la première écriture) ; si un autre l'a changé
 *     entre-temps, on relit et on recommence. La place (IP et caractères du mois) est réservée AVANT
 *     l'appel à ElevenLabs, et rendue si la création échoue.
 *   - si Blob ne permet pas de réserver (panne, trop de conflits), on ne crée rien (503) : jamais de dépense non comptée.
 *  Limite qui reste : la justesse entre instances repose sur l'écriture conditionnelle de Vercel Blob (ETag) ;
 *  une réservation rendue après un échec d'ElevenLabs peut être perdue si Blob tombe à ce moment (le compteur
 *  surestime alors un peu : jamais au-delà de la limite). Un vrai compteur atomique (Redis INCRBY) resterait plus simple.
 *  Demandes simultanées de la même phrase (critique 47 C5) : dans une instance, une seule création (EN_COURS, clé → promesse) ;
 *  après l'attente de son tour, Blob est relu. Limite qui reste : deux instances différentes qui reçoivent la même phrase neuve
 *  au même moment peuvent encore la créer chacune une fois (au plus une création par instance) ; un verrou Blob par clé l'éviterait.
 *  Une création qui n'a pas lieu (limite du mois, compteur indisponible, échec d'ElevenLabs) rend sa place par IP (critique 47 C6).
 *  Les empreintes d'adresse IP ne servent que pendant leur heure : une fiche par heure (les empreintes sont dedans, jamais dans
 *  son nom, que Vercel écrit dans ses journaux). Chaque fiche part seule (ttlDays: 1, le plus court chez Vercel),
 *  et au plus une fois par heure une création efface les fiches des heures passées (menageIp, en production seulement).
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

/* ressemble à une phrase d'école en français (pas d'adresse, pas de suite de lettres, pas de gros mots).
   critique 46 C1 : les leçons de santé et d'EDHC disent « drogue », « tuer », « sexe » ; les listes de mots
   (« riz, igname, manioc… ») et les numéros (« 1. ») sont des phrases d'école. */
const MOTS_FR = /(^|[\s'’(«"])(le|la|les|l|de|des|du|d|un|une|et|est|a|as|ai|ont|sont|suis|es|à|au|aux|en|il|elle|ils|elles|on|que|qui|qu|ne|pas|pour|dans|sur|avec|par|tu|je|j|nous|vous|ce|cette|ces|c|son|sa|ses|ton|ta|tes|mon|ma|mes|combien|quel|quelle|quels|quelles|fait|font|plus|moins|fois|égale|bravo|oui|non|très|bien|s|se|y|ou|où|mais|comme|quand|sans|sous|entre|vers|chez|après|avant)(?=$|[\s'’.,;:!?…)»"])/i;
const GROS = /(^|[^a-zà-ÿ])(merde|putain|put1|connard|connasse|conne|salope|salaud|encul|pute|nique|niquer|ntm|fdp|bite|couille|chier|bordel|pédé|pd|tapette|nègre|negro|bâtard|batard|enfoiré|crève|porno|con)(?=$|[^a-zà-ÿ])/i;
const VOY = /[aeiouyàâäéèêëîïôöûùüÿœæ]/i;
function scolaire(t) {
  if (/^\(?\d{1,2}[.)]$/.test(t)) return true; // « 1. », « 2) » : numéro d'une liste
  if (GROS.test(t)) return false;
  if (/(https?|www\.|\.com|\.ci\b|\.fr\b|@)/i.test(t)) return false;
  if (/([A-Za-zÀ-ÿ])\1{3,}/.test(t)) return false; // « aaaa »
  if (/\d(?:\s?\d){9,}/.test(t)) return false; // 10 chiffres à la suite : un numéro de téléphone, pas un calcul d'école
  const mots = t.split(/[\s'’\-–—\/]+/).filter((w) => /[A-Za-zÀ-ÿ0-9]/.test(w));
  if (mots.some((w) => w.replace(/[^A-Za-zÀ-ÿ]/g, "").length > 25)) return false;
  const lettres = (t.match(/[A-Za-zÀ-ÿŒœÆæ]/g) || []).length, chiffres = (t.match(/\d/g) || []).length;
  if (lettres < 2 || chiffres > 2 * lettres + 4) return false; // « fois 10, 100, 1000 : » passe, « 1234 5678 9012 » non
  if (mots.length >= 4 && !MOTS_FR.test(t)) {
    const liste = (t.match(/[,;\/]/g) || []).length >= 1 || /^[^.!?]{0,60}:$/.test(t); // « riz, igname, manioc… » ; « Participe passé sans auxiliaire : »
    const lettresMots = mots.map((w) => w.replace(/[^A-Za-zÀ-ÿŒœÆæ]/g, "")).filter(Boolean);
    const charabia = lettresMots.some((w) => (w.length >= 3 && !VOY.test(w)) || /[^aeiouyàâäéèêëîïôöûùüÿœæ\s]{5,}/i.test(w));
    if (charabia) return false; // « xkcd qwerty asdf zxcv »
    if (!liste && mots.length > 8) return false; // une longue phrase a au moins un petit mot français
  }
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

/* critique 46 C3 · au plus CREATE_MAX créations à la fois dans une instance ; les suivantes attendent leur tour */
const CREATE_MAX = 3, CREATE_QUEUE = 24;
let enCours = 0;
const file = [];
function prendreTour() {
  if (enCours < CREATE_MAX) { enCours++; return Promise.resolve(true); }
  if (file.length >= CREATE_QUEUE) return Promise.resolve(false);
  return new Promise((ok) => file.push(ok));
}
function rendreTour() {
  const suivant = file.shift();
  if (suivant) suivant(true);
  else enCours = Math.max(0, enCours - 1);
}

/* dans une instance, un seul changement à la fois par compteur (les autres attendent) */
/* critique 47 C5 · créations en cours dans cette instance, par clé de phrase : clé → promesse { buf } ou { code, error } */
const EN_COURS = new Map();

const VERROUS = new Map();
async function verrou(cle, fn) {
  const avant = VERROUS.get(cle) || Promise.resolve();
  let libere;
  const moi = new Promise((r) => (libere = r));
  const chaine = avant.then(() => moi);
  VERROUS.set(cle, chaine);
  await avant;
  try {
    return await fn();
  } finally {
    libere();
    if (VERROUS.get(cle) === chaine) VERROUS.delete(cle);
  }
}

/* compteur gardé dans Blob, changé par écriture conditionnelle (ETag) : lire → décider → écrire si personne n'a écrit entre-temps.
   change(valeur) renvoie la nouvelle valeur, ou null pour refuser. Résultat : { ok:true, v } ; { ok:false, refus:true } ; { ok:false } (Blob indisponible).
   plus : options d'écriture en plus (ttlDays pour les empreintes ; une réécriture sans ttlDays annulerait la suppression automatique).
   Sans ETag (ancienne version de Blob) : écriture simple, juste dans l'instance grâce au verrou. */
function compteurBlob(blob, path, vide, change, plus) {
  return verrou(path, async () => {
    for (let essai = 0; essai < 10; essai++) {
      let v = vide(), etag = null, absent = false;
      try {
        const g = await blob.get(path, { access: "private", useCache: false });
        if (g && g.statusCode === 200 && g.stream) {
          const txt = (await readText(g.stream)).toString("utf8");
          try { v = Object.assign(vide(), JSON.parse(txt)); } catch (e) { v = vide(); }
          etag = (g.blob && g.blob.etag) || (g.headers && g.headers.get && g.headers.get("etag")) || null;
        } else absent = true;
      } catch (e) {
        if (!/not.?found|does not exist/i.test(String((e && (e.name + " " + e.message)) || ""))) return { ok: false };
        absent = true;
      }
      const n = change(v);
      if (n === null) return { ok: false, refus: true, v };
      try {
        const opt = Object.assign({ access: "private", addRandomSuffix: false, contentType: "application/json" }, plus);
        if (absent) opt.allowOverwrite = false;
        else if (etag) opt.ifMatch = etag;
        else opt.allowOverwrite = true;
        await blob.put(path, JSON.stringify(n), opt);
        return { ok: true, v: n };
      } catch (e) {
        /* une autre instance a écrit entre-temps (ETag changé, ou fichier créé) : on relit */
        const msg = String((e && (e.name + " " + e.message)) || "");
        if (!/precondition|etag|already exists|exist/i.test(msg)) return { ok: false };
        await new Promise((r) => setTimeout(r, 10 + Math.floor(Math.random() * 30) * (essai + 1)));
      }
    }
    return { ok: false };
  });
}

/* empreintes d'adresse IP : gardées le moins longtemps possible */
const IP_GARDE = { ttlDays: 1 };
const IP_FICHE = /^voix\/_ip\/(\d{4}-\d\d-\d\dT\d\d)(?:\/[0-9a-f]+)?\.json$/; // ancien rangement compris : une fiche par empreinte
let menageHeure = "";
/* efface les empreintes des heures passées (l'heure d'avant est gardée : une création commencée juste avant l'heure peut encore rendre sa place).
   Jamais en aperçu : les aperçus partagent le même Blob. Une panne ici ne bloque jamais la voix. */
async function menageIp(blob, env, hour) {
  if (env.VERCEL_ENV !== "production" || menageHeure === hour) return;
  menageHeure = hour;
  const avant = new Date(Date.parse(hour + ":00:00Z") - 36e5).toISOString().slice(0, 13);
  try {
    const abortSignal = AbortSignal.timeout(4000);
    const vieux = [];
    let cursor;
    for (let page = 0; page < 5; page++) { // la liste d'abord, l'effacement ensuite : rien n'est sauté entre deux pages
      const l = await blob.list({ prefix: "voix/_ip/", limit: 1000, cursor, abortSignal });
      for (const b of l.blobs) { const m = IP_FICHE.exec(b.pathname); if (m && m[1] < avant) vieux.push(b.pathname); }
      if (!l.hasMore) break;
      cursor = l.cursor;
    }
    for (let i = 0; i < vieux.length; i += 500) await blob.del(vieux.slice(i, i + 500), { abortSignal });
    if (vieux.length) console.log(`voix : ${vieux.length} ancienne(s) fiche(s) d'empreintes effacée(s)`);
  } catch (e) {
    console.warn("voix : ménage des empreintes remis à plus tard");
  }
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

  const { get } = require("@vercel/blob");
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

  /* critique 47 C5 · la même phrase demandée en même temps dans cette instance : une seule création ElevenLabs,
     les autres demandes attendent ce son (sans prendre de place dans les limites). */
  const deja = EN_COURS.get(key);
  if (deja) {
    const r = await deja;
    return r.buf ? sendMp3(res, r.buf, method) : fail(res, r.code, r.error);
  }
  const promesse = creer(req, env, t, key, path, API_KEY, VOICE);
  EN_COURS.set(key, promesse);
  let r;
  try {
    r = await promesse;
  } finally {
    if (EN_COURS.get(key) === promesse) EN_COURS.delete(key);
  }
  return r.buf ? sendMp3(res, r.buf, method) : fail(res, r.code, r.error);
};

/* création d'une phrase neuve : { buf } ou { code, error } (rien n'est envoyé ici).
   La place par IP est prise en mémoire avant tout await (cette fonction s'exécute jusqu'au premier await dès son appel). */
async function creer(req, env, t, key, path, API_KEY, VOICE) {
  const echec = (code, error) => ({ code, error });
  // 1 bis. Limite par adresse IP (créations seulement)
  const hour = new Date().toISOString().slice(0, 13);
  const ipKey = crypto.createHash("sha256").update(hour + "|" + VOICE + "|" + ipOf(req)).digest("hex").slice(0, 24);
  const ipCap = ipCapOf(env);
  if (IP_MEM.size > 5000) IP_MEM.clear();
  const ipLocal = IP_MEM.get(ipKey) || 0;
  if (ipLocal >= ipCap) return echec(429, "ip");
  IP_MEM.set(ipKey, ipLocal + 1);
  const rendreIp = () => { const m = IP_MEM.get(ipKey) || 0; if (m > 0) IP_MEM.set(ipKey, m - 1); };

  const blob = require("@vercel/blob");
  if (!(await prendreTour())) { rendreIp(); return echec(503, "occupe"); }
  let menage = null;
  try {
    /* C5 · pendant l'attente de son tour, une autre instance a peut-être déjà créé la phrase : on relit Blob */
    try {
      const g = await blob.get(path, { access: "private" });
      if (g && g.statusCode === 200 && g.stream) { rendreIp(); return { buf: await readText(g.stream) }; }
    } catch (e) {
      /* toujours absente */
    }
    // 2 bis. réservation dans Blob (toutes les instances), avant l'appel à ElevenLabs
    const ipPath = `voix/_ip/${hour}.json`;
    const ipPlace = (d) => (v) => { const n = +(v.h || {})[ipKey] || 0; return d > 0 && n >= ipCap ? null : { h: Object.assign({}, v.h, { [ipKey]: Math.max(0, n + d) }) }; };
    const ipR = await compteurBlob(blob, ipPath, () => ({ h: {} }), ipPlace(1), IP_GARDE);
    menage = menageIp(blob, env, hour); // pendant la création, sans la retarder
    if (!ipR.ok) { rendreIp(); return ipR.refus ? echec(429, "ip") : echec(503, "compteur"); }
    /* critique 47 C6 · une création qui n'a pas lieu (limite du mois, compteur indisponible, échec d'ElevenLabs) rend sa place par IP */
    const rendreIpBlob = () => compteurBlob(blob, ipPath, () => ({ h: {} }), ipPlace(-1), IP_GARDE).catch(() => null);
    const rendreIpTout = async () => { rendreIp(); await rendreIpBlob(); };

    // 2. Limite du mois : les caractères sont réservés dans Blob avant l'appel à ElevenLabs
    const month = new Date().toISOString().slice(0, 7);
    const cap = capOf(env);
    const upath = `voix/_usage/${month}.json`;
    const uR = await compteurBlob(blob, upath, () => ({ chars: 0, n: 0 }), (u) => ((+u.chars || 0) + t.length > cap ? null : { chars: (+u.chars || 0) + t.length, n: (+u.n || 0) + 1 }));
    if (!uR.ok) { await rendreIpTout(); return uR.refus ? echec(429, "quota") : echec(503, "compteur"); }
    const rendreMois = () => compteurBlob(blob, upath, () => ({ chars: 0, n: 0 }), (u) => ({ chars: Math.max(0, (+u.chars || 0) - t.length), n: Math.max(0, (+u.n || 0) - 1) })).catch(() => null);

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
      if (!r.ok) {
        // rien n'a été créé : on rend les caractères et la place par IP réservés (au mieux)
        await rendreMois();
        await rendreIpTout();
        return echec(r.status === 429 ? 429 : 503, "tts_" + r.status);
      }
      buf = Buffer.from(await r.arrayBuffer());
    } catch (e) {
      await rendreMois();
      await rendreIpTout();
      return echec(503, "tts");
    }
    if (!buf || buf.length < 500) { await rendreMois(); await rendreIpTout(); return echec(503, "tts_empty"); }

    try {
      await blob.put(path, buf, { access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "audio/mpeg" });
    } catch (e) {
      /* le son est quand même renvoyé */
    }
    return { buf };
  } finally {
    rendreTour();
    await menage;
  }
}

module.exports.norm = norm;
module.exports.scolaire = scolaire;
