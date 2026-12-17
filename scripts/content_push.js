#!/usr/bin/env node
/**
 * Cap Sixième — envoie les textes intégrés (cours, sujets, quiz) dans la table Supabase cap6_content.
 *
 * À lancer sur TON ordinateur, jamais sur Vercel :
 *   npm i --no-save jsdom
 *   SUPABASE_URL=https://xxxx.supabase.co SUPABASE_SERVICE_ROLE_KEY=... npm run content:push
 *
 * Options :
 *   --dry-run   écrit seulement content-export.json en local, n'envoie rien
 *   --force     écrase aussi les blocs modifiés dans Supabase (rev > 0) ; sinon ils sont gardés
 *
 * Après l'import, chaque bloc a rev = 0 (« identique à l'appli »). Si tu modifies un bloc dans le
 * tableau de bord Supabase, rev passe à 1, 2… et les téléphones le téléchargent ; il est utilisé
 * à l'ouverture suivante. La clé service_role ne doit jamais aller dans Vercel, GitHub ou le code.
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const args = new Set(process.argv.slice(2));
const DRY = args.has("--dry-run");
const FORCE = args.has("--force");

let JSDOM, VirtualConsole;
try { ({ JSDOM, VirtualConsole } = require("jsdom")); } catch (e) {
  console.error("Il faut jsdom pour lire les textes de l'appli : npm i --no-save jsdom");
  process.exit(1);
}

function extract() {
  let html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  const m = html.match(/const CC_NAMES='([A-Z0-9_,]+)'\.split/);
  if (!m) throw new Error("CC_NAMES introuvable dans cap-sixieme.html");
  const names = m[1].split(",");
  const marker = "boot();window.__capBooted=1;";
  if (!html.includes(marker)) throw new Error("Point d'entrée boot() introuvable");
  html = html.replace(marker, "window.__ccDump={" + names.map((n) => n + ":" + n).join(",") + "};" + marker);
  const dom = new JSDOM(html, {
    url: "https://cap-sixieme.vercel.app/", runScripts: "dangerously", pretendToBeVisual: true,
    virtualConsole: new VirtualConsole(),
    beforeParse(w) {
      w.fetch = async () => { throw new Error("offline"); };
      w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
      w.HTMLMediaElement.prototype.play = async () => {}; w.HTMLMediaElement.prototype.pause = () => {};
      w.scrollTo = () => {}; w.speechSynthesis = { getVoices: () => [], speak() {}, cancel() {}, addEventListener() {} };
    },
  });
  const dump = dom.window.__ccDump;
  if (!dump) throw new Error("Impossible de lire les textes de l'appli");
  const out = {};
  for (const n of names) {
    const txt = JSON.stringify(dump[n]);
    if (!txt) { console.warn("Ignoré (vide) :", n); continue; }
    out[n] = JSON.parse(txt);
  }
  dom.window.close();
  return out;
}

async function rest(url, key, pathAndQuery, opts = {}) {
  const res = await fetch(url + pathAndQuery, {
    method: opts.method || "GET",
    headers: Object.assign({ apikey: key, Authorization: "Bearer " + key, "Content-Type": "application/json" }, opts.headers || {}),
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  });
  const txt = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} sur ${pathAndQuery.split("?")[0]} : ${txt.slice(0, 300)}`);
  return txt ? JSON.parse(txt) : null;
}

(async () => {
  const content = extract();
  const keys = Object.keys(content);
  const bytes = keys.reduce((a, k) => a + JSON.stringify(content[k]).length, 0);
  console.log(`${keys.length} blocs lus dans cap-sixieme.html (${(bytes / 1024).toFixed(0)} Ko).`);
  if (DRY) {
    fs.writeFileSync(path.join(ROOT, "content-export.json"), JSON.stringify(content, null, 1));
    console.log("Mode essai : content-export.json écrit, rien envoyé.");
    return;
  }
  const url = String(process.env.SUPABASE_URL || "").replace(/\/+$/, "");
  const key = String(process.env.SUPABASE_SERVICE_ROLE_KEY || "");
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url) || key.length < 20) {
    console.error("Renseigne SUPABASE_URL et SUPABASE_SERVICE_ROLE_KEY (clé secrète, sur ton ordinateur seulement).");
    process.exit(1);
  }
  const existing = await rest(url, key, "/rest/v1/cap6_content?select=key,rev");
  const edited = new Set(existing.filter((r) => r.rev > 0).map((r) => r.key));
  const todo = keys.filter((k) => FORCE || !edited.has(k));
  if (edited.size && !FORCE) console.log("Gardés car modifiés dans Supabase (utilise --force pour les écraser) :", [...edited].join(", "));
  // Remise à zéro propre : supprimer puis réinsérer avec rev = 0, par petits lots.
  for (let i = 0; i < todo.length; i += 8) {
    const batch = todo.slice(i, i + 8);
    await rest(url, key, `/rest/v1/cap6_content?key=in.(${batch.join(",")})`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
    await rest(url, key, "/rest/v1/cap6_content", { method: "POST", headers: { Prefer: "return=minimal" }, body: batch.map((k) => ({ key: k, data: content[k], rev: 0 })) });
    process.stdout.write(`\r${Math.min(i + 8, todo.length)}/${todo.length} blocs envoyés`);
  }
  console.log("\nTerminé. L'appli ne change rien tant qu'aucun bloc n'est modifié (rev = 0).");
})().catch((e) => { console.error("Échec :", e.message); process.exit(1); });
