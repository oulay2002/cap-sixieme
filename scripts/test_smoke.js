#!/usr/bin/env node
/**
 * Cap Sixième — Contrôle complet du code & tests anti-régression (13 vérifications)
 * Usage : node scripts/test_smoke.js
 */
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8").replace(/\r\n/g, "\n");
const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8").replace(/\r\n/g, "\n");

let passed = 0;
const promesses = []; /* vérifications qui attendent (accord du micro) : lues à la fin */
function test(name, fn) {
  try {
    fn();
    passed++;
  } catch (e) {
    console.error(`FAIL [${name}]: ${e.message}`);
    process.exit(1);
  }
}

const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert(scriptMatch, "Bloc <script> introuvable");
const js = scriptMatch[1];

// numéro de version du service worker : comparé comme un nombre (les anciens motifs s'arrêtaient à v399) ; le cache et les ?v= doivent porter le même
function versionSW(sw) {
  const c = +(/cap6-offline-v(\d+)/.exec(sw) || [])[1], q = [...sw.matchAll(/\?v=(\d+)/g)].map((m) => +m[1]);
  return q.length && q.every((n) => n === c) ? c : 0;
}

test("1. Syntaxe JS & SW", () => {
  new Function(js);
  new Function(sw);
});

test("2. Aucun confirm(), alert() ni prompt() natif", () => {
  const c = (js.match(/\bconfirm\s*\(/g) || []).length;
  const a = (js.match(/\balert\s*\(/g) || []).length;
  const p = (js.match(/(?<!\.)\bprompt\s*\(/g) || []).length;
  assert.strictEqual(c, 0, `${c} appel(s) confirm() natif`);
  assert.strictEqual(a, 0, `${a} appel(s) alert() natif`);
  assert.strictEqual(p, 0, `${p} appel(s) prompt() natif`);
});

test("3. Aucune fonction globale dupliquée", () => {
  const counts = {};
  for (const m of js.matchAll(/(?:^|\n)\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/g)) {
    counts[m[1]] = (counts[m[1]] || 0) + 1;
  }
  const dups = Object.entries(counts).filter(([, n]) => n > 1);
  assert.strictEqual(dups.length, 0, `Fonctions dupliquées : ${dups.map((d) => d[0]).join(", ")}`);
});

test("4. Parité & richesse pédagogique (20 Maths, 20 Français, 8 poèmes, 8 CE, 30 flashcards)", () => {
  assert((js.match(/\{id:'SM\d+'/g) || []).length >= 20, "SUJETS_MATHS < 20");
  assert((js.match(/\{id:'SF\d+'/g) || []).length >= 20, "SUJETS_FR < 20");
  const pm = js.match(/const POEMES=(\[[\s\S]*?\n\]);/);
  assert(pm && Function("return " + pm[1])().length >= 8, "POEMES < 8");
  const ce = js.match(/const LECT_CE=(\[[\s\S]*?\]);/);
  assert(ce && Function("return " + ce[1])().length >= 8, "LECT_CE < 8");
  const fc = js.match(/const FLASHCARDS_BANK=(\[[\s\S]*?\n\]);/);
  assert(fc && Function("return " + fc[1])().length >= 30, "FLASHCARDS_BANK < 30");
});

test("5. Intégrité QCM (0 doublon, 0 choix vide)", () => {
  const re = /\[\s*'([^']{6,220})'\s*,\s*\[\s*'([^']*)'\s*,\s*'([^']*)'(?:\s*,\s*'([^']*)')?(?:\s*,\s*'([^']*)')?\s*\]/g;
  let m, count = 0;
  while ((m = re.exec(js)) !== null) {
    const ch = [m[2], m[3], m[4], m[5]].filter((x) => x !== undefined);
    if (ch.length < 2) continue;
    count++;
    assert(!ch.some((c) => !c.trim()), `Choix vide dans : ${m[1]}`);
    const low = ch.map((c) => c.trim().toLowerCase());
    assert.strictEqual(new Set(low).size, low.length, `Choix dupliqué dans : ${m[1]}`);
  }
  assert(count > 1500, `Trop peu de QCM scannés (${count})`);
});

test("6. Diction TTS mathématique (cleanForTTS & fracToFrench)", () => {
  const m = js.match(/function fracToFrench[\s\S]*?\n\}\r?\nfunction dictAudioUrl/);
  assert(m, "cleanForTTS introuvable");
  const cleanForTTS = new Function(m[0].replace(/function dictAudioUrl$/, "") + "; return cleanForTTS;")();
  assert(cleanForTTS("3/4 + 1/2").includes("3 quarts plus un demi"), "Fractions mal lues");
  assert(cleanForTTS("2 340 F").includes("2340 francs"), "Francs mal lus");
  assert(cleanForTTS("1 500 FCFA").includes("1500 francs CFA"), "FCFA mal lus");
  assert(cleanForTTS("2,5 L = ___ cL").includes("centilitres"), "Unités après blanc mal lues");
  assert(cleanForTTS("note 15/20").includes("15 sur 20"), "Notes mal lues");
  assert(cleanForTTS("8 h 30").includes("8 heures 30"), "Horaires mal lus");
  assert(cleanForTTS("60 km/h").includes("kilomètres par heure"), "Vitesses mal lues");
  assert(cleanForTTS("XIXe siècle").includes("19e siècle"), "Siècles romains mal lus");
});

test("7. Présence des 115 MP3 ivoiriens", () => {
  const dirs = [
    ["audio/zeze", 12],
    ["audio/dict", 36],
    ["audio/dictee_jeu", 33],
    ["audio/recit", 8],
    ["audio/lect_ce", 8],
    ["audio/lect_cm2", 18],
  ];
  for (const [d, minCount] of dirs) {
    const full = path.join(ROOT, d);
    assert(fs.existsSync(full), `Dossier manquant : ${d}`);
    const n = fs.readdirSync(full).filter((f) => f.endsWith(".mp3")).length;
    assert(n >= minCount, `${d}: attendu >= ${minCount} MP3, trouvé ${n}`);
  }
});

test("8. Cohérence Service Worker (version, 0 média manquant, 0 doublon)", () => {
  const vm = sw.match(/const CACHE_NAME\s*=\s*['"]cap6-offline-v(\d+)['"]/);
  assert(vm, "CACHE_NAME introuvable");
  assert(sw.includes(`app.js?v=${vm[1]}`), `app.js?v=${vm[1]} désynchronisé dans sw.js`);
  const imgBlock = sw.match(/const IMAGE_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  assert(imgBlock, "IMAGE_ASSETS introuvable");
  const urls = [...imgBlock[1].matchAll(/["'](\.\/[^"']+)["']/g)].map((m) => m[1]);
  assert.strictEqual(new Set(urls).size, urls.length, "Doublon dans IMAGE_ASSETS");
  for (const u of urls) {
    const rel = u.replace(/^\.\//, "");
    assert(fs.existsSync(path.join(ROOT, rel)), `Média manquant : ${rel}`);
  }
});

test("9. Manifeste PWA, TWA & privacy.html", () => {
  const mf = JSON.parse(fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8"));
  assert(mf.icons && mf.icons.length >= 4, "Icônes manifest insuffisantes");
  for (const ic of mf.icons) {
    assert(fs.existsSync(path.join(ROOT, ic.src.replace(/^\.\//, ""))), `Icône manquante : ${ic.src}`);
  }
  const twa = JSON.parse(fs.readFileSync(path.join(ROOT, "twa-manifest.json"), "utf8"));
  assert.strictEqual(twa.packageId, "ci.capsixieme.app");
  const priv = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8");
  assert(priv.includes("icons/icon.svg"), "Favicon manquant dans privacy.html");
});

test("10. Fonctions UI v214–v223 présentes", () => {
  for (const fn of ["uiConfirm", "scratchPadBox", "openParentPrintReport", "openGbaka", "openFlashcards3D", "openDiplomeModal", "toggleTheme", "toggleComfort"]) {
    assert(js.includes(`function ${fn}(`), `Fonction manquante : ${fn}`);
  }
});

test("11. Sécurité : aucun secret / clé API dans le code public", () => {
  for (const pat of [/sk_[a-zA-Z0-9]{15,}/, /AIza[0-9A-Za-z\-_]{30,}/, /xi-api-key/i]) {
    assert(!pat.test(html), `Motif sensible détecté : ${pat.source}`);
  }
});

test("12. Aucun résidu NaN / undefined dans les banques récentes", () => {
  const fc = js.match(/const FLASHCARDS_BANK=(\[[\s\S]*?\n\]);/);
  assert(!/\bundefined\b|\bNaN\b/.test(fc[1]), "undefined/NaN dans FLASHCARDS_BANK");
});

test("13. Modules v226–v240 (Ciné Zézé, Fiches Mémo, Rédaction guidée, Plan 7j, Bilan Parent, Calcul FCFA, 5 onglets)", () => {
  for (const fn of ["cineCard", "memoFichesCard", "openRedacGuidee", "cepePlan7Card", "parentSundayCard", "openCalculFcfa", "ce1GuideCard"]) {
    assert(js.includes(`function ${fn}(`), `Fonction manquante : ${fn}`);
  }
  const cm = js.match(/const CINE_EPISODES=(\[[\s\S]*?\n\]);/);
  assert(cm, "CINE_EPISODES introuvable");
  const eps = Function("return " + cm[1])();
  assert(eps.length >= 8, `CINE_EPISODES attendu >= 8, trouvé ${eps.length}`);
  for (const ep of eps) {
    if (ep.hasVideo) {
      assert(fs.existsSync(path.join(ROOT, ep.videoUrl.replace(/^\.\//, ""))), `MP4 manquant : ${ep.videoUrl}`);
    }
    for (const k of ["leconId", "ce1Id", "ce2Id", "cm1Id"]) {
      assert(ep[k] && js.includes(`id:'${ep[k]}'`), `Leçon Ciné invalide (${ep.id}.${k}=${ep[k]})`);
    }
  }
  const rm = js.match(/const ROUTES=\[(\['aujourdhui'[\s\S]*?)\];/);
  assert(rm && (rm[1].match(/\[/g) || []).length === 5, "La barre de navigation doit compter exactement 5 onglets");
});

test("14. Sécurité (CSP) & Cohérence dist/ (manifest, vidéos MP4, audios)", () => {
  assert(html.includes('http-equiv="Content-Security-Policy"'), "CSP manquante dans cap-sixieme.html");
  assert(html.includes('name="referrer" content="no-referrer"'), "Referrer-Policy manquante");
  const distIdx = fs.readFileSync(path.join(ROOT, "dist", "index.html"), "utf8");
  assert(distIdx.includes('http-equiv="Content-Security-Policy"'), "CSP manquante dans dist/index.html");
  const mfRoot = fs.readFileSync(path.join(ROOT, "manifest.webmanifest"), "utf8");
  const mfDist = fs.readFileSync(path.join(ROOT, "dist", "manifest.webmanifest"), "utf8");
  assert.strictEqual(mfDist, mfRoot, "dist/manifest.webmanifest désynchronisé");
  assert(fs.existsSync(path.join(ROOT, "dist", "croquis", "fcfa", "coin_500.svg")), "dist/croquis/fcfa/coin_500.svg manquant");
  const cm = js.match(/const CINE_EPISODES=(\[[\s\S]*?\n\]);/);
  const eps = Function("return " + cm[1])();
  for (const ep of eps) {
    if (ep.hasVideo) {
      const rel = ep.videoUrl.replace(/^\.\//, "");
      const s = fs.statSync(path.join(ROOT, rel)).size;
      const dp = path.join(ROOT, "dist", rel);
      assert(fs.existsSync(dp), `MP4 manquant dans dist/: ${rel}`);
      assert.strictEqual(fs.statSync(dp).size, s, `Taille MP4 différente dans dist/: ${rel}`);
    }
  }
  for (const d of ["audio/zeze", "audio/dict", "audio/dictee_jeu", "audio/recit", "audio/lect_ce", "audio/lect_cm2"]) {
    for (const f of fs.readdirSync(path.join(ROOT, d)).filter((x) => x.endsWith(".mp3"))) {
      const s = fs.statSync(path.join(ROOT, d, f)).size;
      const dp = path.join(ROOT, "dist", d, f);
      assert(fs.existsSync(dp) && fs.statSync(dp).size === s, `MP3 désynchronisé dans dist/: ${d}/${f}`);
    }
  }
});

test("15. Lot 2 (PBKDF2 PIN, caches SW séparés & script deploy_gh_pages)", () => {
  for (const fn of ["constEq", "hashPin", "verifyPin"]) {
    assert(js.includes(`function ${fn}(`), `Fonction manquante : ${fn}`);
  }
  assert(js.includes("(?:p2:)?[a-f0-9]{64}"), "cleanBackupVal doit accepter les hash PIN PBKDF2 p2:");
  assert(sw.includes("STATIC_IMG_CACHE") && sw.includes("STATIC_AUDIO_CACHE"), "Caches SW séparés manquants");
  assert(!sw.includes("fonts.googleapis.com"), "Route morte fonts.googleapis.com encore présente dans sw.js");
  const depSrc = fs.readFileSync(path.join(ROOT, "scripts", "deploy_gh_pages.js"), "utf8").replace(/^#!.*\r?\n/, "");
  new Function("require", "__dirname", depSrc);
});

test("16. Anti-prototype-pollution, limites Base64, upgrade PIN & migration cache SW", () => {
  const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const ciStart = html.indexOf("function cleanImported(");
  const ciEnd = html.indexOf("function cleanAvatarImport(");
  assert(ciStart > 0 && ciEnd > ciStart, "cleanImported introuvable");
  const cleanImported = new Function(html.slice(ciStart, ciEnd) + "\nreturn cleanImported;")();
  const payload = JSON.parse('{"__proto__":{"polluted":1},"constructor":2,"prototype":3,"ok":"<b>hi</b>"}');
  const cleaned = cleanImported(payload, 0);
  assert(Object.getPrototypeOf(cleaned) === Object.prototype, "Prototype altéré par cleanImported");
  assert(cleaned.polluted === undefined, "Propriété __proto__ injectée");
  assert(!Object.prototype.hasOwnProperty.call(cleaned, "constructor"), "Clé constructor non filtrée");
  assert(!Object.prototype.hasOwnProperty.call(cleaned, "prototype"), "Clé prototype non filtrée");
  assert(cleaned.ok === "bhi/b", "Sanitisation inattendue dans cleanImported: " + cleaned.ok);
  const bdStart = html.indexOf("function b64uDec(");
  assert(bdStart > 0, "b64uDec introuvable");
  const bdLine = html.slice(bdStart).split(/\r?\n/)[0];
  const b64uDec = new Function(bdLine + "\nreturn b64uDec;")();
  let threw = false;
  try { b64uDec("a".repeat(17000)); } catch (e) { threw = e && e.message === "too_big"; }
  assert(threw, "b64uDec n'a pas rejeté une charge > 16 Ko");
  assert(html.includes("async function upgradePinIfNeeded("), "upgradePinIfNeeded absent de cap-sixieme.html");
  assert(sw.includes("async function migrateLegacyStaticCache("), "migrateLegacyStaticCache absent de sw.js");
});

test("17. Lot 4 (téléchargements navigateur, propreté window.claude et intégrité dist/)", () => {
  const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  const swTxt = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const verM = swTxt.match(/const CACHE_NAME\s*=\s*['"]cap6-offline-v(\d+)['"]/);
  assert(verM, "CACHE_NAME introuvable dans sw.js");
  const ver = verM[1];
  assert(!html.includes("window.claude"), "Code mort window.claude encore présent dans cap-sixieme.html");
  assert(!html.includes("dlReady("), "Ancien dlReady() encore présent dans cap-sixieme.html");
  assert(html.includes("function downloadFile("), "Fonction downloadFile() absente de cap-sixieme.html");
  const dlCalls = (html.match(/\bdownloadFile\(/g) || []).length;
  assert(dlCalls >= 4, `downloadFile() attendu >= 4 occurrences (définition + 3 appels), trouvé ${dlCalls}`);
  const distDir = path.join(ROOT, "dist");
  const distApp = fs.readFileSync(path.join(distDir, "app.js"), "utf8");
  new Function(distApp);
  const distIdx = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
  assert(distIdx.includes(`./app.js?v=${ver}`), `dist/index.html ne référence pas ./app.js?v=${ver}`);
  const distSw = fs.readFileSync(path.join(distDir, "sw.js"), "utf8");
  assert(distSw === swTxt, "dist/sw.js diffère de sw.js");
  const distMf = JSON.parse(fs.readFileSync(path.join(distDir, "manifest.webmanifest"), "utf8"));
  assert(distMf.name && Array.isArray(distMf.icons) && distMf.icons.length > 0, "dist/manifest.webmanifest invalide");
});

test("18. Post-audit navigateur (#maitre hashchange, 0 localStorage nu, a11yFix formulaires)", () => {
  const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  const scriptJs = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const bareLs = scriptJs.split(/\r?\n/).filter((l) => /localStorage\.(get|set|remove)Item\(/.test(l) && !/try\s*\{/.test(l) && !/catch/.test(l));
  assert(bareLs.length === 0, "Appels localStorage sans try/catch restants : " + bareLs.join(" | "));
  assert(html.includes("r2==='maitre'&&S.route!=='maitre'"), "Routage hashchange #maitre manquant");
  assert(html.includes("cap6_f_"), "Auto-nommage des champs sans id/name absent de a11yFix");
});

test("19. Optimisation mobile & performance (PNG-8, sw.js allégé, CSS minifié, preload)", () => {
  const pngs = ["thumb.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-192.png", "icons/icon-maskable-512.png"];
  const totalPng = pngs.reduce((s, p) => s + fs.statSync(path.join(ROOT, p)).size, 0);
  assert(totalPng < 200 * 1024, `Total PNG CORE_ASSETS trop lourd (${(totalPng / 1024).toFixed(1)} Ko >= 200 Ko)`);
  const swTxt = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const ver = swTxt.match(/const CACHE_NAME\s*=\s*['"]cap6-offline-v(\d+)['"]/)[1];
  const imgBlock = swTxt.match(/const IMAGE_ASSETS\s*=\s*\[([\s\S]*?)\];/)[1];
  const urls = [...imgBlock.matchAll(/["'](\.\/[^"']+)["']/g)].map((m) => m[1]);
  assert(!urls.some((u) => u.startsWith("./audio/cine/")), "./audio/cine/ ne doit plus être préchargé dans IMAGE_ASSETS");
  assert(!urls.some((u) => /^\.\/images_cine\/.*_s\d+\.jpg$/i.test(u)), "Scènes diaporama ./images_cine/*_s*.jpg encore dans IMAGE_ASSETS");
  assert(urls.includes("./images_cine/ep01_maths.jpg") && urls.includes("./images_cine/ep09_eveil_digestion.jpg"), "Couvertures Ciné Zézé manquantes dans IMAGE_ASSETS");
  const distIdxPath = path.join(ROOT, "dist", "index.html");
  const distIdx = fs.readFileSync(distIdxPath, "utf8");
  assert(distIdx.includes(`<link rel="preload" href="./app.js?v=${ver}" as="script">`), "Preload de app.js absent de dist/index.html");
  assert(distIdx.includes('<link rel="preload" href="fonts/atkinson-700-latin.woff2"'), "Preload atkinson-700-latin.woff2 absent");
  assert(fs.statSync(distIdxPath).size < 83 * 1024, `dist/index.html trop lourd après minification (${(fs.statSync(distIdxPath).size / 1024).toFixed(1)} Ko >= 83 Ko)`);
  const cssBlocks = [...distIdx.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  assert(cssBlocks.length >= 2 && cssBlocks.every((c) => !c.includes("/*") && !c.includes("\n")), "Blocs <style> non minifiés dans dist/index.html");
  assert(js.includes("im.decoding='async'"), "decoding='async' absent de a11yFix()");
});

test("20. Minification JS esbuild & purge cache SW obsolète (v272)", () => {
  const distApp = fs.readFileSync(path.join(ROOT, "dist", "app.js"), "utf8");
  new Function(distApp);
  assert(distApp.includes("__capBooted"), "__capBooted absent de dist/app.js minifié");
  assert(distApp.length < js.length * 0.92, `dist/app.js pas assez minifié (${distApp.length} >= ${(js.length * 0.92).toFixed(0)})`);
  assert(sw.includes("isObsoleteCineFallback"), "isObsoleteCineFallback absent de sw.js");
  assert(sw.includes("async function pruneObsoleteStaticMedia("), "pruneObsoleteStaticMedia absent de sw.js");
  assert(sw.includes("await pruneObsoleteStaticMedia()"), "Appel pruneObsoleteStaticMedia() absent dans activate");
  assert(sw.includes("Math.min("), "Compteur CACHE_STATUS non borné dans sw.js");
});

test("21. Voix 64 kbps mono & zéro avertissement formulaire (v273)", () => {
  const voiceDirs = ["audio/dict", "audio/dictee_jeu", "audio/lect_ce", "audio/lect_cm2", "audio/recit", "audio/zeze"];
  let mp3Count = 0, mp3Bytes = 0;
  for (const d of voiceDirs) {
    for (const f of fs.readdirSync(path.join(ROOT, d))) {
      if (!f.endsWith(".mp3")) continue;
      const sz = fs.statSync(path.join(ROOT, d, f)).size;
      assert(sz > 1000, `MP3 corrompu ou vide : ${d}/${f} (${sz} o)`);
      mp3Count++;
      mp3Bytes += sz;
    }
  }
  assert(mp3Count >= 115, `Nombre de voix pédagogiques insuffisant (${mp3Count})`);
  assert(mp3Bytes < 10.5 * 1024 * 1024, `Voix pédagogiques trop lourdes (${(mp3Bytes / 1048576).toFixed(2)} Mo >= 10.5 Mo)`);
  const imgBlock = sw.match(/const IMAGE_ASSETS\s*=\s*\[([\s\S]*?)\];/)[1];
  const urls = [...imgBlock.matchAll(/["'](\.\/[^"']+)["']/g)].map((m) => m[1]);
  const swBytes = urls.reduce((s, u) => s + fs.statSync(path.join(ROOT, u.slice(2))).size, 0);
  assert(swBytes < 19 * 1024 * 1024, `Pack IMAGE_ASSETS trop lourd (${(swBytes / 1048576).toFixed(2)} Mo >= 19 Mo)`);
  const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  for (const nm of ["cap6_j_appris", "cap6_j_diff", "cap6_j_fier"]) {
    assert(html.includes(nm), `Attribut name manquant sur journalCard : ${nm}`);
  }
});

test("22. Atelier Sciences Explorateur du Corps Humain & Santé (v274)", () => {
  const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  assert(html.includes("['sci','CORPS_HUMAIN','🫀'"), "Atelier CORPS_HUMAIN absent de ATELIERS");
  assert(html.includes("CORPS_HUMAIN:'CE2'"), "CORPS_HUMAIN absent de AT_MIN");
  assert(html.includes("onclick:openCorpsHumain"), "Bouton openCorpsHumain absent de sciAtelierCard()");
  assert(html.includes("const CORPS_SYSTEMS="), "CORPS_SYSTEMS absent de cap-sixieme.html");
  assert(html.includes("function corpsSvg("), "corpsSvg() absent de cap-sixieme.html");
  assert(html.includes("function openCorpsHumain("), "openCorpsHumain() absent de cap-sixieme.html");
  assert(html.includes("gameSave('CORPS_HUMAIN'"), "Sauvegarde gameSave('CORPS_HUMAIN') absente");
  for (const sec of ["digestion", "respiration", "circulation", "hygiene"]) {
    assert(html.includes(`${sec}:`), `Thème ${sec} absent de CORPS_SYSTEMS`);
  }
});

test("23. Vrais croquis anatomiques illustrés & offline (v275)", () => {
  const imgs = ["croquis/corps_circulation.jpg", "croquis/corps_dent.jpg", "croquis/corps_oeil.jpg"];
  for (const rel of imgs) {
    for (const base of [ROOT, path.join(ROOT, "dist")]) {
      const p = path.join(base, rel);
      assert(fs.existsSync(p), `Croquis manquant : ${p}`);
      const sz = fs.statSync(p).size;
      assert(sz > 5 * 1024 && sz <= 120 * 1024, `Taille croquis invalide (${rel}: ${(sz / 1024).toFixed(1)} Ko)`);
    }
    assert(sw.includes(`./${rel}`), `Croquis absent de sw.js IMAGE_ASSETS : ./${rel}`);
  }
  const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  for (const ref of ["croquis/digestif.jpg", "croquis/respiratoire.jpg", ...imgs]) {
    assert(html.includes(ref), `Croquis non référencé dans CORPS_SYSTEMS : ${ref}`);
  }
  assert(html.includes("cap6_at_search"), "name='cap6_at_search' absent de openAteliers()");
});

test("24. Atelier Chaînes alimentaires & Pyramide avec 3 croquis (v276)", () => {
  const imgs = ["croquis/chaine_savane.jpg", "croquis/chaine_lagune.jpg", "croquis/pyramide_alim.jpg"];
  for (const rel of imgs) {
    for (const base of [ROOT, path.join(ROOT, "dist")]) {
      const p = path.join(base, rel);
      assert(fs.existsSync(p), `Croquis manquant : ${p}`);
      const sz = fs.statSync(p).size;
      assert(sz > 5 * 1024 && sz <= 120 * 1024, `Taille croquis invalide (${rel}: ${(sz / 1024).toFixed(1)} Ko)`);
    }
    assert(sw.includes(`./${rel}`), `Croquis absent de sw.js IMAGE_ASSETS : ./${rel}`);
  }
  const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  assert(html.includes("['sci','CHAINES_ALIM','🌿'"), "Atelier CHAINES_ALIM absent de ATELIERS");
  assert(html.includes("CHAINES_ALIM:'CE2'"), "CHAINES_ALIM absent de AT_MIN");
  assert(html.includes("onclick:openChainesAlim"), "Bouton openChainesAlim absent de sciAtelierCard()");
  assert(html.includes("const CHAINES_DATA="), "CHAINES_DATA absent de cap-sixieme.html");
  assert(html.includes("function chainesSvg("), "chainesSvg() absent de cap-sixieme.html");
  assert(html.includes("function openChainesAlim("), "openChainesAlim() absent de cap-sixieme.html");
  assert(html.includes("gameSave('CHAINES_ALIM'"), "Sauvegarde gameSave('CHAINES_ALIM') absente");
});

test("25. Atelier Plante, Fleur & Cycle de l'eau avec 3 croquis (v277)", () => {
  const imgs = ["croquis/plante_structure.jpg", "croquis/fleur_coupe.jpg", "croquis/cycle_eau.jpg"];
  for (const rel of imgs) {
    for (const base of [ROOT, path.join(ROOT, "dist")]) {
      const p = path.join(base, rel);
      assert(fs.existsSync(p), `Croquis manquant : ${p}`);
      const sz = fs.statSync(p).size;
      assert(sz > 5 * 1024 && sz <= 120 * 1024, `Taille croquis invalide (${rel}: ${(sz / 1024).toFixed(1)} Ko)`);
    }
    assert(sw.includes(`./${rel}`), `Croquis absent de sw.js IMAGE_ASSETS : ./${rel}`);
  }
  const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  assert(html.includes("['sci','PLANTE_EAU','🌸'"), "Atelier PLANTE_EAU absent de ATELIERS");
  assert(html.includes("onclick:openPlanteEau"), "Bouton openPlanteEau absent de sciAtelierCard()");
  assert(html.includes("const PLANTE_EAU_DATA="), "PLANTE_EAU_DATA absent de cap-sixieme.html");
  assert(html.includes("function planteEauSvg("), "planteEauSvg() absent de cap-sixieme.html");
  assert(html.includes("function openPlanteEau("), "openPlanteEau() absent de cap-sixieme.html");
  assert(html.includes("gameSave('PLANTE_EAU'"), "Sauvegarde gameSave('PLANTE_EAU') absente");
});

test("26. Préparation déploiement Vercel & Supabase (config, API, SQL RLS, SW, pont app)", () => {
  const vc = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
  assert.strictEqual(vc.buildCommand, "npm run build", "vercel.json buildCommand invalide");
  assert.strictEqual(vc.outputDirectory, "dist", "vercel.json outputDirectory invalide");
  assert(Array.isArray(vc.headers) && vc.headers.some((h) => h.source === "/sw.js"), "Header /sw.js absent de vercel.json");
  assert(vc.headers.some((h) => h.source === "/.well-known/assetlinks.json"), "Header assetlinks.json absent de vercel.json");
  assert(vc.headers.some((h) => h.source === "/(.*)" && JSON.stringify(h.headers).includes("X-Content-Type-Options")), "Headers de sécurité absents de vercel.json");

  const vi = fs.readFileSync(path.join(ROOT, ".vercelignore"), "utf8");
  assert(vi.includes("*_src/") && vi.includes("*.mp4") && vi.includes("!videos/cine/*.mp4"), ".vercelignore incomplet");

  const envEx = fs.readFileSync(path.join(ROOT, ".env.example"), "utf8");
  assert(envEx.includes("SUPABASE_URL=") && envEx.includes("SUPABASE_ANON_KEY="), ".env.example incomplet");
  assert(!/eyJ[A-Za-z0-9_-]{20,}/.test(envEx), "Clé JWT réelle détectée dans .env.example");

  const gi = fs.readFileSync(path.join(ROOT, ".gitignore"), "utf8");
  assert(gi.includes("!.env.example"), "!.env.example absent de .gitignore");

  // Tester api/cloud-config.js et api/health.js avec un mock (req, res)
  const cloudConfigFn = require(path.join(ROOT, "api", "cloud-config.js"));
  const healthFn = require(path.join(ROOT, "api", "health.js"));
  const callApi = (fn, method = "GET") => {
    const out = { statusCode: 0, headers: {}, body: "" };
    const req = { method };
    const res = {
      set statusCode(v) { out.statusCode = v; },
      get statusCode() { return out.statusCode; },
      status(v) { out.statusCode = v; return this; },
      setHeader(k, v) { out.headers[String(k).toLowerCase()] = v; },
      end(chunk) { out.body = chunk ? String(chunk) : ""; }
    };
    fn(req, res);
    return out;
  };
  const prevEnv = {
    SUPABASE_URL: process.env.SUPABASE_URL,
    SUPABASE_ANON_KEY: process.env.SUPABASE_ANON_KEY,
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_PUBLISHABLE_KEY: process.env.SUPABASE_PUBLISHABLE_KEY,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  };
  try {
    for (const k of Object.keys(prevEnv)) delete process.env[k];
    const rOff = callApi(cloudConfigFn);
    assert.strictEqual(rOff.statusCode, 200);
    assert.deepStrictEqual(JSON.parse(rOff.body), { enabled: false, url: "", anonKey: "" });

    const rHealthOff = callApi(healthFn);
    assert.strictEqual(rHealthOff.statusCode, 200);
    assert.strictEqual(JSON.parse(rHealthOff.body).supabaseConfigured, false);

    process.env.SUPABASE_URL = "https://exemple-cap6.supabase.co/";
    process.env.SUPABASE_ANON_KEY = "sb_publishable_demo_key_1234567890";
    const rOn = callApi(cloudConfigFn);
    assert.strictEqual(rOn.statusCode, 200);
    assert.deepStrictEqual(JSON.parse(rOn.body), {
      enabled: true,
      url: "https://exemple-cap6.supabase.co",
      anonKey: "sb_publishable_demo_key_1234567890"
    });

    const rHealthOn = callApi(healthFn);
    assert.strictEqual(JSON.parse(rHealthOn.body).supabaseConfigured, true);

    process.env.SUPABASE_ANON_KEY = "sb_secret_forbidden_key_1234567890";
    const rSec = callApi(cloudConfigFn);
    assert.strictEqual(JSON.parse(rSec.body).enabled, false, "Une clé sb_secret_ ne doit jamais être exposée");

    const r405 = callApi(cloudConfigFn, "POST");
    assert.strictEqual(r405.statusCode, 405);
  } finally {
    for (const [k, v] of Object.entries(prevEnv)) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
  }

  const supaCfg = fs.readFileSync(path.join(ROOT, "supabase", "config.toml"), "utf8");
  assert(supaCfg.includes('project_id = "cap-sixieme"'), "supabase/config.toml invalide");

  const sql = fs.readFileSync(path.join(ROOT, "supabase", "migrations", "20261217000001_init_family_cloud_sync.sql"), "utf8");
  for (const tok of ["ENABLE ROW LEVEL SECURITY", "FORCE ROW LEVEL SECURITY", "family_backups", "family_backup_revisions", "auth.uid()", "delete_my_cloud_backups"]) {
    assert(sql.includes(tok), `Élément SQL manquant : ${tok}`);
  }

  assert(fs.existsSync(path.join(ROOT, "DEPLOY_SUPABASE_VERCEL.md")), "DEPLOY_SUPABASE_VERCEL.md manquant");
  assert(sw.includes("url.pathname.startsWith('/api/')"), "Exclusion /api/ absente de sw.js");

  const cspLine = html.match(/<meta http-equiv="Content-Security-Policy"[^>]*>/);
  assert(cspLine && cspLine[0].includes("https://*.supabase.co"), "https://*.supabase.co absent de la CSP");
  for (const fn of ["cloudLoadCfg", "cloudPush", "cloudRestoreLatest", "cloudSyncCard"]) {
    assert(js.includes(`function ${fn}(`), `Fonction cloud manquante : ${fn}`);
  }
  assert(js.includes("'cap6cloud:session'") && !js.includes("'cap6:cloudSession'"), "Clé session cloud doit être isolée hors préfixe cap6:");
  assert(js.includes("const PUBLIC_URL='https://www.capsixieme.app/'"), "PUBLIC_URL doit pointer vers www.capsixieme.app");
  const twaProd = JSON.parse(fs.readFileSync(path.join(ROOT, "twa-manifest.json"), "utf8"));
  assert.strictEqual(twaProd.host, "www.capsixieme.app", "twa-manifest.json host invalide");
  assert.strictEqual(twaProd.startUrl, "/", "twa-manifest.json startUrl invalide");
  const privHtml = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8");
  assert(privHtml.includes("https://www.capsixieme.app/") && privHtml.includes("Supabase"), "privacy.html doit mentionner www.capsixieme.app et Supabase");
});

test("27. Référencement SEO & IA (robots, sitemap, llms.txt, a-propos, Open Graph, JSON-LD)", () => {
  const seoFiles = ["robots.txt", "sitemap.xml", "llms.txt", "llms-full.txt", "a-propos.html"];
  for (const f of seoFiles) {
    assert(fs.existsSync(path.join(ROOT, f)), `Fichier SEO manquant à la racine : ${f}`);
    assert(fs.existsSync(path.join(ROOT, "dist", f)), `Fichier SEO manquant dans dist/ : ${f}`);
  }
  const robots = fs.readFileSync(path.join(ROOT, "robots.txt"), "utf8");
  for (const tok of ["OAI-SearchBot", "PerplexityBot", "ClaudeBot", "Disallow: /api/", "Sitemap: https://www.capsixieme.app/sitemap.xml"]) {
    assert(robots.includes(tok), `Directive manquante dans robots.txt : ${tok}`);
  }
  const sm = fs.readFileSync(path.join(ROOT, "sitemap.xml"), "utf8");
  for (const loc of ["https://www.capsixieme.app/", "https://www.capsixieme.app/a-propos.html", "https://www.capsixieme.app/privacy.html"]) {
    assert(sm.includes(`<loc>${loc}</loc>`), `URL manquante dans sitemap.xml : ${loc}`);
  }
  const ap = fs.readFileSync(path.join(ROOT, "a-propos.html"), "utf8");
  const apLd = ap.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
  assert(apLd, "JSON-LD absent de a-propos.html");
  const apJson = JSON.parse(apLd[1]);
  assert(Array.isArray(apJson["@graph"]) && apJson["@graph"].some((x) => x["@type"] === "SoftwareApplication" && x.applicationCategory === "EducationalApplication") && apJson["@graph"].some((x) => x["@type"] === "FAQPage") && apJson["@graph"].some((x) => x["@type"] === "BreadcrumbList"), "JSON-LD incomplet dans a-propos.html");

  const distIdx = fs.readFileSync(path.join(ROOT, "dist", "index.html"), "utf8");
  for (const doc of [html, distIdx]) {
    assert(doc.includes('<meta name="description"'), "Meta description absente");
    assert(doc.includes('<link rel="canonical" href="https://www.capsixieme.app/">'), "Canonical absent");
    assert(doc.includes('property="og:image" content="https://www.capsixieme.app/thumb.png"'), "og:image absent");
    const ld = doc.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert(ld, "JSON-LD absent");
    const parsed = JSON.parse(ld[1]);
    assert.strictEqual(parsed["@type"], "SoftwareApplication", "Type JSON-LD invalide");
    assert.strictEqual(parsed.applicationCategory, "EducationalApplication", "applicationCategory JSON-LD invalide");
  }
  assert(fs.existsSync(path.join(ROOT, "SEO_IA_GUIDE.md")), "SEO_IA_GUIDE.md manquant");
  const idxKey = "c6a9f4e2b81d4a7093e5c1f6d28b04a7";
  for (const base of [ROOT, path.join(ROOT, "dist")]) {
    const kp = path.join(base, `${idxKey}.txt`);
    assert(fs.existsSync(kp) && fs.readFileSync(kp, "utf8").trim() === idxKey, `Clé IndexNow invalide : ${kp}`);
  }
  const pingSrc = fs.readFileSync(path.join(ROOT, "scripts", "ping_indexnow.js"), "utf8").replace(/^#!.*\r?\n/, "");
  new Function("require", "process", pingSrc);
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  assert(readme.includes("https://www.capsixieme.app/"), "README.md doit contenir https://www.capsixieme.app/");
});

test("28. Contenus dynamiques Supabase (lecture seule, repli sur les textes intégrés)", () => {
  const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  const js = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  for (const fn of ["ccApplyStored", "ccSync", "ccCheck", "ccMerge", "ccBootOk"]) {
    assert(js.includes(`function ${fn}(`), `Fonction contenus manquante : ${fn}`);
  }
  const names = (js.match(/const CC_NAMES='([A-Z0-9_,]+)'\.split/) || [])[1];
  assert(names, "CC_NAMES introuvable");
  const list = names.split(",");
  for (const bad of ["ALL", "LBY", "FEUILLETON", "ICONS"]) assert(!list.includes(bad), `Bloc dérivé ${bad} ne doit pas venir de Supabase`);
  for (const n of list) assert(new RegExp(`case "${n}":return ${n};`).test(js), `Accès au bloc ${n} manquant`);
  assert(/try\{ccApplyStored\(\)\}catch\(e\)\{\}\s*boot\(\);window\.__capBooted=1;ccBootOk\(\);/.test(js), "ccApplyStored doit passer avant boot() et être protégé");
  assert(js.includes("setTimeout(()=>{ccSync().catch(()=>{})},4000)"), "ccSync doit tourner en arrière-plan après le démarrage");
  assert(js.includes("rev=gt.0"), "Seuls les blocs modifiés (rev > 0) doivent être téléchargés");
  const sql = fs.readFileSync(path.join(ROOT, "supabase", "migrations", "20261217132447_cap6_content.sql"), "utf8");
  assert(/enable row level security/i.test(sql), "RLS absente sur cap6_content");
  assert(/for select to anon, authenticated using \(true\)/.test(sql), "Lecture publique absente");
  assert(!/for (insert|update|delete|all)/i.test(sql), "Aucune écriture ne doit être permise depuis l'appli");
  assert(fs.existsSync(path.join(ROOT, "scripts", "content_push.js")), "scripts/content_push.js manquant");
});

test("29. Durcissement sécurité v283 (CSP stricte sans unsafe-inline, boot.js, ccMerge/cleanBackupStr, SQL)", () => {
  const bootPath = path.join(ROOT, "dist", "boot.js");
  assert(fs.existsSync(bootPath), "dist/boot.js manquant");
  const bootSrc = fs.readFileSync(bootPath, "utf8");
  new Function(bootSrc);
  assert(bootSrc.includes("capFb"), "capFb() absent de dist/boot.js");

  const swTxt = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const ver = swTxt.match(/const CACHE_NAME\s*=\s*['"]cap6-offline-v(\d+)['"]/)[1];
  assert(swTxt.includes(`./boot.js?v=${ver}`), `boot.js?v=${ver} absent de sw.js OPTIONAL_HTML`);
  assert(swTxt.includes("url.pathname.endsWith('/boot.js')"), "Route /boot.js absente de sw.js");

  const distIdx = fs.readFileSync(path.join(ROOT, "dist", "index.html"), "utf8");
  assert(distIdx.includes(`<script src="./boot.js?v=${ver}"></script>`), `Balise ./boot.js?v=${ver} absente de dist/index.html`);
  assert(!/\son(?:error|load)\s*=/.test(distIdx), "Attribut inline onerror/onload encore présent dans dist/index.html");
  assert(distIdx.includes("script-src 'self';"), "script-src 'self' strict absent de la CSP de dist/index.html");

  const vc = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
  const globalCsp = (vc.headers.find((h) => h.source === "/(.*)") || { headers: [] }).headers.find((x) => x.key === "Content-Security-Policy");
  assert(globalCsp && globalCsp.value.includes("script-src 'self';") && globalCsp.value.includes("frame-ancestors 'none'"), "En-tête HTTP CSP strict absent de vercel.json");
  assert(vc.headers.some((h) => h.source === "/(app.js|boot.js)"), "Cache immutable boot.js absent de vercel.json");

  for (const tok of ["CC_BAD_KEYS", "ccSafeStr", "CC_LAST", "864e5"]) {
    assert(js.includes(tok), `Garde-fou contenu manquant : ${tok}`);
  }
  const cbsStart = js.indexOf("function cleanBackupStr(");
  const cbsEnd = js.indexOf("function cleanBackupVal(");
  assert(cbsStart > 0 && cbsEnd > cbsStart, "cleanBackupStr introuvable");
  const cleanBackupStr = new Function(js.slice(cbsStart, cbsEnd) + "\nreturn cleanBackupStr;")();
  const dirty = "<img src=x onerror=alert(1)><details>ok</details> 3 < 5";
  const cleaned = cleanBackupStr(dirty, false);
  assert(!cleaned.includes("<img") && !cleaned.includes("<details") && !cleaned.includes("onerror="), "Balise dangereuse non supprimée par cleanBackupStr: " + cleaned);
  assert(cleaned.includes("ok 3 < 5"), "Inégalité mathématique altérée par cleanBackupStr: " + cleaned);

  const hardSql = fs.readFileSync(path.join(ROOT, "supabase", "migrations", "20261217160000_security_hardening.sql"), "utf8");
  for (const tok of ["SET search_path = ''", "REVOKE EXECUTE ON FUNCTION public.cap6_set_updated_at()", "ALTER TABLE public.cap6_content FORCE ROW LEVEL SECURITY"]) {
    assert(hardSql.includes(tok), `Durcissement SQL manquant : ${tok}`);
  }
  const priv = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8");
  assert(priv.includes("cap6_content") && priv.includes("24 heures"), "privacy.html doit documenter la vérification anonyme cap6_content");
});

test("30. Page de secours v284 (CSP par empreinte, sans unsafe-inline) et droit d'appel rls_auto_enable", () => {
  const fb = fs.readFileSync(path.join(ROOT, "dist", "cap-sixieme.html"), "utf8");
  const csp = (fb.match(/http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || "";
  assert(csp, "CSP absente de dist/cap-sixieme.html");
  assert(!/script-src[^;]*'unsafe-inline'/.test(csp), "dist/cap-sixieme.html autorise encore les scripts en ligne");
  const m = csp.match(/script-src 'self' 'sha256-([A-Za-z0-9+/=]+)'/);
  assert(m, "Empreinte sha256 absente de la CSP de dist/cap-sixieme.html");
  const inl = fb.match(/<script>([\s\S]*?)<\/script>/);
  assert(inl, "Script intégré absent de dist/cap-sixieme.html");
  const h = require("crypto").createHash("sha256").update(inl[1].replace(/\r\n?/g, "\n"), "utf8").digest("base64");
  assert.strictEqual(m[1], h, "L'empreinte de la CSP ne correspond pas au script intégré");
  assert.strictEqual((fb.match(/<script>/g) || []).length, 1, "Un seul script intégré attendu dans dist/cap-sixieme.html");
  const sql = fs.readFileSync(path.join(ROOT, "supabase", "migrations", "20261217170000_revoke_rls_auto_enable.sql"), "utf8");
  assert(sql.includes("REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated"), "REVOKE rls_auto_enable manquant");
  assert(sql.includes("to_regprocedure('public.rls_auto_enable()')"), "Garde d'existence rls_auto_enable manquante");
});

test("31. v285 : questions séparées par classe, croquis communs, indices propres, accueil simplifié", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  for (const tok of ["PORTEE_BLOCS", "function pourClasse(", "REVOIR_CLASSE_PRECEDENTE=false", "function indiceSpecifique(", "function mathsDessin(", "function v285SeriePill(", "Commencer ma journée", "Plus d’activités", "SEANCE_NB", "function v285LettresSeules(", "Les mots qui se ressemblent et le pluriel", "environ 20 minutes en tout"]) {
    assert(src.includes(tok), `Marqueur v285 manquant : ${tok}`);
  }
  assert(!src.includes("'5 à 10':'15 à 20'"), "L’accueil annonce encore 5 à 10 minutes");
  assert(!src.includes("Combo ×${Q.combo}"), "Le compteur « Combo » doit être remplacé par « Série »");
  assert(src.includes("'CE2 · Les fractions et la proportionnalité'"), "Libellé CE2_M3 non corrigé");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 285, "sw.js doit être en v285 ou plus");
  const app = fs.readFileSync(path.join(ROOT, "dist", "app.js"), "utf8");
  assert(app.includes("indiceSpecifique") || app.includes("Commencer ma journ"), "dist/app.js n'a pas été reconstruit en v285");
});

test("32. v286 : diplôme « waouh » en fin de séance et phrase de progrès Parent", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  for (const tok of ["async function v286DrawDiplome(", "function v286ShareDip(", "function v286DipFinCard(", "Envoyer à ma famille sur WhatsApp", "const V286_SITE='capsixieme.app'", "function v286Progres(", "LE PROGRÈS DE LA SEMAINE", "sans valeur officielle", "function v286Court(", "dans les quatre opérations"]) {
    assert(src.includes(tok), `Marqueur v286 manquant : ${tok}`);
  }
  assert(!src.includes("Envoyer à Papa"), "Le bouton doit s’adresser à toute la famille");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 286, "sw.js doit être en v286 ou plus");
  const app = fs.readFileSync(path.join(ROOT, "dist", "app.js"), "utf8");
  assert(app.includes("LE PROGRÈS DE LA SEMAINE") && app.includes("Envoyer à ma famille"), "dist/app.js n'a pas été reconstruit en v286");
});

test("33. v290 : vrai barème du CEPE (50/50/50/20) et séance complète enchaînée", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  for (const tok of ["{id:'CEPEB_T',t:'Exploitation de texte',min:75,max:50}", "{id:'CEPEB_E',t:'Éveil au milieu',min:60,max:50}", "{id:'CEPEB_O',t:'Orthographe',min:45,max:20}", "{id:'CEPEB_M',t:'Mathématiques',min:60,max:50}", "function cbTot170(", "function cbMoyPond(", "function cbSeqStart(", "function cbSeqCard(", "Commencer la séance complète", "const CB_PAUSE_MIN=10"]) {
    assert(src.includes(tok), `Marqueur v290 manquant : ${tok}`);
  }
  assert(!src.includes("' / 42,5'") && !src.includes("note*2.125"), "L’ancien barème 4 × 42,5 doit avoir disparu");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 290, "sw.js doit être en v290 ou plus");
  const app = fs.readFileSync(path.join(ROOT, "dist", "app.js"), "utf8");
  assert(app.includes("Commencer la séance complète") && app.includes("(dictée) sur 20, soit 170 points"), "dist/app.js n'a pas été reconstruit en v290");
});

test("34. v290 : reprise de la séance complète, sans rejouer une épreuve finie", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  for (const tok of ["function cbSeqDraft(", "function cbSeqFrozen(", "Reprendre l’épreuve en cours", "Cette épreuve est déjà finie dans ta séance", "Le chrono est arrêté : tu reprendras à la même question.", "q.seeds[id]"]) {
    assert(src.includes(tok), `Marqueur reprise v290 manquant : ${tok}`);
  }
  const app = fs.readFileSync(path.join(ROOT, "dist", "app.js"), "utf8");
  assert(app.includes("Reprendre l’épreuve en cours") && app.includes("Cette épreuve est déjà finie dans ta séance"), "dist/app.js n'a pas la reprise v290");
});

test("35. v288 : suivi des plantages sans donnée d'enfant", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  for (const tok of ["async function v288Envoie(", "function v288Nettoie(", "Signaler les plantages", "./api/obs-config", "$process_person_profile:false", "credentials:'omit'", "app:'cap-sixieme'"]) {
    assert(src.includes(tok), `Marqueur v288 manquant : ${tok}`);
  }
  const blk = src.slice(src.indexOf("async function v288Envoie("), src.indexOf("function v288Card("));
  for (const bad of ["S.quiz.qs", ".reponses", "res:", "prenom()"]) assert(!blk.includes(bad), `Le rapport ne doit pas contenir ${bad}`);
  assert(!src.includes("#test-plantage"), "L’adresse de test doit être retirée");
  assert(!/phx_[A-Za-z0-9]/.test(src) && !/phc_[A-Za-z0-9]{10}/.test(src), "Aucune clé PostHog ne doit être écrite dans le code");
  for (const f of ["vercel.json", "cap-sixieme.html"]) {
    const c = fs.readFileSync(path.join(ROOT, f), "utf8");
    assert(c.includes("https://eu.i.posthog.com"), `CSP connect-src sans PostHog dans ${f}`);
  }
  const { readObsConfig } = require(path.join(ROOT, "api", "obs-config.js"));
  assert(readObsConfig({}).enabled === false, "Sans clé, le suivi doit rester coupé");
  assert(readObsConfig({ POSTHOG_KEY: "phx_" + "a".repeat(30) }).enabled === false, "Une clé personnelle phx_ doit être refusée");
  const ok = readObsConfig({ POSTHOG_KEY: "phc_" + "b".repeat(30) });
  assert(ok.enabled === true && ok.host === "https://eu.i.posthog.com", "La clé projet phc_ doit être acceptée (hôte UE par défaut)");
  assert(readObsConfig({ POSTHOG_KEY: "phc_" + "b".repeat(30), POSTHOG_HOST: "https://evil.example.com" }).enabled === false, "Hôte non PostHog refusé");
  const priv = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8");
  assert(priv.includes("Rapports de plantage"), "L’avis de confidentialité doit parler des rapports de plantage");
  const app = fs.readFileSync(path.join(ROOT, "dist", "app.js"), "utf8");
  assert(app.includes("Signaler les plantages"), "dist/app.js n'a pas été reconstruit en v288/v291");
});

test("36. v294 : copie d’examen (texte ouvert, en-tête CEPE blanc)", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  for (const tok of ["function v294Fixe(", "function v294Entete(", "CEPE blanc · Cap Sixième", "Copie d’entraînement", "details.ltext.v294fixe"]) assert(src.includes(tok), `Marqueur v294 manquant : ${tok}`);
  const blk = src.slice(src.indexOf("function v294Fixe("), src.indexOf("function v294Entete("));
  assert(/CEPEB_O\|SUJETDICT_/.test(blk), "La dictée doit rester exclue");
  const head = src.slice(src.indexOf("function v294Entete("), src.indexOf("{const _vq294"));
  for (const bad of ["MINIST", "DIRECTION DES EXAMENS", "SESSION 20", "Numéro de table"]) assert(!head.toUpperCase().includes(bad.toUpperCase()), `L’en-tête ne doit pas imiter le sujet officiel : ${bad}`);
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 294, "sw.js doit être en v294 ou plus");
  const app = fs.readFileSync(path.join(ROOT, "dist", "app.js"), "utf8");
  assert(app.includes("CEPE blanc · Cap Sixième"), "dist/app.js n'a pas été reconstruit en v294");
});

test("37. v295 : rien ne déborde de l’écran (boutons longs)", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  const i = src.indexOf("v295-debord");
  assert(i > 0, "Bloc v295 manquant");
  const blk = src.slice(i, i + 900);
  assert(blk.includes(".btn,.btn.small,.card.hero .hero-cta{white-space:normal;max-width:100%"), "Les boutons doivent pouvoir passer à la ligne");
  assert(blk.includes(".row>*{min-width:0;max-width:100%}"), "Les éléments d’une rangée ne doivent pas dépasser");
  assert(src.indexOf("v295-debord") > src.indexOf(".btn.small{white-space:nowrap}"), "Le bloc v295 doit venir après l’ancienne règle nowrap");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 295, "sw.js doit être en v295 ou plus");
  const app = fs.readFileSync(path.join(ROOT, "dist", "app.js"), "utf8");
  assert(app.includes("v295-debord"), "dist/app.js n'a pas été reconstruit en v295");
});

test("38. v296 : l’image score s’affiche dans l’appli (plus d’écran blanc)", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  const i = src.indexOf("function shareCardPng(");
  assert(i > 0, "shareCardPng manquant");
  const fn = src.slice(i, src.indexOf("\nfunction ", i + 10));
  assert(fn.includes("scoreImgPreview(blob,opts)"), "shareCardPng doit passer par l’aperçu");
  assert(!fn.includes("navigator.share("), "shareCardPng ne doit plus ouvrir le partage système directement");
  assert(src.includes("function scoreImgPreview(blob,opts)"), "Aperçu de l’image manquant");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 296, "sw.js doit être en v296 ou plus");
  const app = fs.readFileSync(path.join(ROOT, "dist", "app.js"), "utf8");
  assert(app.includes("scoreImgView"), "dist/app.js n'a pas été reconstruit");
});

test("39. Pages publiques pour Google : chaque adresse du plan du site existe et se lit sans l’appli", () => {
  const sm = fs.readFileSync(path.join(ROOT, "dist", "sitemap.xml"), "utf8");
  const locs = [...sm.matchAll(/<loc>https:\/\/www\.capsixieme\.app\/([^<]*)<\/loc>/g)].map((m) => m[1]);
  for (const f of ["cepe-blanc.html", "programme-ce1.html", "programme-ce2.html", "programme-cm1.html", "programme-cm2.html"]) assert(locs.includes(f), `${f} absent du plan du site`);
  for (const f of locs) {
    const file = path.join(ROOT, "dist", f || "index.html");
    assert(fs.existsSync(file), `${f || "/"} est dans le plan du site mais absent de dist`);
    if (!f) continue;
    const html = fs.readFileSync(file, "utf8");
    assert(/<title>[^<]{20,}<\/title>/.test(html), `${f} : titre manquant`);
    assert(/<meta name="description" content="[^"]{60,}">/.test(html), `${f} : description manquante`);
    assert(html.includes(`<link rel="canonical" href="https://www.capsixieme.app/${f}">`), `${f} : adresse canonique fausse`);
    assert(!/<script(?![^>]*application\/ld\+json)/.test(html), `${f} : la page ne doit pas dépendre d’un script`);
  }
  const cm2 = fs.readFileSync(path.join(ROOT, "dist", "programme-cm2.html"), "utf8");
  assert((cm2.match(/<li>/g) || []).length >= 50, "programme-cm2.html : liste des leçons trop courte");
});

test("40. v297 : revue complète (copie, lien « Aller au contenu », messages visibles, partage sur ordinateur)", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  const uses = src.split("clipboard.writeText").length - 1;
  const inCopy = (() => { const i = src.indexOf("async function copyShare("); const f = src.slice(i, src.indexOf("\nfunction ", i + 10)); return f.split("clipboard.writeText").length - 1; })();
  assert(uses === inCopy, "toute copie doit passer par copyShare (sinon erreur non rattrapée si la copie est refusée)");
  assert(src.includes("closest('a.skip')"), "le lien « Aller au contenu » ne doit plus changer l’adresse");
  const z = +(src.match(/\.toast\{[^}]*z-index:(\d+)/) || [])[1];
  assert(z > 10050, "les messages doivent passer au-dessus des fenêtres");
  for (const fn of ["function shareBulletinPng(", "async function v286ShareDip("]) {
    const i = src.indexOf(fn); assert(i > 0, fn + " manquant");
    const body = src.slice(i, src.indexOf("navigator.share(", i));
    assert(body.includes("if(!isTouchDevice()){scoreImgPreview("), fn + " : sur ordinateur, l’image doit s’afficher avant tout partage");
  }
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 297, "sw.js doit être en v297 ou plus");
});

test("41. v298 : l'appareil photo de l'accueil ouvre la photo, et la phrase dit où va la photo", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  assert(src.includes("function openAvatarSheet("), "openAvatarSheet manquant");
  const i = src.indexOf("'aria-label':'Changer ma photo ou personnaliser mon avatar'");
  assert(i > 0 && src.slice(i, i + 300).includes("openAvatarSheet()"), "l'avatar de l'accueil doit ouvrir la fenêtre photo");
  assert(src.includes("La photo reste sur cet appareil. Elle n’est envoyée sur Internet que si un parent active la sauvegarde cloud."), "phrase sur la photo manquante");
  assert(!src.includes("reste enregistrée sur ton profil"), "ancienne phrase floue encore présente");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 298, "sw.js doit être en v298 ou plus");
});

test("42. v299 : accueil premium (habillage ajouté en dernier, chemin du jour en 3 tuiles)", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  assert(src.includes("st.id='v299premium'"), "habillage premium manquant");
  assert(src.includes(':root:not([data-world]) .card.hero'), "les univers achetés doivent garder leur décor");
  for (const c of ["cg-step s1", "cg-step s2", "cg-step s3"]) assert(src.includes(c), c + " manquant");
  assert(src.includes("function v299WeekLine(") && src.includes("go('parent')"), "la ligne « Cette semaine » doit ouvrir l’Espace Parent");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 299, "sw.js doit être en v299 ou plus");
});

test("43. v300/v302 : tuile « Mon petit ciné » en CE1 et CE2, « Ciné Zézé » en CM1", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  assert((src.match(/b2:'2 · Mon petit ciné'/g) || []).length === 2, "« Mon petit ciné » doit être en CE1 et CE2");
  assert((src.match(/b2:'2 · Ciné Zézé'/g) || []).length === 1, "« Ciné Zézé » doit être en CM1 seulement");
  assert(/CM1:\{[^}]*b2:'2 · Ciné Zézé'/.test(src), "la tuile CM1 doit s'appeler « Ciné Zézé »");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 300, "sw.js doit être en v300 ou plus");
});

test("44. v301 : la ligne « Cette semaine » compte aussi les entraînements", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  const i = src.indexOf("function v299WeekStats("); const f = src.slice(i, src.indexOf("\nfunction ", i + 10));
  assert(f.includes("S.entr") && f.includes("COFFRE_"), "les entraînements (hors coffre) doivent compter");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 301, "sw.js doit être en v301 ou plus");
});

test("45. v302 : version 302", () => {
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 302, "sw.js doit être en v302 ou plus");
});

test("46. v303 : textes de l'Espace Parent justes et cohérents", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  assert(!src.includes("return 'en '+c.charAt(0)"), "plus de « en la démocratie » : le titre de leçon va entre guillemets");
  assert(src.includes("dans la leçon « '+t+' »"), "phrase de progrès : « dans la leçon « … » »");
  assert(src.includes("const act=new Set([...st.done,...st.ans.map"), "l’alerte d’inactivité doit compter les entraînements");
  assert(!src.includes("dans l’espace parent peut l’aider à reprendre"), "l’alerte ne renvoie plus à l’espace parent depuis l’espace parent");
  assert(!/gForm\('le','la','le\/la'\)/.test(src), "plus de « le/la » : on écrit le prénom");
  assert(src.includes("une leçon ne peut pas être à la fois point fort et notion à revoir"), "bilan du dimanche cohérent");
  assert(src.includes("st3.id='v303titres'"), "titre lisible sur les décors photo");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 303, "sw.js doit être en v303 ou plus");
});

test("47. v304 : sujets officiels du CEPE (énoncés retapés, corrigés maison, sans texte d'auteur)", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  assert(src.includes("function sujetsOfficielsCard(") && /\[cbCard,sujetsOfficielsCard,(sujetsEntrCard,)?annalesCard\]/.test(src), "rubrique « Sujets officiels » dans les examens blancs");
  for (const id of ["M24", "E24", "M17", "E17"]) assert(src.includes("{id:'" + id + "',an:"), "sujet " + id + " manquant");
  assert(src.includes("ce ne sont pas des corrigés officiels"), "les corrigés sont présentés comme ceux de Cap Sixième");
  assert(!/fomesoutra/i.test(src.slice(src.indexOf("const SO_SVG"), src.indexOf("function sujetsOfficielsCard"))), "aucune reprise de Fomesoutra");
  assert(!src.includes("BIGTOGO") && !src.includes("Bictogo"), "pas de nom qui change avec le temps");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 304, "sw.js doit être en v304 ou plus");
});

test("48. v305 : 3 sujets d'entraînement CEPE complets (4 épreuves chacun, textes maison)", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  assert(src.includes("[cbCard,sujetsOfficielsCard,sujetsEntrCard,annalesCard]"), "rubrique des sujets d'entraînement");
  for (const n of [1, 2, 3]) for (const e of ["M", "E", "T", "D"]) assert(src.includes("{id:'S" + n + e + "',mat:"), "épreuve S" + n + e + " manquante");
  assert(src.includes("ce n’est pas un sujet officiel"), "présentés comme sujets d'entraînement");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 305, "sw.js doit être en v305 ou plus");
});

test("49. v306 : saisie des résultats des sujets CEPE, corrigé après validation, note dans l'Espace Parent", () => {
  const src = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  assert((src.match(/function openSujetOfficiel\(/g) || []).length === 1, "un seul afficheur de sujet");
  for (const id of ["M24","M17","S1M","S1E","S1T","S1D","S2M","S2E","S2T","S2D","S3M","S3E","S3T","S3D"]) assert(src.includes(" " + id + ":[") || src.includes("{" + id + ":[") || src.includes("\n " + id + ":["), "barème " + id + " manquant");
  assert(src.includes("Le corrigé s’ouvre quand tu as validé tes réponses"), "corrigé verrouillé avant validation");
  assert(src.includes("lecon:'SUJET_'+sid"), "la note est enregistrée comme un entraînement");
  assert(src.includes("function soParentCard("), "carte des notes dans l'Espace Parent");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 306, "sw.js doit être en v306 ou plus");
});

test("50. v307 : formulaire d'avis des testeurs (sans nom ni téléphone, insertion seule)", () => {
  const page = fs.readFileSync(path.join(ROOT, "avis.html"), "utf8"), js = fs.readFileSync(path.join(ROOT, "avis.js"), "utf8");
  assert(!/<script(?![^>]*src=)/i.test(page), "pas de script en ligne (CSP)");
  assert(!/t(e|é)l(e|é)phone"|name="nom"|type="tel"/i.test(page), "aucun champ nom ou téléphone");
  assert(js.includes("/rest/v1/cap6_avis") && js.includes("return=minimal"), "insertion seule dans cap6_avis");
  const sql = fs.readFileSync(path.join(ROOT, "supabase/migrations/20261218190000_cap6_avis.sql"), "utf8");
  assert(/enable row level security/.test(sql) && !/for select/i.test(sql), "RLS active, aucune lecture publique");
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
  assert((v.rewrites || []).some((r) => r.source === "/avis"), "adresse courte /avis");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 307, "sw.js doit être en v307 ou plus");
});

test("51. v308 : « Mon petit ciné » partout en CE1-CE2, opérations posées adaptées au CE1", () => {
  assert(/function cineNom\(\)\{const c=curClasse\(\);return \(c==='CE1'\|\|c==='CE2'\)\?'Mon petit ciné':'Ciné Zézé'\}/.test(html), "cineNom selon la classe");
  assert(html.includes("['cine','film',cineNom(),") && html.includes("ico('film'),cineNom()+' — Avec Merveille & Zézé'"), "onglet et titre de page suivent la classe");
  assert(!/épisode de Ciné Zézé et joue au jeu du marché pour compter/.test(html), "texte CE2 du chemin du jour");
  assert(html.includes("const ce2=['CE1','CE2'].includes(curClasse());"), "opérations posées : CE1 aussi en petits nombres");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 308, "sw.js doit être en v308 ou plus");
});

test("52. v309 : noms officiels des épreuves du CEPE (Éveil au milieu, Orthographe)", () => {
  assert(html.includes("{id:'CEPEB_E',t:'Éveil au milieu',") && html.includes("{id:'CEPEB_O',t:'Orthographe',"), "CEPE blanc");
  assert(!html.includes("'AEM : Histoire-Géo") && !html.includes("'Sujets d’AEM type CEPE'") && !html.includes("cbTitle='AEM · '"), "plus de « AEM » affiché");
  assert(["S1D","S2D","S3D"].every((id) => html.includes(`{id:'${id}',mat:'Orthographe',`)), "sujets d'entraînement : Orthographe");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 309, "sw.js doit être en v309 ou plus");
});

test("53. v310 : cases de réponse pour les exercices à relier, entourer, compléter (maths et éveil officiels)", () => {
  assert(html.includes("_C('a) Patron 1 (un carré et quatre triangles)',['cylindre','pyramide'],'pyramide')"), "M24 ex 2 : patrons");
  assert(html.includes("_C('b) 36 ha =',['3 600 a','3,6 a','360 a'],'3 600 a')"), "M24 ex 3 : relier");
  assert(html.includes("_C('1) La figure qui est un patron de cylindre',['A','B','C','D'],'D')"), "M17 ex 2");
  assert(html.includes("E24:[{pts:5,a:[") && html.includes("E17:[{pts:8,a:["), "éveil officiel exercice par exercice");
  assert(html.includes("'Sujets courts d’entraînement (1 heure)'"), "rubrique renommée");
});

test("54. v310 : division guidée par deux chiffres (4 niveaux, erreurs expliquées, suivi parent) et réponses rédigées tapées", () => {
  for (const tok of ["function openDivGuidee(", "function dvPlan(", "function dvExplique(", "function dvParentCard(", "AT_MIN={DIV2:'CM1',", "'Division guidée (2 chiffres)'", "Trop grand : ", "Trop petit : ", "On écrit 0 au quotient"]) assert(html.includes(tok), "manque " + tok);
  assert(html.includes("placeholder:'Écris ta réponse ici (recopie ce que tu as écrit sur ta feuille).'"), "case de réponse rédigée");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 310, "sw.js doit être en v310 ou plus");
});

test("55. v310 : sujets d'entraînement, une case par question rédigée et notation mixte", () => {
  assert(html.includes("const wrs=(g.self||g.sp)&&!g.dict?(g.w||[null])"), "cases de texte par question");
  assert(html.includes("_T('1) La maladie',['tuberculose'])"), "éveil 2017 sciences 3");
});

test("56. v311 : réponses rédigées, rédaction et dictée vérifiées par l'appli, sans parent", () => {
  for (const tok of ["function soEval(", "function soIdeas(", "function soRedac(", "function soDictee(", "_K=(l,g,n,ex)=>", "Note indicative de l’appli", "Tape la dictée pendant que l’adulte la lit"]) assert(html.includes(tok), "manque " + tok);
  assert(!/self:1,w:\[|,sp:14,w:|self:1,dict:1/.test(html), "plus de notation par le parent dans les sujets");
  assert([1,2,3].every((n) => html.includes(`S${n}D:[null,{pts:20,a:[_D(`)), "dictées comparées mot à mot");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 311, "sw.js doit passer en v311 ou plus");
});

test("57. v311 : fonds d'écran lisibles (plus de bande blanche, voile sombre sur l'accueil)", () => {
  assert(html.includes(":root[data-world] #view .card.hero h1{display:block;background:none;"), "pas de bande blanche sur « Salut … ! »");
  assert(html.includes("box-shadow:inset 0 0 0 2000px rgba(0,0,0,.30)"), "voile sombre sur la photo");
});

test("58. v312 : accueil épuré (chemin du jour sous le prénom, Zézé en bulle, étoiles dans le coin)", () => {
  for (const tok of ["function v312PathSteps(", "Ton chemin du jour", "v312-stars", "v312-zz", "Les 3 étapes faites = ton cadeau"]) assert(html.includes(tok), "manque " + tok);
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 312, "sw.js doit passer en v312");
});

test("59. v313 : soustraction guidée (compensation : +10 en haut, +1 en bas), voix, suivi parent", () => {
  for (const tok of ["function openSousGuidee(", "function sgPlan(", "function sgExplique(", "function sgParentCard(", "Soustraction guidée : où ça bloque", "J’ajoute 10 en haut", "['maths','SOUS','➖'"]) assert(html.includes(tok), "manque " + tok);
});

test("60. v314 : chaque case de réponse juste sous sa question dans les sujets", () => {
  for (const tok of ["function soPlace(", "function soMark(", "so-inl", "Quand tu as répondu sous chaque question"]) assert(html.includes(tok), "manque " + tok);
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 314, "sw.js doit passer en v314");
});

test("61. v315 : 2 nouvelles exploitations de texte (sujets 4 et 5), écrites par Cap Sixième, avec corrigés", () => {
  for (const tok of ["{id:'S4T'", "{id:'S5T'", " S4T:[null,", " S5T:[null,", "La saison des pluies", "Le match de l’amitié"]) assert(html.includes(tok), "manque " + tok);
});

test("62. v316 : atelier CE1 « comme dans mon manuel » (base 10, droite numérique, rangées, grille), sans retenue", () => {
  for (const tok of ["function openCe1Manuel(", "function c1mLine(", "function c1mB10(", "['maths','CE1_MANUEL'", "CE1_MANUEL:'CE2'", "k:'add',w:4", "k:'mdr',w:6", "k:'mdg',w:7", "k:'sub',w:9", "k:'gri',w:10"]) assert(html.includes(tok), "manque " + tok);
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 316, "sw.js doit passer en v316");
});

test("63. v316 : soustraction guidée « casser une dizaine » en CE1-CE2 (manuel S16), compensation gardée en CM", () => {
  for (const tok of ["function sgMeth(", "function sgPlanCasser(", "['CE1','CE2'].includes(curClasse())?'casser':'comp'", "Je casse une"]) assert(html.includes(tok), "manque " + tok);
  const grab = (start) => { const i = html.indexOf(start); assert(i >= 0, "manque " + start); const j = html.indexOf("\n", i); return html.slice(i, j); };
  const vm = require("vm"); const ctx = {};
  const src = [grab("const SG_COL=["), grab("const SG_COL1=["), html.slice(html.indexOf("function sgPlanCasser("), html.indexOf("function sgPhrase(")), html.slice(html.indexOf("function sgPlan(a,b,meth)"), html.indexOf("function sgPlanCasser("))].join("\n");
  vm.runInNewContext(src + "\nthis.c=sgPlanCasser;this.p=sgPlan;", ctx);
  const P = ctx.c(52, 18); const u = P.cols[0];
  assert(u.borrow && u.d === 4 && P.cols[1].x === 4 && P.cols[1].d === 3, "52 − 18 : le 5 devient 4, 12 − 8 = 4, 4 − 1 = 3");
  assert(u.steps.map(s => s.k).join(",") === "cmp,casse,dix,c", "étapes casser : " + u.steps.map(s => s.k).join(","));
  const Z = ctx.c(403, 178); assert(Z.cols[1].x === 9 && Z.cols[2].x === 3 && Z.res === 225, "403 − 178 : le 0 devient 9, le 4 devient 3");
  const C = ctx.p(52, 18); assert(C.cols[1].r === 1 && C.cols[1].yy === 2, "CM : compensation inchangée (1 + 1 en bas)");
});

test("64. v317 : semaines 15 (addition avec retenue, tableau c d u) et 25 (multiplication avec retenue) dans l’atelier CE1", () => {
  for (const tok of ["k:'adr',w:15", "k:'mur',w:25", "k:'sg16',w:16", "P.adr=()=>", "P.mur=()=>", "c’est 10 + combien ?", "c1m-tab"]) assert(html.includes(tok), "manque " + tok);
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 317, "sw.js doit passer en v317");
});

test("65. v318 : barre du bas lisible (« Accueil »), rubriques sur une rangée, un seul nom et un seul bouton par étape", () => {
  for (const tok of ["const ROUTES=[['aujourdhui','Accueil','home'],", "clamp(13px,.8125rem,14.5px)", "subtabs[aria-label=\"Rubriques du jour\"]", "v318-seance", "Pas de mini-CEPE aujourd’hui ? Fais ta séance du jour"]) assert(html.includes(tok), "manque " + tok);
  assert(!html.includes("'C’est parti ! · 5–10 min'"), "le bouton principal garde un seul nom");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 318, "sw.js doit passer en v318");
});

test("66. v319 : le texte du bouton principal passe à la ligne au lieu de déborder (gros texte)", () => {
  assert(html.includes(".card.hero .hero-cta,.v312-ctarow .hero-cta{white-space:normal!important"), "le bouton principal doit pouvoir passer à la ligne");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 319, "sw.js doit passer en v319");
});

test("67. v320 : les 3 numéros du chemin du jour dans une même colonne, hors des cadres", () => {
  for (const tok of [".v320-row{display:flex", "class:'v320-row'"]) assert(html.includes(tok), "manque " + tok);
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  assert(versionSW(sw) >= 320, "sw.js doit passer en v320");
});

test("68. v321 : chiffres 1, 2, 3 centrés dans leurs cercles (police rognée au chiffre)", () => {
  for (const tok of [".v312-path .v312-n>.v321-g{display:block;line-height:1;text-box:trim-both cap alphabetic}", "h('span',{class:'v321-g'},s.done?'✓':String(s.n))", "h('span',{class:'v321-g'},P.s1done?'✓':'1')", "letter-spacing:0!important"]) assert(html.includes(tok), "manque " + tok);
  assert(versionSW(sw) >= 321, "sw.js doit passer en v321");
});
test("69. v321 : rubriques du jour en grille de 3 par ligne sur téléphone, sans défilement", () => {
  for (const tok of ["/* v321 · toutes les rubriques visibles sur téléphone", "grid-template-columns:repeat(6,minmax(0,1fr))!important;overflow:visible!important", ".subtab:nth-child(4):nth-last-child(2){grid-column:2/span 2}", "overflow-wrap:normal;word-break:normal"]) assert(html.includes(tok), "manque " + tok);
});
test("70. v322 : tuiles des rubriques toutes de la même forme, la choisie ne change que de couleur", () => {
  for (const tok of ["/* v322 · même forme pour toutes les tuiles", "{grid-auto-rows:1fr!important;align-items:stretch!important}", "border-radius:14px!important;background:var(--surface-2)!important", "transform:none!important"]) assert(html.includes(tok), "manque " + tok);
  assert(versionSW(sw) >= 322, "sw.js doit passer en v322");
});
test("71. v323 : rubrique finie = coche verte + « Fait », plus de pastilles orange sur les tuiles", () => {
  for (const tok of ["const v323Fait=", "class:'subtab'+(v323Fait[id]?' v323-fait':'')", "h('span',{class:'v323-txt'},'Fait')", ".subtab .v323-ok{position:absolute", "/* v323 · rubrique finie = coche"]) assert(html.includes(tok), "manque " + tok);
  assert(!html.includes("badge?h('span',{class:'dot','aria-hidden':'true'},badge):null,badge?h('span',{class:'sr-only'},' (nouveau)')"), "pastilles encore présentes");
  assert(versionSW(sw) >= 323, "sw.js doit passer en v323");
});
test("72. v324 : parcours enchaîné depuis « Commencer ma journée » (séance → ciné en CE → jeu → fin)", () => {
  for (const tok of ["/* v324 · parcours enchaîné", "const v324K=()=>kidKey('cap6:parcours:'+today())", "v324Card('Ta séance est finie !',st)", "'Continuer ma journée'", "'Revenir à l’accueil'", "🎉 Ta journée est finie !", "function v324Erreurs()", "launchQuiz('REVUE',v324ErrQs())", "ROUTES.splice(ix,1)", "function v324Demain()", "'🐘 Demain avec Zézé'", "if(cl==='CM2'){const no=new Set();"]) assert(html.includes(tok), "manque " + tok);
  assert(html.indexOf("/* v324 · parcours enchaîné") < html.search(/try\{ccApplyStored\(\)\}catch\(e\)\{\}\r?\nboot\(\);/), "le bloc v324 doit précéder boot()");
  assert(versionSW(sw) >= 324, "sw.js doit passer en v324");
});
test("73. v328 : quiz Ciné Zézé, une mauvaise réponse ne reçoit plus de félicitations", () => {
  for (const tok of ["chosen===q.answer", "'La bonne réponse était : '+q.choices[q.answer]+'. '+cineExplication(g45Fem(q.praise))", "function cineExplication(t){"]) assert(html.includes(tok), "manque " + tok);
  const m = html.match(/function cineExplication\(t\)\{\r?\n return ([^\r\n]*);\r?\n\}/);
  assert(m, "cineExplication introuvable");
  const f = new Function("t", "return " + m[1]);
  const ps = [...html.matchAll(/praise:'([^']*)'/g)].map((x) => x[1]);
  assert(ps.length >= 36, "praise des 18 épisodes");
  for (const p of ps) {
    const e = f(p);
    assert(e.length > 15, "explication vide pour : " + p);
    assert(!/^(Bravo|Super|Génial|Exactement|Félicitations|Magnifique)\b/.test(e) && !/Tu (es|gères|connais)\b/.test(e), "félicitations restantes : " + e);
  }
  assert(versionSW(sw) >= 328, "sw.js doit passer en v328");
});
test("74. v332 : compteur anonyme (classe seule, sans prénom) + page admin protégée côté serveur", () => {
  for (const tok of ["/* ===== v332 · Compteur anonyme des élèves", "function v332Signal()", "'/rest/v1/rpc/cap6_signal'", "body:{p_appareil:id,p_classe:cl,p_version:cloudAppVersion()}", "localStorage.getItem('cap6cnt:off')!=='1'", "kidKey('cap6cnt:j')", "'Participer au comptage anonyme'"]) assert(html.includes(tok), "manque " + tok);
  const blk = html.slice(html.indexOf("/* ===== v332 · Compteur anonyme"), html.search(/try\{ccApplyStored\(\)\}catch\(e\)\{\}\r?\nboot\(\);/));
  assert(blk.length > 200 && !/prenom|S\.enfants|email/.test(blk.replace(/Aucun prénom[^']*'/, "")), "le signal ne doit rien envoyer d'autre que la classe");
  const sql = fs.readFileSync(path.join(ROOT, "supabase/migrations/20261222090000_cap6_compteur_admin.sql"), "utf8");
  for (const tok of ["create table if not exists public.cap6_presence", "primary key (appareil, jour)", "revoke all on table public.cap6_presence from public, anon, authenticated", "revoke all on table public.cap6_admins from public, anon, authenticated", "grant execute on function public.cap6_signal(text, text, text) to anon, authenticated", "revoke execute on function public.cap6_stats_admin() from public, anon", "grant execute on function public.cap6_stats_admin() to authenticated", "where a.user_id = auth.uid()", "errcode = '42501'", "set search_path = ''"]) assert(sql.includes(tok), "migration : manque " + tok);
  assert(!/prenom|display_name|email/i.test(sql.replace(/Aucun prénom, aucune réponse, aucun e-mail\./, "")), "la table de comptage ne garde aucun nom");
  const page = fs.readFileSync(path.join(ROOT, "admin.html"), "utf8"), ajs = fs.readFileSync(path.join(ROOT, "admin.js"), "utf8");
  assert(page.includes('name="robots" content="noindex, nofollow"') && page.includes('<script src="admin.js"></script>') && !/<script>/.test(page), "admin.html : noindex et aucun script en ligne (CSP)");
  new Function(ajs);
  assert(ajs.includes("/rest/v1/rpc/cap6_stats_admin") && ajs.includes("'Bearer '+token") && ajs.includes("sessionStorage") && !ajs.includes("localStorage"), "admin.js : appel authentifié, session dans l’onglet seulement");
  const priv = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8");
  assert(priv.includes("Comptage anonyme des élèves") && priv.includes("Participer au comptage anonyme") && !priv.includes("aucun outil de suivi analytique"), "privacy.html doit décrire le comptage");
  const v = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
  assert((v.rewrites || []).some((r) => r.source === "/admin" && r.destination === "/admin.html"), "adresse courte /admin");
  assert(fs.readFileSync(path.join(ROOT, "scripts/build.js"), "utf8").includes('"admin.html", "admin.js"'), "build : copier admin.html et admin.js");
  assert(versionSW(sw) >= 332, "sw.js doit passer en v332");
});
test("75. v347 : bandeau « Joyeux Noël » sur l'accueil, fermable, qui disparaît seul après le 10 janvier 2027", () => {
  const m = js.match(/const NOEL_FIN=Date\.UTC\(2027,0,11\);\r?\nfunction noelActif\(t\)\{[^\n]*\}/);
  assert(m, "noelActif introuvable");
  const noelActif = new Function(m[0] + "; return noelActif;")();
  assert(noelActif(Date.UTC(2026, 11, 24, 12)), "visible le 24 décembre 2026");
  assert(noelActif(Date.UTC(2027, 0, 1, 0)), "visible le 1er janvier 2027");
  assert(noelActif(Date.UTC(2027, 0, 10, 23, 59, 59)), "visible le 10 janvier 2027 à 23 h 59 (Abidjan)");
  assert(!noelActif(Date.UTC(2027, 0, 11, 0, 0, 0)), "caché dès le 11 janvier 2027 à 0 h (Abidjan)");
  assert(!noelActif(Date.UTC(2027, 5, 1)), "caché en juin 2027");
  const card = js.slice(js.indexOf("function noelCard(){"), js.indexOf("function updateCard(){"));
  assert(card.includes("S.todayTab!=='jour'") && card.includes("LS.get('cap6:noelFerme')"), "seulement sur l'onglet du jour et pas s'il a été fermé");
  assert(card.includes("'aria-label':'Fermer le message de Noël'"), "bouton fermer nommé");
  assert(card.includes("'Joyeux Noël ! 🎁'") && !/[⭐✨🌟]/u.test(card), "cadeau, pas d'étoile ni d'étincelles");
  assert(!/playSfx|speak|Audio|fetch\(|posthog|capture\(/i.test(card), "pas de son ni d'envoi");
  assert(js.includes("addSafe(noelCard,storageFullCard,updateCard,pwaCard,"), "affiché en haut de l'accueil");
  assert(versionSW(sw) >= 347, "sw.js doit passer en v347");
});
test("76. v349 : accueil simplifié (un grand bouton, deux entrées) sans perdre une seule activité", () => {
  const i = html.indexOf("/* ===== v349 · Accueil simplifié"), fin = html.search(/try\{ccApplyStored\(\)\}catch\(e\)\{\}\r?\nboot\(\);/);
  assert(i > 0 && i < fin, "le bloc v349 doit précéder boot()");
  const fin2 = html.indexOf("/* ── ", i);  // v350 : les blocs suivants (critique 42) ne font pas partie de l'accueil v349
  const blk = html.slice(i, fin2 > i && fin2 < fin ? fin2 : fin);
  // chaque ancienne rubrique, et chaque partie de « S'entraîner », garde une entrée
  const m = html.match(/const TABS=\[([\s\S]*?)\n \];/);
  assert(m, "liste des rubriques introuvable");
  const ids = [...m[1].matchAll(/\['([a-z]+)','[a-z]+',/g)].map((x) => x[1]).filter((x) => x !== "jour");
  assert(ids.includes("cepe") && ids.length === 5, "rubriques attendues : entrainer, cepe, cine, jeux, aventure ; lu : " + ids.join(", "));
  for (const id of ids) assert(blk.includes(`v349Aller('${id}'`) && new RegExp(`\\b${id}:`).test(blk), `la rubrique « ${id} » n'est plus accessible`);
  for (const id of ["lecon", "ateliers", "ecrire"]) assert(blk.includes(`v349Aller('entrainer','${id}')`), `« S'entraîner » : la partie ${id} n'est plus accessible`);
  for (const fn of ["startMaths", "startFrancais", "startEveil", "startDictee", "openDicteeAudio()", "startEdhc", "startPasserelle(cl,'eveil')", "startPasserelle(cl)"]) assert(blk.includes(fn), "quiz par matière : manque " + fn);
  // chaque image de l'accueil existe, reste légère et peut être gardée hors ligne
  const imgs = [...blk.matchAll(/(?:v349Tuile\(|\bt\(|\[+)'([a-z]+\d?)',/g)].map((x) => x[1]).filter((x) => !/^(Séance)$/.test(x));
  assert(new Set(imgs).size >= 20, "images de l'accueil lues : " + new Set(imgs).size);
  for (const n of new Set(imgs)) {
    const f = path.join(ROOT, "images_accueil", n + ".webp");
    assert(fs.existsSync(f), "image manquante : " + n + ".webp");
    assert(fs.statSync(f).size < 100 * 1024, "image trop lourde : " + n);
  }
  // hors ligne : les images de l'accueil de base sont gardées d'avance, les autres à la première visite
  for (const n of ["matin1", "quiz", "autres"]) assert(sw.includes(`"./images_accueil/${n}.webp"`), "image absente de sw.js : " + n);
  assert(blk.includes("i.src='./images_accueil/matin1.webp'"), "image de secours de la scène");
  assert(!/✨/.test(blk), "pas d'étincelles");
  assert(blk.includes("prefers-reduced-motion:reduce") && blk.includes("prefers-reduced-motion:no-preference"), "respecter « réduire les animations »");
  for (const tok of ["'Quiz par matière'", "'Autres activités'", "'Ma séance du\\u00a0jour'", "Mes 3 étapes du jour : ", "'Finis ta séance pour lire la suite.'", "v349Plus(_vt349.apply(this,arguments))"]) assert(blk.includes(tok), "manque " + tok);
  assert(!/LS\.(set|del)|localStorage|Store\./.test(blk), "le nouvel accueil n'écrit ni n'efface aucun progrès");
  assert(html.includes("&&v349Parent())v349Retour();"), "la touche Retour du téléphone doit remonter d'une page");
  assert(versionSW(sw) >= 349, "sw.js doit passer en v349");
});
test("77. v351 : une couleur et une icône par matière, la même partout, avec un texte lisible", () => {
  const i = html.indexOf("/* ===== v351 · Une couleur"), blk = html.slice(i, html.indexOf("/* ── ", i));
  assert(i > 0, "bloc v351 introuvable");
  const pal = {}; for (const x of blk.matchAll(/\b([a-z]+):\['(#[0-9A-F]{6})','(#[0-9A-F]{6})','([a-z]+)'\]/g)) pal[x[1]] = { fond: x[2], bord: x[3], ic: x[4] };
  const mats = ["maths", "fr", "eveil", "dictee", "edhc"];
  for (const m of mats) assert(pal[m], "couleur manquante : " + m);
  assert(new Set(mats.map((m) => pal[m].fond)).size === 5 && new Set(mats.map((m) => pal[m].ic)).size === 5, "chaque matière doit avoir sa couleur et son icône");
  const lum = (c) => [1, 3, 5].map((k) => parseInt(c.slice(k, k + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((a, v, k) => a + v * [0.2126, 0.7152, 0.0722][k], 0);
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [m, c] of Object.entries(pal)) {
    assert(ratio("#13251B", c.fond) >= 6, `texte trop peu contrasté sur ${m}`);
    assert(blk.includes("\n " + c.ic + ":'<") || blk.includes("\r\n " + c.ic + ":'<"), "icône manquante : " + c.ic);
  }
  for (const m of [...blk.matchAll(/v349Tuile\(.*?\bm:'([a-z]+)'/g)].map((x) => x[1])) assert(pal[m], "tuile sans couleur : " + m);
  for (const [m, c] of [["maths", "maths"], ["fr", "fr"], ["edhc", "edhc"], ["sci", "eveil"], ["hg", "eveil"], ["histoire", "eveil"], ["geo", "eveil"]])
    assert(html.includes(`.card[data-subj="${m}"]`) && new RegExp(`\\[data-subj="${m}"\\][^{]*\\{border-top-color:${pal[c].fond}\\}`).test(html), "couleur différente dans l'écran de la question : " + m);
  assert(!/LS\.(set|del)|localStorage|Store\./.test(blk), "les couleurs n'écrivent ni n'effacent aucun progrès");
  assert(versionSW(sw) >= 351, "sw.js doit passer en v351");
});
test("78. v352 : les icônes des tuiles ne couvrent jamais l'image (Merveille et Zézé restent visibles)", () => {
  const regles = [...html.matchAll(/\.v350-ics(?:\.plusieurs)?\{([^}]*)\}/g)].map((x) => x[1]);
  assert(regles.length >= 3, "règles .v350-ics introuvables");
  for (const r of regles) assert(!/margin[^;]*-\d|position:absolute|translate/.test(r), "une icône remonte sur l'image : " + r);
});
test("80. v354 : Zézé réagit au quiz sans rien cacher, sans tristesse, avec l'illustration derrière la carte et un secours", () => {
  const i = html.indexOf("/* ===== v354 · Zézé vit le quiz"), blk = html.slice(i, Math.min(...[html.indexOf("try{ccApplyStored()}", i), html.indexOf("/* ── ", i)].filter(k => k > i)));  // v355 : s'arrête aux blocs de la critique 43
  assert(i > 0, "bloc v354 introuvable");
  for (const p of ["'joie'", "'courage'", "'calme'"]) assert(blk.includes(p), "pose absente : " + p);
  assert(!/'sad'|triste/.test(blk.replace(/jamais triste/, "")), "Zézé ne doit jamais être triste après une erreur");
  assert(!/new Audio|playSfx/.test(blk), "aucun son ajouté");
  assert((blk.match(/position:fixed/g) || []).length === 2 && /body\.v354-large \.v354-sol\{position:fixed/.test(blk) && /\.v354-fond\{display:none;position:fixed;z-index:-1;[^}]*pointer-events:none/.test(blk), "calques fixes : le lieu derrière tout, sans prise au doigt, et Zézé à côté de la carte sur ordinateur seulement");
  assert(/body\.v354 \.card\[data-subj\]\{background:var\(--surface\)/.test(blk), "la question doit rester sur une carte unie");
  let poids = 0;
  for (const n of ["basilique", "zeze_repos", "zeze_danse", "zeze_encourage", "zeze_bras"]) {
    const f = path.join(ROOT, "images_quiz", n + ".webp");
    assert(fs.existsSync(f), "image du quiz absente : " + n);
    const t = fs.statSync(f).size; poids += t;
    assert(t < (/danse|encourage/.test(n) ? 340 : 130) * 1024, "image du quiz trop lourde : " + n);
    /* Zézé est dans le lot hors ligne ; sa danse et les lieux sont gardés dès le premier quiz en ligne (lot limité à 19 Mo) */
    if (/^zeze_/.test(n)) assert(new RegExp(`"\\./images_quiz/${n}\\.webp": \\d+`).test(sw), "image de Zézé corrigée, mais les téléphones gardent l'ancienne : " + n);
    if (/^zeze_[rb]/.test(n)) assert(sw.includes(`"./images_quiz/${n}.webp"`), "image de Zézé absente du mode hors ligne : " + n);
  }
  {
    /* chaque film : une durée par vue montrée, des vues qui existent, un point pour les accessoires sur chacune */
    const f = (k) => new Function("return " + blk.match(new RegExp("const " + k + "=(\\{[\\s\\S]*?\\r?\\n tetes:.*\\});\\r?\\n"))[1])();
    for (const k of ["V354_DANSE", "V354_COURAGE"]) { const d = f(k), S = d.suite || d.ms.map((_, i) => i); assert(S.length === d.ms.length && Math.max(...S) === d.tetes.length - 1, k + " : vues et durées ne correspondent pas"); }
  }
  assert(poids < 960 * 1024, "images du quiz trop lourdes au total");
  assert(/onerror=\(\)=>\{delete V354_IM\[n\];fin\(false\)\}/.test(blk) && /html:V353_D\[k\]/.test(blk), "si une image manque, le dessin d'origine doit rester");
  assert(/Q\.examMode\)\{v354Fond\(''\);return w\}/.test(blk), "pas de Zézé pendant une copie d'examen");
  const rm = blk.indexOf("@media (prefers-reduced-motion:no-preference){"), fin = blk.indexOf("@keyframes v353calme");
  assert(rm > 0 && fin > rm, "les animations doivent respecter « réduire les animations »");
  assert(!/animation:(?!none)/.test(blk.slice(0, rm)) && !/animation:/.test(blk.slice(fin)), "une animation échappe au réglage « réduire les animations »");
  assert((html.match(/focusSansIndice\(/g) || []).length === 3 && !/\.choice:not\(\[disabled\]\)[^;]{0,60};if\(nx\)/.test(html), "après une erreur, le cadre du clavier ne doit pas se poser sur une réponse");
  assert(!/v353danse[^;}]*infinite/.test(blk) && /if\(i<n-1\)requestAnimationFrame\(pas\)/.test(blk), "la danse doit s'arrêter toute seule");
  assert(/!vif\|\|matchMedia\('\(prefers-reduced-motion:reduce\)'\)\.matches/.test(blk), "la danse doit respecter « réduire les animations »");
  assert(/\.v353-sol\{[^}]*padding-right:100px/.test(blk), "la place de Zézé doit être réservée sur le bandeau");
  assert(!html.includes("zezeQuizCoach"), "l'ancien bandeau de Zézé doit être remplacé, pas doublé");
  assert(!/✨|LS\.(set|del)|localStorage|Store\./.test(blk.replace(/LS\.set\('cap6:lieu(xvus)?'/g, "")), "ni étincelles, ni écriture dans les progrès (sauf le tour des lieux)");
  const lieux = [...(blk.match(/const V354_LIEUX=\{([^\n]*)\};/) || ["", ""])[1].matchAll(/(\w+):\{/g)].map((m) => m[1]);
  assert(lieux.length >= 8, "huit lieux au moins dans le tour des quiz");
  for (const n of lieux) { const f = path.join(ROOT, "images_quiz", n + ".webp"); assert(fs.existsSync(f) && fs.statSync(f).size < 130000, `images_quiz/${n}.webp : absente ou trop lourde`); }
  assert(versionSW(sw) >= 354, "sw.js doit passer en v354");
});
test("81. v356 : le fond acheté entre dans le tour des lieux, et les blocs du quiz restent transparents sur tous les fonds", () => {
  const f = html.match(/function v354Lieu\(Q\)\{[\s\S]*?return Q\.lieu=n\}/), l = html.match(/const V354_LIEUX=\{[^\n]*\};/);
  assert(f && l, "v354Lieu introuvable");
  const tour = (monde, enLigne) => { const m = {}; const g = new Function("LS", "mondeAchete", "navigator", "S", l[0] + f[0] + ";return v354Lieu")({ get: (k) => m[k], set: (k, v) => { m[k] = v; } }, () => monde, { onLine: enLigne }, {}); return Array.from({ length: 18 }, () => g({})); };
  const sans = tour("", true), avec = tour("bg_savane", true);
  assert(!sans.includes("univers") && new Set(sans).size === 8, "sans fond acheté : les huit lieux seulement");
  assert(new Set(avec.slice(0, 9)).size === 9 && avec.filter((x) => x === "univers").length === 2, "le fond acheté doit passer une fois par tour, comme chaque lieu");
  assert(avec[0] !== "univers" && avec.every((x, i) => !i || x !== avec[i - 1]), "un décor différent à chaque quiz");
  assert(tour("bg_savane", false).every((x) => x === "univers"), "sans Internet et sans lieu déjà reçu, le fond acheté sert");
  assert(/Q&&!S\.result&&!Q\.examMode&&S\.route==='aujourdhui'&&v354Lieu\(Q\)!=='univers'\)w=''/.test(html), "hors du quiz et pendant un examen, le fond acheté reste");
  assert(!/data-world\][^{}]*\.verre[^{}]*\{background:var\(--surface\)/.test(html), "avec un fond acheté, la question et A, B, C ne doivent pas redevenir blancs");
  const va = +(html.match(/@supports \(\(backdrop-filter[^{]*\{:root\{--va:([.\d]+)/) || [])[1];
  assert(va >= 0.45 && va <= 0.6, "transparence du verre hors des limites lisibles : " + va);
  for (const m of ["bg_etoiles", "bg_galaxie"]) assert(new RegExp(`:root\\[data-theme\\]\\[data-world="${m}"\\]\\{--vt:\\d`).test(html), "verre foncé absent pour " + m);
  assert(/(^|\n)body\.in-quiz \.tabs\{display:none\}/.test(html), "les onglets ne doivent pas rester coupés sous l'en-tête pendant un quiz");
});
test("82. v359 : brûlure (l'adulte avant les 20 minutes d'eau), sujets officiels (unités, rangement de décimaux), Maire en CE2", () => {
  const br = (html.match(/\{t:'Une brûlure'[^\n]*?steps:\[([^\]]*)\]/) || [])[1] || "";
  const pas = br.split("','");
  const iA = pas.findIndex((x) => /adulte/.test(x)), iE = pas.findIndex((x) => /eau fraîche/.test(x));
  assert(iA > 0 && iE > iA && /20 minutes/.test(pas[iE]), "brûlure : s'éloigner, appeler un adulte, puis 20 minutes d'eau fraîche");
  const a = html.indexOf("const _N=(l,v,u)"), b = html.indexOf("/* v313 · chaque case de réponse juste", a);
  assert(a > 0 && b > a, "correcteur des sujets introuvable");
  const nf = (n) => String(n).replace(".", ",");
  const { SO_A, soEval } = new Function("nf", "SE_DICT", "S", "h", html.slice(a, b) + ";return{SO_A,soEval}")(nf, [{}, {}, {}, {}, {}], {}, () => null);
  const note = (sid, deb, v) => soEval(SO_A[sid].filter(Boolean).flatMap((e) => e.a || []).find((x) => x.l.startsWith(deb)), v).f;
  for (const [sid, l, v] of [["S1M", "a) 25", "900"], ["S1M", "a) 25", "900 F"], ["S1M", "a) 25", "900 FCFA"], ["S2M", "a) Longueur", "31,4 cm"], ["S2M", "b) Aire", "78,5 cm²"], ["M24", "a) Nombre", "6 parts"], ["M17", "45 hg", "4,5 kg"], ["M17", "320 min", "5 heures 20 minutes"], ["S1M", "c) Ordre", "0,07 ; 0,7 ; 0,707 ; 0,77"], ["S1M", "c) Ordre", "0,07 < 0,7 < 0,707 < 0,77"]]) assert.strictEqual(note(sid, l, v), 1, `« ${v} » doit être juste (${sid} ${l})`);
  for (const [sid, l, v] of [["S1M", "a) 25", "900 kg"], ["S1M", "a) 25", "90 F"], ["S2M", "a) Longueur", "31,4 m"], ["S2M", "b) Aire", "78,5 cm"], ["M24", "a) Nombre", "6 livres"], ["M24", "a) 15 %", "300 F"], ["M17", "45 hg", "45 kg"], ["S1M", "c) Ordre", "0,07 ; 0,707 ; 0,7 ; 0,77"], ["S1M", "c) Ordre", "0,77 ; 0,707 ; 0,7 ; 0,07"]]) assert.strictEqual(note(sid, l, v), 0, `« ${v} » ne doit pas être juste (${sid} ${l})`);
  assert(!html.includes("Qui choisit le Maire et les conseillers municipaux"), "les habitants n'élisent pas directement le Maire");
  assert(versionSW(sw) >= 359, "sw.js doit passer en v359");
});
test("83. v360 : relecture complète (secours, indices selon la classe, images, version)", () => {
  const sec = html.slice(html.indexOf("const SECOURS=["), html.indexOf("const SECOURS_NUM="));
  for (const n of ["Un saignement de nez", "Une coupure", "Une morsure de serpent", "Quelqu’un qui se noie", "La diarrhée"]) {
    const st = (sec.match(new RegExp("\\{t:'" + n + "'[^\\n]*?steps:\\[([^\\]]*)\\]")) || [])[1] || "";
    assert(/adulte|maître/.test(st.split("','").slice(0, 2).join(" ")), `${n} : prévenir un adulte dès le début`);
  }
  const f = html.slice(html.indexOf("function ceNumQ("), html.indexOf("// F2 · « mes dernières leçons »"));
  const mk = (seq) => ({ pick: () => seq.op, int: () => seq.v.shift() });
  const ceNumQ = new Function("num", "nf", f + ";return ceNumQ")((p, a, h) => ({ p, a, h }), String);
  assert(/asse une dizaine/.test(ceNumQ("CE1", mk({ op: "−", v: [52, 17] })).h), "CE1 : casser une dizaine");
  assert(!/asse une dizaine|trop petit/.test(ceNumQ("CE1", mk({ op: "−", v: [59, 17] })).h), "CE1 : rien à casser");
  assert(/ajoute 10 en haut et 1 au rang suivant en bas/.test(ceNumQ("CM1", mk({ op: "−", v: [4000, 1450] })).h), "CM1 : compensation");
  assert(!/pense à l’emprunt/.test(html), "« emprunt » n'est plus dans les indices");
  assert(/hgPicFor\(q\)\{if\(q&&\/combien de poumons/.test(html), "l'image ne donne plus le nombre de poumons");
  assert(!/La régularité est \+/.test(html), "CE1 : « le saut »");
  assert(versionSW(sw) >= 360, "sw.js doit passer en v360");
});
test("84. v361 : onze points choisis (orange, Javel, menus des sujets, IGR, version)", () => {
  assert(!/[Rr]alentir et (?:se préparer à )?s’arrêter|ralentir\/s’arrêter/.test(html), "feu orange : une seule règle (arrêt, sauf si freiner devient dangereux)");
  assert(/\['Je traverse si je ne vois pas de voiture\.',0,/.test(html), "traverser au rouge est classé dangereux");
  assert(!/javelliser/.test(html), "eau de Javel : le geste est celui d'un adulte");
  const f = html.slice(html.indexOf("function soMenu(it,g){"), html.indexOf("function soEval(it,val){"));
  const soMenu = new Function(f + ";return soMenu")();
  const o = ["la bouche", "l’œsophage", "l’estomac", "l’intestin grêle", "le gros intestin"];
  const g = { a: o.map((v) => ({ k: "c", o, v })) };
  const m = soMenu(g.a[0], g);
  assert(m.length === 5 && o.every((x) => m.includes(x)) && String(m) !== String(o), "menu : tous les choix, sans donner l'ordre");
  const abc = ["a", "b", "c"], h = { a: abc.map((v) => ({ k: "c", o: abc, v })) };
  assert(String(soMenu(h.a[0], h)) !== String(abc), "menu : jamais dans l'ordre de la réponse");
  assert(!/IGR, taxe de marché/.test(html), "épisode 18 : impôt sur les salaires");
  assert(versionSW(sw) >= 361, "sw.js doit passer en v361");
});
test("85. v362 : fiches du maître sans code (fractions, tableaux, figures, choix et corrigé)", () => {
  assert(!/escH\(ev\.q\)/.test(html), "l'énoncé calculé ne doit plus être échappé");
  const f = html.slice(html.indexOf("function traceSurPapier(q)"), html.indexOf("function openFichePrepPnapas("));
  const ex = new Function("esc", f + ";return fichePrepEx")((x) => String(x).replace(/</g, "&lt;"));
  const a = ex({ p: 'Calcule : <span class="frac"><span>1</span><span>2</span></span>', type: "frac", a: 0.5, at: "1/2" });
  assert(a.q.includes('<span class="frac">') && a.a === "1/2", "fraction gardée");
  const b = ex({ p: "Quel mot ?", type: "qcm", ch: ["x", "y", "z"], a: "y", at: "y" });
  assert(/a\) x.*b\) y.*c\) z/.test(b.q) && b.a === "b) y", "choix affichés, bonne lettre au corrigé");
  const c = ex({ type: "trace", p: "", at: "", a: null, task: { kind: "poly", p: "Trace un carré.", e: "4 côtés égaux." } });
  assert(c.q === "Trace un carré." && c.a === "4 côtés égaux.", "figure à tracer : énoncé et conseil");
  assert(versionSW(sw) >= 362, "sw.js doit passer en v362");
});
test("86. v364 : CE1, première série du programme officiel (vocabulaire, grammaire, conjugaison, maths)", () => {
  const f6 = html.slice(html.indexOf("{id:'CE1_F6'"), html.indexOf("{id:'CE1_S1'"));
  const q6 = [...f6.matchAll(/^   (\[".*\]),?$/gm)].map((m) => JSON.parse(m[1]));
  const a = html.indexOf("const ADD6="), b = html.indexOf(";\n", a);
  const ADD6 = new Function(html.slice(a, b) + ";return ADD6")();
  assert(q6.length === 20 && ADD6.CE1_F4.length === 14 && ADD6.CE1_F5.length === 16, "20 questions de vocabulaire, 14 de grammaire, 16 de conjugaison");
  for (const [p, ch, e] of [...q6, ...ADD6.CE1_F4, ...ADD6.CE1_F5]) {
    assert(p && ch.length === 3 && new Set(ch).size === 3 && e && !/'|undefined/.test(p + ch.join("") + e), `question incomplète : ${p}`);
  }
  assert(/CE1_F6:'Les mots de tous les jours'/.test(html) && /CE1_F6:\['Les mots se rangent/.test(html), "leçon de vocabulaire : titre court et résumé de l'enfant");
  const g = html.slice(html.indexOf(" const c1Montre="), html.indexOf("CE1_M2:[", html.indexOf("const GEN_CE=({")));
  assert(/<svg viewBox="0 0 200 200"/.test(g) && /q\.pic=c1Montre\(h,m\)/.test(html), "la montre est dessinée avec la question de l'heure");
  assert(/25 leçons de CE1/.test(html) && /Les 25 leçons de CE1/.test(fs.readFileSync(path.join(ROOT, "programme-ce1.html"), "utf8")), "25 leçons annoncées partout");
  assert(versionSW(sw) >= 364, "sw.js doit passer en v364");
});
test("87. v365 : CE1 dans l'ordre du programme officiel, semaine par semaine", () => {
  const a = html.indexOf("const C1_GARDE="), b = html.indexOf("let c1Jour=null", a);
  assert(a > 0 && b > a, "bloc v365 présent");
  const { C1_OUV, C1_SEM, c1SemQ, C1_CAL } = new Function(html.slice(a, b) + ";return {C1_OUV,C1_SEM,c1SemQ,C1_CAL}")();
  assert(C1_OUV.CE1_F6 === 3 && C1_OUV.CE1_F4 === 3 && C1_OUV.CE1_F5 === 8, "vocabulaire et grammaire en semaine 3, conjugaison en semaine 8");
  const f6 = html.slice(html.indexOf("{id:'CE1_F6'"), html.indexOf("{id:'CE1_S1'"));
  const q6 = [...f6.matchAll(/^   (\[".*\]),?$/gm)].map((m) => JSON.parse(m[1]));
  const i = html.indexOf("const ADD6="), ADD6 = new Function(html.slice(i, html.indexOf(";\n", i)) + ";return ADD6")();
  const sem = (id, q) => c1SemQ(id, q[0], q[1][0], q[2]);
  assert(String(q6.map((q) => sem("CE1_F6", q))) === "3,4,5,6,8,9,10,11,13,14,15,16,18,19,20,21,23,24,25,26", "un thème de vocabulaire par semaine de cours");
  assert(String(ADD6.CE1_F4.map((q) => sem("CE1_F4", q))) === "4,4,4,8,10,11,13,14,15,16,18,20,21,23", "grammaire : semaines du guide");
  assert(String(ADD6.CE1_F5.map((q) => sem("CE1_F5", q))) === "4,5,13,15,15,16,16,18,18,19,20,21,23,24,25,26", "conjugaison : le futur en semaine 18, le passé composé en semaine 23");
  assert(c1SemQ("CE1_M4", "Le maître partage 12 cahiers entre 3 équipes. Combien pour chaque équipe ?", "4 cahiers", "") === 22, "partage en semaine 22");
  assert(c1SemQ("CE1_M8", "Petite aiguille entre 6 et 7, grande aiguille sur 11. Quelle heure est-il le matin ?", "6 h 55 min", "") === 17, "heure en semaine 17");
  for (const id in C1_OUV) assert(id === "CE1_F1" || id.startsWith("CE1_F") || C1_CAL[id][0] === C1_OUV[id], `première semaine de ${id}`);
  assert(/if\(cid!=='CE1'\)return _cldV365\.apply\(this,arguments\)/.test(html), "les autres classes gardent l'ancienne règle");
  assert(versionSW(sw) >= 365, "sw.js doit passer en v365");
});
test("89. v372 : CE2, première série du programme officiel (vocabulaire, orthographe, grammaire, conjugaison)", () => {
  const f7 = html.slice(html.indexOf("{id:'CE2_F7'"), html.indexOf("{id:'CE2_S1'"));
  const q7 = [...f7.matchAll(/^   (\[".*\]),?$/gm)].map((m) => JSON.parse(m[1]));
  const a = html.indexOf("const ADD7="), b = html.indexOf(";\n", a);
  const ADD7 = new Function(html.slice(a, b) + ";return ADD7")();
  const n = Object.fromEntries(Object.entries(ADD7).map(([k, v]) => [k, v.length]));
  assert(q7.length === 20, "20 questions de vocabulaire, une par thème");
  assert(JSON.stringify(n) === '{"CE2_F1":4,"CE2_F2":10,"CE2_F3":21,"CE2_F4":1,"CE2_F5":34}', "70 questions ajoutées aux leçons de français");
  const vus = new Set();
  for (const [p, ch, e] of [...q7, ...Object.values(ADD7).flat()]) {
    assert(p && ch.length === 3 && new Set(ch).size === 3 && e && !/'|undefined/.test(p + ch.join("") + e), `question incomplète : ${p}`);
    assert(!vus.has(p), `question en double : ${p}`);
    vus.add(p);
  }
  assert(/CE2_F7:'Les mots pour bien vivre'/.test(html) && /CE2_F7:\['Les mots se rangent/.test(html), "leçon de vocabulaire : titre court et résumé de l'enfant");
  assert(/22 leçons de CE2/.test(html) && /Les 22 leçons de CE2/.test(fs.readFileSync(path.join(ROOT, "programme-ce2.html"), "utf8")), "22 leçons annoncées partout");
  assert(versionSW(sw) >= 372, "sw.js doit passer en v372");
});
test("88. v366 : CE1, les séances de maths qui demandent un dessin", () => {
  const a = html.indexOf("const C1D={"), b = html.indexOf("{const mkq=", a), c = html.indexOf("/* semaine de chaque question nouvelle", b);
  assert(a > 0 && b > a && c > b, "bloc v366 présent");
  const va = html.indexOf("const C1_GARDE="), vb = html.indexOf("let c1Jour=null", va), sa = html.indexOf("C1_SEM.CE1_M1.unshift", c), sb = html.indexOf("[['CE1_M1',10]", sa);
  const rng = (n) => { const f = () => ((n = (n * 1103515245 + 12345) % 2147483648) / 2147483648); return { f, int: (x, y) => x + Math.floor(f() * (y - x + 1)), pick: (L) => L[Math.floor(f() * L.length)], shuffle: (L) => { L = L.slice(); for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(f() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; } return L; } }; };
  const G = {}, ids = ["CE1_M02", "CE1_M1", "CE1_M2", "CE1_M3", "CE1_M7", "CE1_M8"]; ids.forEach((id) => { G[id] = () => null; });
  const { c1Dessin, c1SemQ } = new Function("G", "stripHtml", "esc", "nf", "c1MontreG", "hintFor", html.slice(va, vb) + html.slice(a, c) + html.slice(sa, sb) + ";return {c1Dessin,c1SemQ}")(G, (x) => String(x).replace(/<[^>]*>/g, ""), (x) => String(x), (x) => String(x).replace(/\B(?=(\d{3})+(?!\d))/g, "\u202f"), () => "<svg></svg>", () => "");
  const R = rng(7), sem = {}; let dessins = 0;
  for (const id of ids) for (let i = 0; i < 1500; i++) {
    const q = G[id](R); if (!q) continue;
    assert(q.ch.length === 3 && new Set(q.ch).size === 3 && q.ch.includes(q.a), "trois choix différents, dont la bonne réponse : " + q.p);
    assert(q.p.length <= 168, "énoncé trop long pour la révision : " + q.p);
    const d = c1Dessin(q.p);
    if (d) { dessins++; assert(!/NaN|undefined/.test(d), "dessin cassé : " + q.p); assert(!(d.match(/aria-label="([^"]*)"/) || [])[1].includes(q.a), "le texte de remplacement donne la réponse : " + q.p); }
    if (id !== "CE1_M02") (sem[id] = sem[id] || new Set()).add(c1SemQ(id, q.p, q.a, q.e));
  }
  assert(dessins > 2000, "les dessins sont refaits à partir du texte");
  const S = (id) => String([...sem[id]].sort((x, y) => x - y));
  assert(S("CE1_M1") === "6,10,22" && S("CE1_M2") === "4" && S("CE1_M3") === "10,14" && S("CE1_M7") === "25,27" && S("CE1_M8") === "15", "chaque notion à sa semaine");
  assert(c1Dessin("Combien font 3 × 4 ?") === "" && c1Dessin("Un quadrillage a 4 lignes et 7 colonnes. Combien a-t-il de cases ?") === "", "les autres questions gardent leur écran");
  assert(versionSW(sw) >= 366, "sw.js doit passer en v366");
});
test("90. v368 : CE1, quadrillage, l'écriture inversée du bon nœud n'est jamais une erreur", () => {
  const q = html.match(/\['Un point est sur la ligne E et sur la ligne 4\.[^\n]*\]/);
  assert(q && /\['\(E ; 4\)','\(D ; 4\)','\(E ; 5\)'\]/.test(q[0]) && /aussi écrire \(4 ; E\)/.test(q[0]), "question fixe : pas de (4 ; E) dans les mauvais choix");
  const i = html.indexOf("Comment le noter ?`"), gen = html.slice(i, i + 120);
  assert(i > 0 && !gen.includes("[`(${r} ; ${L})`"), "question tirée au sort : pas d'écriture inversée dans les mauvais choix");
  const a = html.indexOf("{const _srQ=srQuestion;"), b = html.indexOf("/* ── v374 · CE2, maths", a);
  const old = { l: "CE1_M7", a: "(D ; 5)", ch: ["(5 ; D)", "(D ; 5)", "(E ; 5)"], e: "" };
  const z = new Function("srQuestion", html.slice(a, b) + ";return srQuestion")(() => old)();
  assert(String(z.ch) === "(D ; 6),(D ; 5),(E ; 5)" && /\(5 ; D\)/.test(z.e), "ancienne erreur en révision corrigée");
  assert(!/lettre de (?:sa|la) colonne/.test(html), "plus de règle « la lettre d'abord »");
  assert(versionSW(sw) >= 368, "sw.js doit passer en v368");
});
test("91. v371 : CE1, l'heure du soir se dit de deux façons, multiplication sans retenue, carré et rectangle", () => {
  const i = html.indexOf("Quelle heure le soir ?`"), gen = html.slice(i, i + 200);
  assert(i > 0 && gen.includes("[`${H(h)} du matin`") && gen.includes("${H(h)} du soir"), "question tirée au sort : « 8 heures » tout court n'est plus un mauvais choix");
  assert(html.includes("fmtH(h12,m)+' du matin'") && html.includes("fmtH(cq.h12,cq.m)} du soir"), "atelier horloge : même règle");
  const a = html.indexOf("{const _srS=srQuestion;"), b = html.indexOf("/* ── v374 · CE2, maths", a);
  const old = { l: "CE1_M8", p: "Petite aiguille sur 8, grande aiguille sur 12. Quelle heure le soir ?", a: "20 heures", ch: ["8 heures", "20 heures", "18 heures"], e: "" };
  const z = new Function("srQuestion", html.slice(a, b) + ";return srQuestion")(() => old)();
  assert(String(z.ch) === "8 heures du matin,20 heures,18 heures" && /8 heures du soir/.test(z.e), "ancienne erreur en révision corrigée");
  for (const tok of ["k:'mus',w:18", "P.mus=()=>", "Entre quels nombres se trouve la petite aiguille ?", "ses deux premières droites", "vérifie-t-il les angles droits ?"]) assert(html.includes(tok), "manque " + tok);
  assert(versionSW(sw) >= 371, "sw.js doit passer en v371");
});
test("92. v373 : CE2 dans l'ordre du programme officiel, semaine par semaine", () => {
  const a = html.indexOf("const C2_GARDE="), b = html.indexOf("/* leçons gardées ouvertes en entier : celles de l'ancienne règle, au plus tard à la date C2_GARDE", a);
  assert(a > 0 && b > a, "bloc v373 présent");
  const { C2_OUV, C2_SEM, c2SemQ, C2_CAL } = new Function(html.slice(a, b) + ";return {C2_OUV,C2_SEM,c2SemQ,C2_CAL}")();
  const bloc = html.slice(html.indexOf("const CE2_LESSONS="), html.indexOf("{id:'CE2_S1'"));
  const i = html.indexOf("const ADD7="), ADD7 = new Function(html.slice(i, html.indexOf(";\n", i)) + ";return ADD7")();
  const f7 = bloc.slice(bloc.indexOf("{id:'CE2_F7'")), q7 = [...f7.matchAll(/^   (\[".*\]),?$/gm)].map((m) => JSON.parse(m[1]));
  const sem = (id, Q) => String(Q.map((q) => c2SemQ(id, q[0], q[1][0], q[2])));
  assert(sem("CE2_F7", q7) === "3,4,5,6,8,9,10,11,13,14,15,16,18,19,20,21,23,24,25,26", "un thème de vocabulaire par semaine de cours");
  assert(sem("CE2_F1", ADD7.CE2_F1) === "4,4,5,5", "orthographe (1) : semaines du programme");
  assert(sem("CE2_F2", ADD7.CE2_F2) === "11,13,14,15,16,16,18,19,20,21", "orthographe (2) : semaines du programme");
  assert(sem("CE2_F3", ADD7.CE2_F3) === "3,3,4,4,5,5,6,8,8,9,10,11,13,13,14,14,15,15,18,19,21", "grammaire : semaines du programme");
  assert(sem("CE2_F5", ADD7.CE2_F5) === "4,4,8,9,9,11,11,13,13,14,14,15,16,16,18,18,19,19,20,21,23,23,24,24,25,26,23,23,24,24,25,25,26,26", "conjugaison : futur en semaine 13, imparfait en semaine 18, passé composé en semaine 23");
  assert(c2SemQ("CE2_M2", "Pose et effectue : 702 − 358 = ?", "344", "") === 18 && c2SemQ("CE2_M2", "Calcul mental : 54 ÷ 6 = ?", "9", "9 × 6 = 54") === 19, "opérations : soustraction avec retenue, puis division");
  assert(c2SemQ("CE2_M1", "Compare : 5 309 ___ 5 390.", "<", "") === 3 && c2SemQ("CE2_M1", "Trouve le nombre manquant : 37 850 ; ___ ; 57 850 ; 67 850.", "47 850", "") === 20, "nombres : la semaine suit la tranche étudiée");
  assert(Object.keys(C2_SEM).length === 12 && Object.keys(C2_OUV).length === 13 && Object.keys(C2_CAL).every((id) => C2_CAL[id][0] === (id === "CE2_M1" ? 2 : C2_OUV[id])), "chaque leçon a sa première semaine");
  assert(/if\(cid!=='CE2'\)return _cl\.apply\(this,arguments\)/.test(html) && /curClasse\(\)!=='CE2'\)return 0/.test(html), "les autres classes ne changent pas");
  assert(versionSW(sw) >= 373, "sw.js doit passer en v373");
});
test("93. v374 : CE2, les séances de maths du programme qui n'avaient pas de question", () => {
  const ligne = (d) => { const i = html.indexOf(d); assert(i > 0, "introuvable : " + d); return i; };
  const fin = (i) => html.slice(i, html.indexOf("\nfunction ", i + 5));
  const a = ligne("const C2_OUV="), b = ligne("function c2SemQ("), c = html.indexOf("\n/* semaines des questions d'une leçon", b);
  const d = ligne("{const mkq=(R,p,a,w,e)=>{const A=String(a),W=[];w.map(String).forEach(x=>{if(x!==A&&!W.includes(x))W.push(x)});if(W.length<2)return null;return{p:esc(p),type:'qcm',a:A,at:A,ch:R.shuffle([A,W[0],W[1]]),e}},\n /* réponse en nombre");
  const e = html.indexOf("/* les dessins : un tableau de correspondance", d);
  const src = fin(ligne("function nf(n)")).split("\n")[0] + ";const r8=(x)=>Math.round(x*1e8)/1e8,esc=(x)=>String(x),window={},c1Tout=false,S={},curClasse=()=>'CE2',c1Sem=()=>99,G={CE2_M1:1};" +
    html.slice(a, c) + "\n" + html.slice(ligne("function nbFr("), html.indexOf("\n/* v187", ligne("function nbFr("))) + "\n" + html.slice(d, e) + ";return {N:window.__c2N,c2SemQ}";
  const { N, c2SemQ } = new Function(src)();
  let g = 7; const f = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const R = { f, int: (x, y) => x + Math.floor(f() * (y - x + 1)), pick: (L) => L[Math.floor(f() * L.length)], shuffle: (L) => L.slice().sort(() => f() - 0.5) };
  const n = (t) => t.replace(/(\d)[\s\u00A0\u202F](?=\d{3}(?!\d))/g, "$1"), vues = {}; let calculs = 0;
  for (const id of Object.keys(N)) for (const m of N[id][1]) for (let k = 0; k < 150; k++) {
    const q = m(R); if (!q) continue;
    const p = n(q.p), rep = n(q.a), w = c2SemQ(id, q.p, q.a, q.e); let x;
    (vues[id] = vues[id] || new Set()).add(w);
    assert(q.ch.length === 3 && new Set(q.ch).size === 3 && q.ch.includes(q.a), "trois choix différents : " + q.p);
    for (const ch of q.ch) if (ch !== q.a) {
      const inv = String(q.a).match(/^(\d+) × (\d+)$/); assert(!inv || ch !== `${inv[2]} × ${inv[1]}`, "7 × 125 n'est pas une erreur : " + q.p);
      assert(ch.replace(/-/g, " ").toLowerCase() !== String(q.a).replace(/-/g, " ").toLowerCase(), "les traits d'union ne sont pas une erreur : " + q.p);
    }
    if ((x = p.match(/(\d+) ([+−×]) (\d+) = \?$/))) { calculs++; assert(+rep === { "+": +x[1] + +x[3], "−": x[1] - x[3], "×": x[1] * x[3] }[x[2]], "calcul faux : " + q.p); }
    if (/sans retenue/.test(p) && (x = p.match(/(\d+) × (\d+)/))) assert([...x[1]].every((u) => [...x[2]].every((v) => u * v < 10)), "une retenue s'est glissée : " + q.p);
    if ((x = p.match(/^Pose et effectue : (\d+) ÷ (\d+)/))) { calculs++; assert(rep === `quotient ${Math.floor(x[1] / x[2])}, reste ${x[1] % x[2]}`, "division fausse : " + q.p); }
    if ((x = p.match(/achète .* à (\d+) F et l[ea] revend (\d+) F/))) { calculs++; assert(rep === `${+x[2] > +x[1] ? "un bénéfice" : "une perte"} de ${Math.abs(x[2] - x[1])} F`, "bénéfice ou perte : " + q.p); }
    if ((x = p.match(/achète .* à (\d+) F et paie (\d+) F/))) { calculs++; assert(parseInt(rep, 10) === +x[1] + +x[2], "prix de revient : " + q.p); }
  }
  assert(calculs > 1000, "les calculs sont refaits");
  const abs = { CE2_M1: [19], CE2_M2: [7, 9, 10, 12, 21, 25], CE2_M4: [7, 10, 12, 25], CE2_M5: [4, 18], CE2_M6: [10, 16] };
  for (const id in abs) for (const w of abs[id]) assert(vues[id].has(w), `la séance de la semaine ${w} (${id}) doit avoir des questions`);
  assert(html.includes("if((curClasse()==='CM1'&&!c1Tout)||R.f()>=pr)return old.apply(this,arguments)"), "la révision du CE2 en CM1 ne change pas");
  assert(html.includes("c2SemQ(id,q.p,q.a,q.e)<=w))return fin(q,R)"), "une question nouvelle attend sa semaine");
  assert(html.includes("function c2Div(){try{return curClasse()==='CE2'}catch(e){return false}}") && html.includes("'$1 divisé par '"), "la division s'écrit « : » en CE2 seulement, et la voix dit « divisé par »");
  assert(!html.includes("8 h 60"), "8 h 60 vaut 9 h : ce n'est plus un mauvais choix");
  assert(versionSW(sw) >= 374, "sw.js doit passer en v374");
});
test("94. v375 : CE2, six questions de maths réécrites avec des nombres et des contextes à nous", () => {
  for (const v of ["23 500 ; ___ ; 33 500", "28 filles, 21 garçons", "Ahou a 5 000 F", "44 000 œufs", "ont gagné 45 000 F", "85 chaises"]) assert(!html.includes(v), "ancienne version encore là : " + v);
  assert(26200 - 5000 === 21200 && 34 + 27 === 61 && 340 - 60 === 280 && 26000 + 7400 === 33400 && 32000 - 18500 === 13500 && 72 / 4 === 18, "réponses recalculées");
  for (const v of ["36 200.',['21 200'", "['34 femmes et 27 hommes'", "['280 mangues','400 mangues','60 mangues']", "['33 400 ananas','18 600 ananas','26 000 ananas']", "['13 500 F','50 500 F','18 500 F']", "['18 oranges','16 oranges','68 oranges']"]) assert(html.includes(v), "nouvelle question absente : " + v);
  assert(html.includes("[/un vélo à/,5]") && html.includes("[/tas égaux/,25]"), "les questions réécrites gardent leur semaine");
  assert(versionSW(sw) >= 375, "sw.js doit passer en v375");
});
test("95. v376 : CE2, histoire-géographie dans l'ordre du programme, une seule bonne réponse", () => {
  const a = html.indexOf("const C2HG="), b = html.indexOf(";\n/* semaines du programme de chaque leçon */", a); assert(a > 0 && b > a, "bloc C2HG introuvable");
  const { N, CAL } = new Function(html.slice(a, b) + ";" + html.slice(html.indexOf("const C2HG_CAL="), html.indexOf("\n", html.indexOf("const C2HG_CAL="))) + ";return {N:C2HG,CAL:C2HG_CAL}")();
  const doubles = [["Ébrié", "Tchaman"], ["N’zima", "Appolo"], ["Akyé", "Attié"], ["Avikam", "Brignan"], ["Gban", "Gagou"], ["Yacouba", "Dan"], ["Voltaïques", "Gour"]];
  const siecle = (y) => Math.ceil(y / 100), vues = new Set(); let siecles = 0;
  for (const id of Object.keys(N)) {
    const sem = new Set(N[id].map((q) => q[0]));
    assert(CAL[id].every((w) => sem.has(w)) && [...sem].every((w) => CAL[id].includes(w)), "chaque séance du programme a des questions : " + id);
    for (const [, p, ch, e] of N[id]) {
      assert(!vues.has(p), "question en double : " + p); vues.add(p);
      assert(ch.length === 3 && new Set(ch.map((c) => c.toLowerCase())).size === 3 && e.length > 15, "trois choix différents et une explication : " + p);
      for (const [x, y] of doubles) for (const f of ch.slice(1)) assert(!((ch[0].includes(x) && f.includes(y)) || (ch[0].includes(y) && f.includes(x))), "deux noms du même peuple : " + p);
      assert(!/Bondoukou|Toulepleu|Odienné|Bouaflé/.test(p + ch.join()), "ville partagée entre deux groupes : " + p);
      let m = p.match(/À quel siècle appartient l’année (\d+)/); if (m) { siecles++; ch.forEach((c, i) => assert((parseInt(c.replace(/\D+/, ""), 10) === siecle(+m[1])) === (i === 0), "siècle faux : " + p)); }
    }
  }
  assert(siecles === 5 && siecle(1300) === 13 && siecle(1301) === 14, "les siècles sont recalculés");
  assert(!/les Krou[^"]*(?:12|13|15|17)e siècle/.test(html.slice(a, b)), "pas de question sur les dates d'arrivée");
  assert(html.includes('"Autour de Gagnoa et Daloa","Autour de Korhogo","Autour d’Abengourou"') && html.includes('"Au Sud-Ouest et à l’Ouest","Au Nord-Est","Au Sud-Est"'), "anciens choix corrigés");
  assert(html.includes("const w=curClasse()==='CE2'?c1Sem():0") && html.includes("if(cid!=='CE2')return L;"), "les autres classes ne changent pas");
  assert(versionSW(sw) >= 376, "sw.js doit passer en v376");
});
test("96. v377 : CE2, géographie, au moins 8 questions par leçon et une aide qui ne donne pas la réponse", () => {
  const a = html.indexOf("const C2GEO2="), b = html.indexOf("\nObject.keys(C2GEO2)", a); assert(a > 0 && b > a, "bloc C2GEO2 introuvable");
  const N = new Function(html.slice(a, b) + ";return C2GEO2")(), par = {}, vues = new Set();
  const avant = { 6: 8, 7: 6, 14: 3, 15: 5, 16: 4, 17: 5, 24: 5, 25: 3, 26: 4, 27: 5 }; /* en ligne + première série */
  const bas = (s) => s.toLowerCase().replace(/^(un|une|le|la|les|l’|du|de la|des|dans|en|par|pour|à) ?/, "");
  for (const id of Object.keys(N)) for (const [w, p, ch, e, aide] of N[id]) {
    par[w] = (par[w] || 0) + 1; assert(!vues.has(p) && html.split(JSON.stringify(p)).length === 2, "question en double : " + p); vues.add(p);
    assert(ch.length === 3 && new Set(ch.map((c) => c.toLowerCase())).size === 3 && e.length > 15 && aide.length > 15, "trois choix, une explication et une aide : " + p);
    assert(!aide.toLowerCase().includes(bas(ch[0])), "l'aide donne la réponse : " + p);
    assert(!/Bondoukou|Toulepleu|Odienné|toiture/i.test(p + ch.join()), "sujet à éviter : " + p);
  }
  for (const w of Object.keys(avant)) assert(avant[w] + (par[w] || 0) >= 8, "moins de 8 questions, semaine " + w);
  assert(versionSW(sw) >= 377, "sw.js doit passer en v377");
});
test("99. critique 45 : voix de Zézé (arrêts, hors ligne, phrases jetables, protections du service, sons hors ligne)", () => {
  const i = html.indexOf("/* ── v380-voix2 ── */"); assert(i > 0, "bloc v380-voix2 introuvable");
  const blk = html.slice(i, html.search(/try\{ccApplyStored\(\)\}catch\(e\)\{\}\r?\nboot\(\);/));
  assert(!/prenom/.test(blk), "aucun prénom dans le bloc");
  for (const t of ["function voixSplit(", "function voixJetable(", "function voixAvant(", "function voixApres(", "function voixTester("]) assert(blk.includes(t), "manque " + t);
  assert(html.includes("if(voixJetable(seg))return true;"), "les phrases jetables passent par la voix du téléphone");
  assert(html.includes("'x-cap6-voix-seul':'1'") && html.includes("caches.open('cap6-voix-v1')"), "après une limite ou hors ligne, les phrases gardées restent lues");
  assert(html.includes("say(words.map(w=>({text:w})),Math.max(0.62,S.dictRate-0.1),undefined,{noApi:true})"), "mot par mot : pas de service en ligne");
  assert(html.includes("try{S.tts&&S.tts.stop&&S.tts.stop()}catch(e){}if(tm){clearTimeout(tm);tm=null}"), "le karaoké coupe toujours la voix");
  /* service worker : réponse 206 depuis le cache pour les sons */
  assert(sw.includes("async function rangeFrom(") && sw.includes("if (!isAudioUrl(url.pathname)) return;"), "les sons avec Range sont servis depuis le cache");
  assert(/status: 206[^\n]*Content-Range/.test(sw.slice(sw.indexOf("async function rangeFrom("))), "réponse 206 avec Content-Range");
});
test("100. critique 45 : /api/voix refuse les textes qui ne sont pas des phrases d'école", () => {
  const v = require(path.join(ROOT, "api", "voix.js"));
  for (const t of ["Combien font 7 plus 8 ?", "Bravo !", "Le petit singe descend de son arbre."]) assert(v.scolaire(v.norm(t)), "refusé à tort : " + t);
  for (const t of ["Zézé est un gros con", "aaaaaaa", "va sur www.site.com", "xkcd qwerty asdf zxcv", "1234 5678 9012"]) assert(!v.scolaire(v.norm(t)), "accepté à tort : " + t);
  const src = fs.readFileSync(path.join(ROOT, "api", "voix.js"), "utf8");
  assert(src.includes("const MAX_LEN = 200;") && src.includes("VOIX_IP_HOUR") && src.includes('"x-cap6-voix-seul"'), "longueur, limite par IP et mode « phrases existantes »");
});
test("97. v380 : CM1, les quatre opérations sur les grands nombres", () => {
  const a = html.indexOf("const CM1_OPS="), b = html.indexOf("/* l'aide des questions fixes : la méthode", a); assert(a > 0 && b > a, "bloc CM1_OPS introuvable");
  const f1 = (n) => { const i = html.indexOf("\nfunction " + n + "("); return html.slice(i, html.indexOf("\n", i + 5)); };
  const src = f1("nf") + f1("esc") + f1("c1Svg") + f1("c1T") + f1("c1L") + ";const r8=(x)=>x,stripHtml=(s)=>String(s).replace(/<br>/g,' ').replace(/<[^>]*>/g,''),C1D={v:'v',o:'o',n:'n',j:'j'},window={},G={};" + html.slice(a, b) + ";return {N:window.__cm1N,cm1Epic,cm1Dessin,EX:CM1_EX}";
  const { N, cm1Epic, cm1Dessin, EX } = new Function(src)();
  let g = 11; const f = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const R = { f, int: (x, y) => x + Math.floor(f() * (y - x + 1)), pick: (L) => L[Math.floor(f() * L.length)], shuffle: (L) => L.slice().sort(() => f() - 0.5) };
  const net = (t) => String(t).replace(/<br>/g, " ").replace(/<[^>]*>/g, "").replace(/[\u00A0\u202F]/g, " ").replace(/(\d) (?=\d{3}(?!\d))/g, "$1").replace(/(\d) (?=\d{3}(?!\d))/g, "$1");
  const juste = (t) => { for (const m of net(t).matchAll(/(\d+(?: [+−×] \d+)+) = (\d+)/g)) { const T = m[1].split(" "); let v = +T[0]; for (let i = 1; i < T.length; i += 2) v = T[i] === "+" ? v + +T[i + 1] : T[i] === "−" ? v - T[i + 1] : v * T[i + 1]; assert(v === +m[2], "calcul faux : " + m[0]); } };
  let poses = 0;
  assert(Object.keys(N).join() === "CM1_M7,CM1_M8,CM1_M9,CM1_M10", "quatre leçons");
  for (const id of Object.keys(N)) for (const m of N[id]) for (let k = 0; k < 120; k++) {
    const q = m(R); if (!q) continue;
    const p = net(q.p); let x;
    assert(q.h && q.e, "aide et explication : " + p); juste(q.e);
    if (q.type === "qcm") assert(q.ch.length === 3 && new Set(q.ch.map(net)).size === 3 && q.ch.includes(q.a), "trois choix différents : " + p);
    if ((x = p.match(/^Pose et effectue : ([\d +−×]+)$/))) { poses++; const T = x[1].trim().split(" "); let v = +T[0]; for (let i = 1; i < T.length; i += 2) v = T[i] === "+" ? v + +T[i + 1] : T[i] === "−" ? v - T[i + 1] : v * T[i + 1]; assert(q.type === "num" && q.a === v && v > 0 && v < 1e9, "résultat faux : " + p); }
    if ((x = p.match(/^Pose et effectue : (\d+) ÷ (\d+)(?: Écris seulement le (\w+))?/))) { poses++; const Q = Math.floor(x[1] / x[2]), r = x[1] % x[2]; assert(x[3] === "quotient" ? q.a === Q : x[3] === "reste" ? q.a === r : net(q.a) === `quotient ${Q}, reste ${r}`, "division fausse : " + p); }
    if (/caché/.test(p)) assert(/>\?</.test(cm1Dessin(q.p)), "le chiffre caché est dessiné : " + p);
    if (/caché/.test(p)) for (const n of q.p.match(/<b>(.*?)\.<\/b>/)[1].split(/ [+−=] /)) assert(/^[\d?]{1,3}(\u202F[\d?]{3})*$/.test(n), "espaces insécables entre les classes, chiffre caché compris : " + n);
    if (/^Pose/.test(p)) { const s = cm1Epic(q.e), col = {}; assert(s.includes("<svg"), "la correction montre l'opération posée : " + p); for (const t of s.matchAll(/<text x="([\d.]+)" y="([\d.]+)" text-anchor="middle" font-size="21"[^>]*>\d</g)) col[t[2]] = Math.max(col[t[2]] || 0, +t[1]); if (!p.includes("÷")) assert(new Set(Object.values(col)).size === 1, "unités sous unités : " + p); }
  }
  assert(poses > 1000, "les opérations posées sont refaites");
  /* multiplication posée : une ligne par chiffre non nul du multiplicateur, un « + » devant toutes sauf la première */
  for (let k = 0; k < 900; k++) {
    const m = k % 3 === 0 ? R.int(1, 9) * 10 : k % 3 === 1 ? R.int(1, 9) * 100 + R.int(0, 9) * 10 : R.int(11, 999), n = R.int(102, 9999);
    const nz = String(m).split("").filter((c) => c !== "0").length, s = cm1Epic(`${n} × ${m} = ${n * m}`), T = [...s.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*>([^<]*)</g)];
    const L = {}; for (const t of T) if (/^\d$/.test(t[3])) (L[+t[2]] = L[+t[2]] || []).push([+t[1], t[3]]);
    const ys = Object.keys(L).map(Number).sort((x, y) => x - y), val = ys.map((y) => +L[y].sort((x, z) => x[0] - z[0]).map((t) => t[1]).join("")), plus = T.filter((t) => t[3] === "+").map((t) => +t[2]).sort((x, y) => x - y);
    const prod = val.slice(2, -1), attendu = String(m).split("").reverse().map((c, i) => n * c * 10 ** i).filter(Boolean);
    assert(val[0] === n && val[1] === m && val[val.length - 1] === n * m && prod.join() === (nz > 1 ? attendu : []).join(), `lignes de la multiplication : ${n} × ${m}`);
    assert(plus.join() === ys.slice(3, -1).join(), `le « + » est devant chaque ligne sauf la première : ${n} × ${m}`);
  }
  /* même division posée que dans les ateliers du CM2 : mêmes lignes, mêmes colonnes, « −0 » compris */
  const f2 = (n) => { const i = html.indexOf("\nfunction " + n + "("); return html.slice(i, html.indexOf("\nfunction ", i + 5)); };
  const poDiv = new Function(f1("nf") + ";const r8=(x)=>x;" + f2("poDivSteps") + ";return poDivSteps")();
  for (let k = 0; k < 600; k++) {
    const d = k % 3 ? R.int(11, 99) : R.int(100, 999), qo = k % 4 ? R.int(11, 999) : R.int(1, 9) * 100 + R.int(0, 9), a = d * qo + R.int(0, d - 1), D = String(a), cm2 = [[D, D.length - 1]];
    for (const s of poDiv(a, d).steps) { if (s.k === "m") cm2.push(["−" + s.v, s.end]); else if (s.k === "s") cm2.push([String(s.v), s.end]); else if (s.k === "b") cm2[cm2.length - 1] = [String(s.v), s.end]; }
    const L = {}; for (const t of cm1Epic(`${a} ÷ ${d} : quotient ${Math.floor(a / d)}, reste ${a % d}`).matchAll(/<text x="([\d.]+)" y="([\d.]+)" text-anchor="middle"[^>]*>([^<]*)</g)) (L[+t[2]] = L[+t[2]] || []).push([+t[1], t[3]]);
    const lignes = Object.keys(L).map(Number).sort((x, y) => x - y).map((y) => L[y].sort((x, z) => x[0] - z[0])), col = lignes[0].map((t) => t[0]);
    assert(lignes.map((l) => l.map((t) => t[1]).join("") + "@" + col.indexOf(l[l.length - 1][0])).join(" ") === cm2.map((l) => l.join("@")).join(" "), `division posée comme au CM2 : ${a} ÷ ${d}`);
  }
  for (const id of Object.keys(EX)) for (const [c, E] of EX[id]) { juste(c); E.forEach(juste); assert(cm1Epic(c).includes("<svg"), "exemple posé : " + c); }
  for (const id of ["CM1_M7", "CM1_M8", "CM1_M9", "CM1_M10"]) assert(html.includes(`{id:'${id}',m:'maths',t:'CM1 · `) && html.includes(`"${id}": [`), "leçon et cours de l'enfant : " + id);
  assert(html.includes("const CM1_OPS={CM1_M7:3,CM1_M8:3,CM1_M9:5,CM1_M10:6}"), "semaines du programme");
  assert(html.includes("ajoute 10 en haut, puis ajoute 1 en bas dans la colonne suivante"), "soustraction par compensation");
  assert(versionSW(sw) >= 380, "sw.js doit passer en v380");
});
test("101. critique 46 : voix de Zézé (phrases d'école acceptées, textes des adultes, compteurs, paquet hors ligne, « : », chiffre caché, aires)", () => {
  const v = require(path.join(ROOT, "api", "voix.js"));
  for (const t of ["Pour le protéger, dors assez, porte un casque à moto ou à vélo, refuse la drogue et l’alcool, et évite le bruit trop fort.", "Respecte chacun, quels que soient son origine, son sexe ou son handicap ;", "il peut électriser, ou électrocuter, c’est-à-dire tuer.", "1.", "riz, igname, manioc, attiéké, maïs, huile, sucre.", "plusieurs partis peuvent exister.", "7 août 1960 :", "fois 10, 100, 1000 :", "nom, verbe, adjectif, déterminant, pronom, adverbe, préposition, conjonction."]) assert(v.scolaire(v.norm(t)), "phrase d'école refusée : " + t);
  for (const t of ["Appelle le 07 07 07 07 07", "écris à papa@exemple.ci"]) assert(!v.scolaire(v.norm(t)), "accepté à tort : " + t);
  const src = fs.readFileSync(path.join(ROOT, "api", "voix.js"), "utf8");
  assert(src.includes("opt.ifMatch = etag") && src.includes("opt.allowOverwrite = false") && src.includes("prendreTour()") && src.includes("await rendreMois()"), "compteurs : écriture conditionnelle, réservation avant ElevenLabs, créations limitées par instance");
  assert(src.indexOf("compteurBlob(blob, upath") < src.indexOf("api.elevenlabs.io"), "les caractères du mois sont réservés avant l'appel à ElevenLabs");
  const a = html.indexOf("/* ── v382-voix46 ── */"); assert(a > 0, "bloc v382-voix46");
  const blk = html.slice(a, html.indexOf("try{ccApplyStored()}", a)); assert(!/prenom|S\.enfants|email/.test(blk), "aucun prénom écrit dans le bloc (test 74)");
  assert(html.includes(" if(v382Prive(seg))return true;") && blk.includes("liste(pqList(),['q','a','f','e'])") && blk.includes("liste(rcPerso(),['t','a','txt'])"), "les questions et poésies du parent ne partent jamais en ligne");
  /* critique 47 C4 : le refus n'est retenu que pour une réponse JSON « texte »/« text » du service, et 7 jours au plus */
  assert(html.includes("if(j&&typeof j==='object'&&(j.error==='texte'||j.error==='text')){refuser(k);return null}") && html.includes("if(refusee(k))return '';") && html.includes("const REFUS_MS=7*864e5;"), "phrase refusée : lue par le téléphone, sans pause");
  assert(html.includes("r.headers.get('x-cap6-sw')==='reseau'") && sw.includes("'x-cap6-sw': 'reseau'"), "coupure réseau marquée par le service worker");
  assert(sw.includes("event.data.type === 'CACHE_VOIX'") && blk.includes("type:'CACHE_VOIX'"), "sons des dictées gardés en arrière-plan");
  assert(!html.includes("for(let k=0;k<10&&!act.has(today());k++)"), "l'alerte compte tous les jours de classe manqués");
  assert(html.includes("o.rc2=rc") && html.includes("if(d.rc2&&typeof d.rc2==='object'"), "le code de transfert garde « Ma récitation »");
  const f = new Function(blk.slice(blk.indexOf("function v382Div("), blk.indexOf("/* D7b ·")) + ";return {v382Div,v382Cache,v382Aires}")();
  const D = (x) => f.v382Div(x);
  for (const [x, y] of [["28 : 4 = 7", "28 divisé par 4 = 7"], ["Combien font 42 : 6 ?", "Combien font 42 divisé par 6 ?"], ["Calcule 56 : 8.", "Calcule 56 divisé par 8."], ["80 : 20 = ?", "80 divisé par 20 = ?"], ["combien de fois 4 dans 20 : 20 : 4 = 5 tas.", "combien de fois 4 dans 20 : 20 divisé par 4 = 5 tas."], ["1 200 : 4 = 300", "1 200 divisé par 4 = 300"], ["deux points : 12 : 4 = 12 ÷ 4 = 3.", "deux points : 12 divisé par 4 = 3."]]) assert(D(x) === y, "division : " + x + " → " + D(x));
  for (const x of ["Dans la table de 7 : 7 × 9 = 63.", "On avance de 50 en 50 : 2550 + 50 = 2600.", "Complète la décomposition de 70 : 70 = 10 + [ ? ].", "De 7 h 10 à 7 h 35 : 35 − 10 = 25 minutes.", "6247 : 6 milliers, 2 centaines.", "On multiplie par 4 : 2 × 4 = 8.", "en 2001 : 2026 est au XXIe siècle.", "I = 1 : 10 + 10 + 1 = 21.", "3 quarts : 3 est le numérateur.", "Il est 10 : 30.", "12 : 4 = 2"]) assert(D(x) === x, "pas une division : " + x);
  assert(f.v382Cache("Un chiffre est caché par « ? » : 9\u202F787\u202F?41 + 1 = 2.") === "Un chiffre est caché par un point d’interrogation : 9, 7, 8, 7, chiffre caché, 4, 1 + 1 = 2.", "chiffre caché");
  assert(f.v382Cache("Combien font 7 × 8?") === "Combien font 7 × 8?", "une vraie question reste une question");
  assert(f.v382Aires("1 ca = 0,0001 hm². Donc 4 430 ca = 0,443 hm².") === "1 centiare = 0,0001 hectomètre carré. Donc 4 430 centiares = 0,443 hectomètre carré.", "centiares : " + f.v382Aires("1 ca = 0,0001 hm². Donc 4 430 ca = 0,443 hm²."));
  assert(f.v382Aires("1 a = 1 dam² ; 1 m² = 100 dm².") === "1 are = 1 décamètre carré ; 1 mètre carré = 100 décimètres carrés.", "ares et mètre carré au singulier");
});
test("102. critique 47 : lectures (divisions décimales, tableaux, case vide, m³, indices, petits signes), restauration fusionnée, paquet de voix, refus, api/voix, jours fériés", () => {
  const fn = (n) => { const i = html.indexOf("\nfunction " + n + "("); assert(i > 0, "fonction " + n); let j = html.indexOf("\n", i + 1); while (j > 0 && /^[ \t]/.test(html.slice(j + 1, j + 2))) j = html.indexOf("\n", j + 1); return html.slice(i, j); };
  const f = new Function(fn("v382Div") + fn("v382Cache") + fn("v382Aires") + fn("c47Avant") + fn("c47Apres") + ";return {v382Div,v382Cache,v382Aires,c47Avant,c47Apres}")();
  for (const [x, y] of [["Pose et effectue : 17,46 : 0,9 (quotient au centième près, par défaut)", "Pose et effectue : 17,46 divisé par 0,9 (quotient au centième près, par défaut)"], ["17,46 : 0,9 = 174,6 : 9 = 19,4.", "17,46 divisé par 0,9 = 174,6 divisé par 9 = 19,4."], ["458 : 6 ≈ 76,33", "458 divisé par 6 ≈ 76,33"], ["le diviseur soit un nombre entier : 707,4 : 7. Puis divise.", "le diviseur soit un nombre entier : 707,4 divisé par 7. Puis divise."]]) assert(f.v382Div(x) === y, "division décimale : " + f.v382Div(x));
  for (const x of ["Dans 34,567 : 34 est la partie entière.", "3,5 : 7 = 0,6", "7 : 3 ≈ 2,5"]) assert(f.v382Div(x) === x, "pas une division juste : " + x);
  assert(f.v382Cache("Trouve le nombre manquant. Prix (F) : 1 000, ?, 3 000.") === "Trouve le nombre manquant. Prix (F) : 1 000, ?, 3 000.", "case vide d'un tableau");
  assert(f.v382Cache("Prix (F) 1 000?3 000") === "Prix (F) 1 000?3 000", "deux nombres collés ne font pas un chiffre caché");
  assert(f.v382Aires("1 m³ = 1 000 L ; 6 m³ ; 1 dm³ = 1 L") === "1 mètre cube = 1 000 L ; 6 mètres cubes ; 1 décimètre cube = 1 L", "volumes : " + f.v382Aires("1 m³ = 1 000 L ; 6 m³ ; 1 dm³ = 1 L"));
  assert(f.c47Avant("2+7+1=10") === "2 + 7 + 1=10" && f.c47Avant("+ 99 : + 100") === "plus 99 : + 100" && f.c47Avant("30 L…") === "30 L …" && f.c47Avant("1,5 V.") === "1,5 volt." && f.c47Avant("4,5 V") === "4,5 volts", "petits signes et unités");
  assert(f.c47Apres("un quart (un quart)") === "un quart" && f.c47Apres("20 heures (20 heures)") === "20 heures" && f.c47Apres("un tiers (3 parts)") === "un tiers (3 parts)", "lecture doublée");
  assert(html.includes("/* ── v383-c47d ── */") && html.includes("const _qs47=qSpeakText;") && html.includes("'case vide'"), "tableaux lus case par case");
  assert(html.includes("(si?'siècle qui s’écrit ':'')"), "siècle en chiffres romains");
  assert(html.includes("t=t.replace(new RegExp('(^|[^\\\\d\\\\p{L}])'+esc(ans)+'(?![\\\\d\\\\p{L}])','giu'),'$1…');") && html.includes("const dist=numA?[]:"), "indice : réponse cachée comme un mot entier");
  /* C1 : restaurer A dans B garde les listes de B et le meilleur record */
  /* critique 48 : c47FusionLs s’appuie sur les règles c48 (réglages, records, types) et sur G3_COLKEY */
  const c48Src = () => html.slice(html.indexOf("const G3_COLKEY="), html.indexOf("\n", html.indexOf("const G3_COLKEY="))) + "\n" + html.slice(html.indexOf("const C48_REGLAGE="), html.indexOf("\nfunction c47FusionLs(")) + fn("c47FusionLs");
  const fu = new Function(fn("safeAssignClean") + c48Src() + ";return c47FusionLs")();
  assert(JSON.stringify(fu("cap6:k1:cine_done", ["ep05", "ep06"], ["ep01", "ep05"])) === '["ep05","ep06","ep01"]', "films vus réunis");
  assert(fu("cap6:k1:zezeDashBest", 5000, 1234) === 5000 && fu("cap6:k1:fcfaBest", "3", "9") === "9", "records : la meilleure valeur");
  assert(JSON.stringify(fu("cap6:k1:recit", { coq: 4, baobab: 2 }, { baobab: 4 })) === '{"coq":4,"baobab":4}', "récitation fusionnée");
  assert(JSON.stringify(fu("cap6:config", { profil: { classe: "CE1" }, x: 1 }, { profil: { classe: "CE2" } })) === '{"profil":{"classe":"CE2"},"x":1}', "le profil est remplacé");
  assert(html.includes("const cpt={n:0},v=c47FusionLs(k,cur,nv,cpt);c48Abime+=cpt.n;") && html.includes("try{localStorage.setItem(k,JSON.stringify(v));n++}"), "backupRestoreLs fusionne");
  /* C2, C3 : paquet de voix lié au nom du cache des sons, vérifié, et compté dans « Marche sans Internet » */
  assert(html.includes("const sig=v382PaqSig()+'@'+(nom||'?');") && html.includes("await v382PaquetLa(nom)") && sw.includes("port.postMessage({ v: CACHE_NAME, a: STATIC_AUDIO_CACHE })") && sw.includes("await keepVoix(k)"), "paquet de voix après un changement du cache des sons");
  assert(html.includes("v382PaquetVoix(true)") && html.includes("force=force===true||LS.get('cap6:imgDL')==='yes';") && sw.includes("const list = [...new Set(CORE_ASSETS.concat(IMAGE_ASSETS, HOME_IMG, OPTIONAL_HTML, voix))];") /* critique 51 C1 : HOME_IMG compte aussi */ && html.includes("sw.postMessage({type:'CACHE_STATUS',voix:"), "voix gardées sur accord de l'adulte et comptées hors ligne");
  /* C5, C6 */
  const api = fs.readFileSync(path.join(ROOT, "api", "voix.js"), "utf8");
  assert(api.includes("const EN_COURS = new Map();") && api.includes("const deja = EN_COURS.get(key);") && (api.match(/await rendreIpTout\(\)/g) || []).length >= 4, "api/voix : une création par phrase et par instance, place IP rendue");
  /* C7 : jours fériés */
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const fe = new Function("ymd", html.slice(html.indexOf("const FERIES_FIXES="), html.indexOf("function isFerie(")) + fn("isFerie") + ";return isFerie")(ymd);
  for (const d of ["2027-05-06", "2027-03-29", "2027-05-17", "2027-11-01", "2026-04-06", "2028-06-05", "2027-08-07"]) assert(fe(d), "jour férié : " + d);
  for (const d of ["2027-05-07", "2027-01-12"]) assert(!fe(d), "pas férié : " + d);
});
test("103. critique 48 zone C : restauration sans recul (2e enfant, records, compteurs, ASER), fichier abîmé, voix en ligne dite et visible, jours fériés 2026-2028", () => {
  const fn = (n) => { const i = html.indexOf("\nfunction " + n + "("); assert(i > 0, "fonction " + n); let j = html.indexOf("\n", i + 1); while (j > 0 && /^[ \t]/.test(html.slice(j + 1, j + 2))) j = html.indexOf("\n", j + 1); return html.slice(i, j); };
  const src = html.slice(html.indexOf("const G3_COLKEY="), html.indexOf("\n", html.indexOf("const G3_COLKEY="))) + "\n" + html.slice(html.indexOf("const C48_REGLAGE="), html.indexOf("\nfunction c47FusionLs(")) + fn("c47FusionLs");
  const L = new Function(src + ";return {fu:c47FusionLs,typeOk:c48TypeOk}")();
  const J = (k, a, b) => JSON.stringify(L.fu(k, a, b));
  /* C1 : un fichier plus ancien ne fait reculer aucun progrès, pour l'enfant principal comme pour le 2e (« @id ») */
  assert(J("cap6:zezeDashBest@ekofi1", "6400", "800") === '"6400"' && J("cap6:fcfaBest@ekofi1", "9", "3") === '"9"' && J("cap6:recit@ekofi1", { baobab: 4 }, { baobab: 1 }) === '{"baobab":4}', "records du 2e enfant");
  assert(J("cap6:defiTables:CE2", "48", "12") === '"48"' && J("cap6:jeuCalcul", 18, 7) === "18" && J("cap6:zezeDailyStreak", "12", "2") === '"12"', "Défi Tables, Course de calcul, série du défi");
  assert(J("cap6:jeuDates", { secs: 41, errs: 0 }, { secs: 95, errs: 4 }) === '{"secs":41,"errs":0}' && J("cap6:jeuPaires:CE2@e1", { secs: 30, errs: 1 }, { secs: 28, errs: 1 }) === '{"secs":28,"errs":1}', "records en temps et erreurs, comparés en bloc");
  assert(JSON.parse(J("cap6:zezeHugs", { total: 60, today: 0, date: "2027-01-10" }, { total: 5, today: 1, date: "2026-12-01" })).total === 60, "câlins : le plus grand total");
  assert(J("cap6:flash:ekofi1", { a: "ok" }, { a: "rev", b: "ok" }) === '{"a":"ok","b":"ok"}', "flashcards : la carte la mieux sue");
  assert(J("cap6:zezeDashBest@ekofi1", "800", "6400") === '"6400"', "un fichier meilleur garde son record");
  assert(J("cap6:voixZeze", "1", "0") === '"0"' && J("cap6:gslow@ekofi1", "1", "0") === '"0"', "réglages remplacés par le fichier");
  assert(JSON.parse(J("cap6:jours", { d1: { fini: true, reponses: [1, 2] } }, { d1: { fini: false, reponses: [] } })).d1.fini === true, "séance : la plus avancée");
  /* C2 : un élève ASER = une seule ligne */
  const aser = JSON.parse(J("cap6:aserClasse", { classe: "CE2", eleves: [{ nom: "Kouamé Yao", fr: "phrase" }, { nom: "Aya Koné", fr: "paragraphe" }] }, { classe: "CE2", eleves: [{ nom: "kouamé yao ", fr: "lettre" }, { nom: "Aya Koné", fr: "mot" }, { nom: "Awa", fr: "mot" }] }));
  assert(aser.eleves.length === 3 && aser.eleves[0].fr === "phrase" && aser.eleves[1].fr === "paragraphe", "ASER : fusion par nom " + JSON.stringify(aser.eleves));
  assert(JSON.parse(J("cap6:classeSuivi", [{ id: "a", note: 14, date: "2027-01-10" }], [{ id: "a", note: 9, date: "2026-12-01" }])).length === 1, "notes de classe : fusion par id");
  /* C3 : types */
  assert(!L.typeOk("cap6:jours", null, [1, 2]) && !L.typeOk("cap6:config", {}, []) && !L.typeOk("cap6:defiTables:CE2", "12", "abc") && !L.typeOk("cap6:badgesWon@e1", null, {}) && L.typeOk("cap6:zezeDashBest", "5", 7), "types vérifiés");
  assert(JSON.stringify(L.fu("cap6:config", { profil: { prenom: "Awa" } }, { profil: "Awa" })) === '{"profil":{"prenom":"Awa"}}', "un document abîmé de cap6:config est ignoré");
  assert(html.includes("Une partie du fichier est abîmée : elle a été ignorée.") && html.includes("if(!c48TypeOk(k,cur,nv)){c48Abime++;continue}"), "message du fichier abîmé");
  /* C4 : la politique dit la vérité, la voix a sa carte */
  const priv = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8");
  for (const t of ["allumée par défaut", "adresse IP", "Pour la couper", "Messages vocaux du parent", "reconnaissance de la parole du navigateur", "./avis.html", "Formulaire d’avis"]) assert(priv.includes(t), "privacy.html : " + t);
  assert(!priv.includes("entièrement hors-ligne") && !priv.includes("Les seuls envois automatiques sont anonymes"), "privacy.html : plus de promesse fausse");
  assert(html.includes("/* ── v384-c48c ── */") && html.includes("function c48VoixCard(){") && html.includes("id:'c48VoixSet'"), "carte « Voix de Zézé en ligne »");
  /* C5 : jours fériés */
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const fe = new Function("ymd", html.slice(html.indexOf("const FERIES_FIXES="), html.indexOf("function isFerie(")) + fn("isFerie") + ";return isFerie")(ymd);
  for (const d of ["2026-03-16", "2027-03-06", "2027-03-09", "2028-02-23", "2028-02-26", "2028-08-04", "2027-08-15"]) assert(fe(d), "férié : " + d);
  for (const d of ["2028-02-25", "2028-02-27", "2026-03-17", "2028-08-03"]) assert(!fe(d), "pas férié : " + d);
  const lune = new Function(html.slice(html.indexOf("const FERIES_LUNE="), html.indexOf("\n", html.indexOf("const FERIES_LUNE="))) + ";return FERIES_LUNE")();
  for (const y of ["2026", "2027", "2028"]) { const a = lune.filter((x) => x.startsWith(y)); const e = (new Date(a[1]) - new Date(a[0])) / 864e5; assert(e >= 3 && e <= 4, "Korité 3 ou 4 jours après le lendemain de la Nuit du Destin : " + y); }
});
test("104. critique 49 zone C : code de transfert sans perte (compressé, résumés par leçon), pastilles du devoir, fiche PNAPAS empilée, prénom en majuscule, cahier par classe, clés datées purgées", () => {
  const a = html.indexOf("/* ── v388-c49c ── */"); assert(a > 0, "bloc v388-c49c");
  const blk = html.slice(a, html.indexOf("try{ccApplyStored()}", a)); assert(!/prenom|S\.enfants|email/.test(blk), "aucun prénom écrit dans le bloc (test 74)");
  const fn = (n) => { const i = blk.indexOf("\nfunction " + n + "("); assert(i > 0, "fonction " + n); let j = blk.indexOf("\nfunction ", i + 1); const k = blk.indexOf("\n{", i + 1); if (k > 0 && (j < 0 || k < j)) j = k; return blk.slice(i, j); };
  const Z = new Function(fn("c49Lzw") + fn("c49Unlzw") + ";return {z:c49Lzw,u:c49Unlzw}")();
  const enc = new TextEncoder(), dec = new TextDecoder();
  const big = JSON.stringify(Array.from({ length: 4000 }, (_, i) => ["2027-0" + (1 + (i % 9)) + "-1" + (i % 10), "CM2_M" + (i % 7), i % 3, 5, 30, 1797000000000 + i * 7919, [["CM2_M1", "maths", 3.5, 5, 3]]]));
  for (const t of ["", "a", "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa", "Écris en chiffres : trois mille deux — « 3 002 » 🐘", big]) {
    const b = enc.encode(t), c = Z.z(b), back = dec.decode(Z.u(c, 1e8)); assert(back === t, "LZW aller-retour : " + t.slice(0, 30));
  }
  const rnd = new Uint8Array(200000); let s = 7; for (let i = 0; i < rnd.length; i++) { s = (s * 1103515245 + 12345) >>> 0; rnd[i] = s >>> 24; }
  const rb = Z.u(Z.z(rnd), 1e8); assert(rb.length === rnd.length && rb.every((v, i) => v === rnd[i]), "LZW au-delà de 65 536 entrées");
  assert(Z.z(enc.encode(big)).length * 4 < big.length, "le JSON se compresse au moins 4 fois");
  assert(blk.includes("decodeUtf8B64=function(str){const s=String(str||'');if(s.charAt(0)==='Z')return c49Unpack(s.slice(1));return _dec.apply(this,arguments)}"), "les anciens codes (eyJ…) se lisent comme avant");
  assert(blk.includes("ev.preventDefault();ev.stopImmediatePropagation();") && blk.includes("'Copier quand même'") && blk.includes("Télécharger la sauvegarde"), "l'adulte est prévenu avant de copier un code raccourci");
  assert(blk.includes("if(Array.isArray(d.ag)&&d.ag.length)") && blk.includes("for(let i=0;i<n1;i++)out.push([l,m,1])"), "résumés par semaine et par leçon dépliés, réponses du premier coup exactes");
  assert(html.includes("flex:0 0 44px;width:44px;min-width:44px;min-height:44px;margin:0;color:inherit") && !html.includes("margin:-10px -12px -10px -8px;color:inherit"), "× du devoir visible, 44 px");
  assert(blk.includes("table.c49pile>thead{display:none}") && blk.includes("@media screen and (max-width:600px)"), "fiche PNAPAS en cartes sur téléphone");
  assert(html.includes("const prenom=()=>onbMaj(") && html.includes("const n=onbMaj(inp.value.trim());") && html.includes("const d={prenom:onbMaj(f.prenom.value.trim())"), "prénom en majuscule partout");
  assert(blk.includes("c49ErrAll=function(){return _el.apply(this,arguments)}") && blk.includes("(c49ErrAll||errList)()"), "cahier filtré par classe, transfert complet");
  const re = /^cap6:(?:bonusBest|cineJour|marche|parcours):(\d{4}-\d{2}-\d{2})(@.*)?$/;
  assert(html.includes("const m6=k.match(" + re.toString() + ");if(m6&&m6[1]<cut)"), "clés datées purgées après 60 jours");
  assert(re.test("cap6:marche:2026-10-03@e1") && re.test("cap6:bonusBest:2026-10-03") && !re.test("cap6:marcheBest"), "motif des clés datées");
});
test("105. Mot Mystère : une question par mot, réponse unique, première lettre, trois mots au choix, lettres à cueillir (v401)", () => {
  const a = js.indexOf("const MM_MOTS=["), b = js.indexOf("\n];\n", a); assert(a > 0 && b > a, "MM_MOTS introuvable");
  const M = new Function(js.slice(a, b + 4) + "return MM_MOTS")();
  const nu = (x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
  assert.strictEqual(new Set(M.map((x) => nu(x.w))).size, M.length, "mot en double"); assert.strictEqual(new Set(M.map((x) => x.q)).size, M.length, "question en double");
  for (const c of ["CE1", "CE2", "CM1", "CM2"]) assert(M.filter((x) => x.le[c]).length >= 15, "au moins 15 mots : " + c);
  for (const x of M) for (const [c, id] of Object.entries(x.le)) assert(c === "CM2" ? /^[A-Z]+\d*$/.test(id) : id.startsWith(c + "_"), "leçon d'une autre classe : " + x.w + " " + id);
  for (const x of M) {
    assert(/^[A-ZÀ-Ý]{4,13}$/.test(x.w) && /^[A-Z]+$/.test(nu(x.w)), "lettres A à Z, accents compris : " + x.w);
    assert(/\?/.test(x.q) && x.q.length <= 80, "question courte : " + x.w);
    for (const t of [x.q, x.hint]) assert(!nu(t).includes(nu(x.w)), "le mot est soufflé : " + x.w);
    assert(x.no.every((n) => n[0] === x.w[0]), "la première lettre donne la réponse : " + x.w);
    assert.strictEqual(x.no.length, 2); assert.strictEqual(new Set([x.w, ...x.no].map(nu)).size, 3, "choix en double : " + x.w);
    for (const n of x.no) assert(!nu(x.q + " " + x.hint).split(/[^A-Z]+/).includes(nu(n)), "mauvais choix cité dans la question ou l'indice : " + x.w + " / " + n);
  }
  const g = js.slice(js.indexOf("function openMotMystereZeze(){"), js.indexOf("function gamesCard(){"));
  assert(g.includes("if(petit)poser(mot[0])") && g.includes("if(pos===0)poser(mot[0])") && g.includes("if(6-lives>=2)aide=true"), "règle des aides");
  assert(g.includes("choisir?null:h('div',{class:'mm-mot'}"), "cases cachées pendant le choix");
  assert(g.includes("20+(aide?0:lives*5)"), "20 points quand les trois mots ont servi");
  assert(g.includes("filter(x=>x.le[cl])") && g.includes("v353Zeze(pose,true)"), "mots des leçons de la classe, Zézé en entier");
  assert(g.includes("prefers-reduced-motion:no-preference") && g.includes("if(calme()||!r0)return"), "mouvement réduit respecté");
});
test("106. Marché de Zézé : un seul jeu, montants des leçons vues, toujours composables, étoiles et record gardés (v391)", () => {
  const a = js.indexOf("const MZ_CLIENTS=["), b = js.indexOf("function mzOuvert()", a), c = js.indexOf("function openMarcheUnique(){"); assert(a > 0 && b > a && c > b, "bloc du Marché introuvable");
  const nf = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, " ");
  const M = new Function("nf", js.slice(a, b) + "return{MZ_CLIENTS,MZ_ART,mzNiveau,mzTirage,mzRetenue}")(nf);
  for (const f of [...M.MZ_CLIENTS.flatMap((x) => ["", ...(x.tient ? ["_tient", "_1000", "_2000", "_5000"] : [])].map((n) => "client_" + x.im + n)), ...Object.keys(M.MZ_ART), "comptoir"]) {
    const p = path.join(ROOT, "images_marche", f + ".webp"); assert(fs.existsSync(p) && fs.statSync(p).size < 45000, "image absente ou trop lourde : " + f);
    if (!f.startsWith("client_")) assert(sw.includes(`"./images_marche/${f}.webp"`), "image absente du mode hors ligne : " + f); /* les clients se gardent à la première partie : le pack est à 19 Mo */
  }
  let g = 7; const alea = () => (g = (g * 48271) % 2147483647) / 2147483647;
  for (const cl of ["CE1", "CE2", "CM1", "CM2"]) for (let sem = 1; sem <= 34; sem++) for (const o of [{}, { pro: true, rem: true }]) {
    const N = M.mzNiveau(cl, sem, o);
    for (let k = 0; k < 12; k++) {
      const t = M.mzTirage(N, alea), vus = new Set(), prix = {};
      for (let i = 0; i < 5; i++) {
        const x = t(i), ou = `${cl} semaine ${sem} : ${x && x.cle}`; assert(x && x.k === N.suite[i], "achat manquant " + ou);
        assert(x.but > 0 && x.pieces.reduce((s, v) => s + v, 0) === x.but && x.pieces.every((v) => N.caisse.includes(v)), "montant impossible à poser " + ou);
        assert(x.total <= N.max && (!x.don || x.don - x.total === x.but), "montant " + ou); assert(!vus.has(x.cle) || (cl === "CE1" && sem < 3), "achat en double " + ou); vus.add(x.cle); /* CE1 semaines 1-2 : 5 achats d’un article sous 100 F, il n’y a que 4 articles : un achat revient, au même prix */
        for (const l of x.L) { assert(!prix[l.id] || prix[l.id] === l.prix, "un article change de prix pendant la partie (critique 51 B4) " + ou); prix[l.id] = l.prix; }
        if (cl === "CE1") { assert(sem >= 5 || x.total <= 100, "CE1 : 100 F au plus avant la semaine 5 " + ou); assert(sem >= 12 || !x.don, "CE1 : la monnaie à rendre vient avec la soustraction " + ou); assert(sem >= 16 || !x.don || x.total % 100 === 0, "CE1 : pas de retenue avant la leçon " + ou); assert(x.L.every((l) => l.q === 1), "CE1 : pas de multiplication " + ou);
          if (sem < 15 && x.L[1] && x.total !== 100) assert(!M.mzRetenue(x.L[0].prix, x.L[1].prix), "CE1 : addition sans retenue avant la semaine 15 " + ou); }
        if (cl === "CE2") assert(!x.extra && (sem >= 10 || !x.don), "CE2 : ni remise ni proportion " + ou);
        if (!o.rem) assert(!x.extra, "remise ou proportion avant la leçon " + ou);
      }
    }
  }
  const z = js.slice(c, js.indexOf("if(MARCHE_UNIQUE){", c));
  assert(z.includes("lecon:'JEU_MARCHE'") && z.includes("kidKey('cap6:marche:'+today())") && z.includes("kidKey('cap6:fcfaBest')") && z.includes("if(servis>av)"), "mêmes clés qu'avant : rien n'est perdu");
  assert(z.includes("{noApi:true}") && !/say\((?![^;]*noApi)/.test(z), "aucune nouvelle voix payante");
  assert(z.includes("v353Zeze(p,true)") && z.includes("prefers-reduced-motion"), "Zézé en entier, mouvement réduit respecté");
  assert(js.includes("if(MARCHE_UNIQUE){openMarcheZeze=openMarcheUnique;openCalculFcfa=openMarcheUnique;") && js.includes("function openMarcheZeze(){") && js.includes("openCalculFcfa=function(){"), "les deux anciens jeux restent, un seul réglage pour y revenir");
});
test("107. critique 51 : chaque image citée par la page est gardée pour le hors ligne dans sw.js (chemins fixes et chemins composés)", () => {
  const bloc = (n) => { const m = sw.match(new RegExp("const " + n + "\\s*=\\s*\\[([\\s\\S]*?)\\];")); assert(m, n + " introuvable dans sw.js"); return [...m[1].matchAll(/"(\.\/[^"]+)"/g)].map((x) => x[1]); };
  const garde = new Set([...bloc("CORE_ASSETS"), ...bloc("IMAGE_ASSETS"), ...bloc("HOME_IMG"), /* critique 57 C2 : gardées après l'activation, selon la classe (CACHE_JEUX, test 140) */ ...bloc("GESTES_IMG"), ...bloc("COFFRE_IMG")]);
  /* gardés à la première visite, par choix (liste fermée : un nouveau fichier doit entrer dans sw.js ou ici, avec sa raison) */
  const aLaVisite = [
    /^\.\/images_cine\/ep\d\d_[a-z_]+_s\d+\.jpg$/, /* scènes des films : non gardées à l'installation (choix accepté) */
    /^\.\/images_accueil\/(matin[234]|recre|soir)\.webp$/, /* scènes du moment de la journée : sinon la page reprend matin1 */
    /^\.\/images_quiz\/(zeze_danse|zeze_encourage|zeze_foret)\.webp$/ /* films de Zézé dans le quiz : secours = une vue fixe gardée (zeze_repos, zeze_bras) */
    , /^\.\/images_dash\/(?!couverture|banco_loin|sol_|trait_)[a-z_]+\.webp$/ /* v488 · obstacles et plantes de la course en forêt (0,5 Mo) : gardés à la première partie ; sans eux, le fond, le chemin et Zézé sont là, et un panier remplace l'obstacle */
    /* critique 52 C1 : les lieux (ecole, kong, nimba…) ne sont plus excusés : Zézé Dash, le panier du bonus et le Jeu des paires s'en servent comme décor */
  ];
  const excuse = (u) => aLaVisite.some((r) => r.test(u));
  const IMG = /\.(?:webp|jpe?g|png|svg)$/i, manque = [];
  for (const m of js.matchAll(/\.\/((?:images_[a-z0-9_]+|croquis)(?:\/[A-Za-z0-9_-]+)*\/[A-Za-z0-9_.-]+\.(?:webp|jpe?g|png|svg))(?![A-Za-z0-9_])/g)) {
    const u = "./" + m[1];
    assert(fs.existsSync(path.join(ROOT, m[1])), "image citée mais absente du projet : " + u);
    if (!garde.has(u) && !excuse(u)) manque.push(u);
  }
  /* chemins composés : `./dossier/debut${…}` ou './dossier/debut'+… → tous les fichiers du dossier qui commencent ainsi */
  let composes = 0;
  for (const m of js.matchAll(/\.\/((?:images_[a-z0-9_]+|croquis)(?:\/[A-Za-z0-9_-]+)*)\/([A-Za-z0-9_-]*)(?=\$\{|'\s*\+|"\s*\+)/g)) {
    const dir = path.join(ROOT, m[1]); assert(fs.existsSync(dir), "dossier d'images absent : " + m[1]); composes++;
    for (const f of fs.readdirSync(dir)) if (f.startsWith(m[2]) && IMG.test(f)) { const u = `./${m[1]}/${f}`; if (!garde.has(u) && !excuse(u)) manque.push(u); }
  }
  /* critique 52 C1 · chemins sans « ./ » ni extension, complétés plus loin (ZD_LIEUX im:'images_quiz/ecole', BP_LIEUX…) */
  let nus = 0;
  for (const m of js.matchAll(/['"`]((?:images_[a-z0-9_]+|croquis)\/[A-Za-z0-9_-]+)['"`]/g)) {
    if (m[1].endsWith("_")) continue; /* début de nom (images_sci/s_ + numéro) : ce n'est pas un fichier */
    const ext = [".webp", ".jpg", ".png", ".svg"].find((e) => fs.existsSync(path.join(ROOT, m[1] + e)));
    assert(ext, "image citée mais absente du projet : " + m[1]); nus++;
    const u = "./" + m[1] + ext; if (!garde.has(u) && !excuse(u)) manque.push(u);
  }
  assert(nus >= 10, "chemins sans extension introuvables (" + nus + ") : le contrôle ne voit plus les décors des jeux");
  for (const k of ["BP_LIEUX"]) { const l = js.match(new RegExp("const " + k + "=\\[[^\\n]*\\];")); assert(l, k + " introuvable"); for (const x of l[0].matchAll(/im:'([^']+)'/g)) assert(garde.has("./" + x[1] + ".webp"), k + " : décor non gardé hors ligne : " + x[1]); }
  { const a = js.indexOf("const JP_LIEUX=["), l = js.slice(a, js.indexOf("];", a)); assert(a > 0, "JP_LIEUX introuvable"); for (const x of l.matchAll(/{id:'([a-z_]+)'/g)) assert(garde.has("./images_quiz/" + x[1] + ".webp"), "Jeu des paires : décor non gardé hors ligne : " + x[1]); }
  assert(composes >= 6, "chemins composés introuvables (" + composes + ") : le contrôle ne voit plus les images des jeux");
  for (const u of ["./images_voyage/carte.webp", "./images_voyage/masque.webp", "./images_marche/client_maman.webp", "./images_quiz/marche.webp"]) assert(garde.has(u), "image des jeux non gardée : " + u);
  assert(sw.includes("CORE_ASSETS.concat(IMAGE_ASSETS, HOME_IMG, OPTIONAL_HTML, voix)"), "CACHE_STATUS doit compter HOME_IMG (« Marche sans Internet »)");
  assert(!manque.length, "images citées par la page mais absentes de sw.js (IMAGE_ASSETS ou HOME_IMG) : " + [...new Set(manque)].join(", "));
});
test("108. critique 52 zone D : tirs au but à une seule bonne réponse, pièges des temps déjà vus, mauvaises réponses chiffrées plausibles, dictée audio (alt, petits mots, indices)", () => {
  const cut = (a, b) => { const i = js.indexOf(a), k = js.indexOf(b, i); assert(i > 0 && k > i, "bloc introuvable : " + a); return js.slice(i, k); };
  const src = cut("function makeRng(seed){", "function num(p,a,h,e,u)") + cut("const CJ_FUT=", "const CJ_PR=") + cut("const CS_NB=10;", "/* critique 52 · B7") + cut("function zdLeurres(", "/* critique 52 D9") + cut("function zgChoixDits(", "/* une matière après") + "const ZG_LETS=['A','B','C','D'];" + cut("function dictSansAcc(", "\n") + cut("const DICTEE_AUDIO_BANK={", "\n};") + "};" + cut("/* critique 52 D6 : on ne dit jamais", "/* cinq phrases");
  const M = new Function(src + ";return{makeRng,cjForms,CJ_IRR,CS_V,csTir,csTirage,csRegle,zdLeurres,zgChoixDits,DV_PH,DICTEE_AUDIO_BANK,dvCompare,dvIndice}")();
  const R = M.makeRng(52), V = Object.keys(M.CS_V), nu = (x) => x.replace(/^(je |j’)/, ""), TN = { "présent": "pr", "futur": "fut", "imparfait": "imp", "passé composé": "pc", "passé simple": "ps", "conditionnel": "cond", "plus-que-parfait": "pqp" };
  const tous = (L) => Object.fromEntries(L.map((t) => [t, V.filter((v) => M.cjForms(v, t, t === "ipv" ? 1 : 2) && (t !== "ipv" || !/^(?:être|avoir|pouvoir|vouloir|savoir)$/.test(v)))]));
  const reg = (v) => !M.CJ_IRR[v];
  const cas = [["CM2", tous(["pr", "fut", "imp", "pc", "cond", "ps", "pqp", "sub", "ipv"])], ["CM1", Object.assign(tous(["pr", "fut", "imp", "pc", "cond", "ipv"]), { ps: V.filter(reg) })], ["CE1", { pr: V.slice(0, 13), fut: V.slice(0, 13), pc: V.slice(0, 13) }]];
  let n = 0, nIpv = 0, nRiv = 0;
  for (const [cl, O] of cas) for (let g = 0; g < 300; g++) { const Q = M.csTirage(R, O, 10, cl); assert.strictEqual(Q.length, 10, "partie incomplète " + cl);
    for (const q of Q) { n++; if (q.t === "ipv") nIpv++;
      const fem = /(?:^|, )(?:Awa|elle|maman|elles|les filles) $/.test(q.av);
      const ok = new Set(q.t === "ipv" ? (q.p === 1 ? [1, 3, 4] : [3, 4]).map((x) => M.cjForms(q.v, "ipv", x)[0]) : q.p === 2 || q.p === 5 ? M.cjForms(q.v, q.t, q.p, fem) : [...M.cjForms(q.v, q.t, q.p, true), ...M.cjForms(q.v, q.t, q.p, false)]);
      assert.strictEqual(q.ch.filter((c) => ok.has(nu(c))).length, 1, "deux bonnes réponses (ou aucune) : " + q.txt + " [" + q.ch.join(" / ") + "]");
      assert.strictEqual(new Set(q.ch).size, 3, "trois choix distincts : " + q.txt);
      /* critique 53 D1 · un autre temps que le mot de temps n'exclut pas serait juste lui aussi */
      { const cue = q.av.split(", ")[0]; assert(!/^(?:Avant|Aujourd’hui|Maintenant|Avec plus de temps|Avec un peu d’aide)$/.test(cue), "mot de temps qui ne départage rien : " + q.txt);
        for (const c of q.ch) { if (c === q.a) continue; const w = nu(c);
          for (const u of ["pr", "fut", "imp", "pc", "ps", "cond", "pqp"]) { if (u === q.t) continue; const F = [...(M.cjForms(q.v, u, q.p, true) || []), ...(M.cjForms(q.v, u, q.p, false) || [])]; if (!F.includes(w)) continue;
            const P = ["imp", "pc", "ps", "pqp"], rival = (P.includes(q.t) && P.includes(u)) || (P.includes(q.t) && /^(?:ps|pqp)$/.test(q.t)) || (q.t === "fut" && /^(?:pr|cond)$/.test(u)) || (q.t === "cond" && /^(?:imp|pqp)$/.test(u)) || (q.t === "pr" && (cue !== "En ce moment" || u === "cond"));
            assert(!rival, "deux réponses justes : " + q.txt + " [" + q.ch.join(" / ") + "] (" + c + " = " + u + ")"); nRiv++; } } }
      for (const [c, pq] of Object.entries(q.pq)) { const m = pq.match(/^« (.+?) », c’est (?:le |l’)(.+?)\. /); if (m) assert(O[TN[m[2]]] && O[TN[m[2]]].includes(q.v), "temps pas encore vu pour ce verbe : " + c + " (" + q.mat + ")");
        if (/^j’/.test(c) && / va avec /.test(pq)) assert.fail("« j’ » devant la forme d’un autre sujet : " + c); }
      if (q.t === "sub" && (q.v === "être" || q.v === "avoir")) assert(/que (?:je sois|j’aie), que tu/.test(q.regle), "subjonctif d’être et d’avoir : les six formes");
    } }
  assert(n >= 9000 && nIpv > 300 && nRiv > 500, "pas assez de tirs essayés");
  for (const [v, u, t] of [[4800, "F", "Aya vend 4 lampes à 1 200 F l’une. Quel est le prix de vente total ?"], [1120000, "F", "Oncle Yao place 1 000 000 F au taux de 4 % par an pendant 3 ans."], [6800, "F", "Koffi a 6 500 F. Il a 300 F de moins que Yao."], [8, "", "Un chiffre est caché par « ? » : 545 3?4 + 505 705 = 1 051 089. Quel est ce chiffre ?"], [9500, "dL", "Convertis : 9,5 hL = ? dL"], [16926142, "", "Pose et effectue : 9 979 182 + 6 946 960"]])
    for (let k = 0; k < 40; k++) { const W = M.zdLeurres(v, u, t, R.f); assert.strictEqual(new Set([v, ...W]).size, 3, "deux mauvaises réponses : " + t);
      if (u === "F") assert(W.every((w) => w % 5 === 0), "francs : pas de pièce de 1 F");
      if (/chiffre/.test(t)) assert(W.every((w) => w >= 0 && w <= 9), "un chiffre va de 0 à 9");
      if (v % 10 === 0) assert(W.some((w) => w % 10 === 0 && String(w).match(/0*$/)[0].length >= String(v).match(/0*$/)[0].length), "la bonne réponse n’est pas le seul nombre rond : " + t);
      if (v > 1000 && v % 10) assert(W.every((w) => w % 10 === v % 10), "même chiffre des unités : " + t); }
  assert.strictEqual(M.zgChoixDits(["Koffi ne joue pas dehors.", "dansais"]), "Réponse A : Koffi ne joue pas dehors. Réponse B : dansais.", "voix des bandeaux");
  const meil = (cl, i, t) => { const ph = Object.assign({ t: M.DICTEE_AUDIO_BANK[cl][i] }, M.DV_PH[cl][i]); return [[ph.t].concat(ph.alt || []).map((x) => M.dvCompare(x, t)).sort((a, b) => a.fautes - b.fautes)[0], ph]; };
  assert.strictEqual(M.DICTEE_AUDIO_BANK.CM2[6], "Les filles ont courageusement réussi leur dictée préparée.", "la phrase enregistrée ne change pas");
  assert.strictEqual(meil("CM2", 6, "Les filles ont courageusement réussi leurs dictées préparées.")[0].fautes, 0, "leurs dictées préparées : juste");
  assert.strictEqual(meil("CE2", 5, "Kofi a terminé son devoir de français.")[0].fautes, 0, "Kofi : l’autre écriture du prénom");
  { const [C, ph] = meil("CE1", 6, "Maman prépare du riz o marché."); assert(C.fautes === 1 && !C.trop.length, "« o » est mis en face de « au »"); assert(!/à le marché » se dit/.test(M.dvIndice(C.mots.find((x) => !x.ok), ph)), "indice de « au »"); }
  { const [C, ph] = meil("CM1", 2, "Le soleil brillait quand soudain l’orage éclatta."); assert(/lettre en trop/.test(M.dvIndice(C.mots.find((x) => !x.ok), ph)), "éclatta : l’indice parle de la lettre doublée"); }
  /* critique 53 D3 · la bonne réponse chiffrée n'est plus « le nombre du milieu » */
  { const rang = [0, 0, 0]; for (let k = 0; k < 3000; k++) { const v = [7, 48, 250, 1350, 4800, 36000, 125][k % 7] * (1 + (k % 5)), W = M.zdLeurres(v, k % 2 ? "F" : "", "Combien ?", R.f); assert.strictEqual(new Set([v, ...W]).size, 3, "trois choix"); rang[[v, ...W].sort((a, b) => a - b).indexOf(v)]++; }
    rang.forEach((x) => assert(x > 800 && x < 1200, "place de la bonne réponse : " + rang.join(" / "))); }
  /* critique 53 D2, D4 et zones A/B · dictée : plus de « Nous finirons » accepté, une vraie règle pour chaque mot, la lettre oubliée à la fin est dite */
  assert.strictEqual(M.DICTEE_AUDIO_BANK.CM1[4], "Nous finirions cet exercice avant la récréation.", "la phrase enregistrée ne change pas");
  assert(meil("CM1", 4, "Nous finirons cet exercice avant la récréation.")[0].fautes >= 1, "« Nous finirons » ne s’entend pas comme « Nous finirions »");
  for (const [cl, i, t] of [["CM1", 2, "Le soleille brillait quand soudain l’orage éclata."], ["CM1", 1, "Aya et Mariam sont arrivées tôt ce matain."], ["CM2", 3, "Les mangues que mamant a achetées sont très sucrées."], ["CE1", 6, "Maman prépare dé riz au marché."], ["CE1", 1, "Awa mange unee belle mangue."], ["CE2", 6, "Il faut protéger lé arbres de la forêt."]]) {
    const [C, ph] = meil(cl, i, t), x = C.mots.find((y) => !y.ok), ind = M.dvIndice(x, ph); assert(!/Réécoute ce mot : il a/.test(ind) && !ind.includes("« " + x.m + " »"), "une règle sans la réponse : " + t + " → " + ind); }
  for (const [cl, i, t] of [["CE1", 7, "Mon ami joue au ballo rouge."], ["CM2", 7, "Chaqu citoyen participe à la paix par son travail honnête."]]) { const [C, ph] = meil(cl, i, t); assert(/Il manque une lettre à la fin/.test(M.dvIndice(C.mots.find((y) => !y.ok), ph)), "lettre oubliée à la fin : " + t); }
  { const [C, ph] = meil("CM2", 1, "Les élève préparent sérieusement leur examen du CEPE."); assert(/plusieurs : il manque une lettre à la fin/.test(M.dvIndice(C.mots.find((y) => !y.ok), ph)), "élève/élèves : le s du pluriel"); }
  for (const cl in M.DV_PH) M.DV_PH[cl].forEach((p, i) => { for (const w of M.DICTEE_AUDIO_BANK[cl][i].replace(/[.,]/g, "").split(" ")) assert(p.m[w] || /^(?:le|la|les)$/i.test(w), "mot sans règle : " + w + " (" + cl + " " + (i + 1) + ")"); });
  assert(js.includes("titre=n>Math.max(2,nMots()/2)?'Beaucoup de mots à revoir'") && js.includes("'Il manque le point à la fin de la phrase.'") && js.includes("${n0?`, ${n0} à revoir`:''}"), "dictée : compteur, annonce du point, bilan « à revoir »");
  /* critique 53 D5 et D6 · le trou se dit « blanc » ; un seul point après « … » ; TVA 18 % */
  assert(js.includes("mt==='maths'?' … ':' … blanc … '") && js.includes("critique 53 D5 : « … la carotte. » ne reçoit pas un second point"), "voix : le trou et le point final");
  assert(js.includes("const rate=18;") && !js.includes("R.pick([9,18])"), "factures : TVA 18 %");
  const sp = cut("function openGameConjSprint(){", "/* ===== v410 · Jeu des paires"); assert(sp.includes("if(csFerme())") && !js.includes("if(!out.pr)pose('pr'"), "pas de présent avant la leçon : le jeu attend");
});
test("c53b. critique 53 zone B : sujets type notés au barème du CEPE, rédaction hors sujet repérée, étoiles au même format", () => {
  assert(js.includes("function isCepeQuiz(Q){return !!(Q&&!Q.preview&&/^(CEPE|ANNALE_|SUJET)/.test(Q.lecon||''))}"), "les sujets type (SUJET*) doivent être pondérés comme au CEPE");
  assert(js.includes("function g3W(d,x){const cw=/^(CEPE|ANNALE_|SUJET)/"), "le détail des points doit suivre le même barème");
  const W = (q, cw) => q.pts != null ? q.pts : cw ? (q.type === "mental" ? 2 : q.type === "probleme" ? 5 : 1) : 1;
  const qs = [{ type: "mental" }].concat(Array(8).fill({ type: "num" }), [{ type: "probleme" }, { type: "probleme" }]);
  const tot = qs.reduce((a, q) => a + W(q, true), 0), sansPb = qs.filter((q) => q.type !== "probleme").reduce((a, q) => a + W(q, true), 0);
  assert(Math.round(sansPb / tot * 40) / 2 <= 12, "un sujet de maths sans les problèmes ne doit pas dépasser 12/20");
  const i = js.indexOf("const G3_SUJ_MOTS="), k = js.indexOf("{const _g=g3RedacGrade;", i); assert(i > 0 && k > i, "contrôle du hors-sujet introuvable");
  const M = new Function(js.slice(i, k) + ";return{g3HorsSujet}")();
  const lettre = "Cher Yao, merci pour ta lettre. Mes vacances à Abidjan étaient très belles. Nous sommes allés à la plage et nous avons mangé du poisson braisé. Ton ami Kouamé.";
  const regl = "Article 1 : chaque élève doit arriver à l’heure. Article 2 : il faut lever le doigt pour parler. Article 3 : il est interdit de se battre. Nous devons respecter le maître.";
  const suR = "Rédige le règlement de ta classe : écris les règles que chaque élève doit respecter pour bien travailler ensemble. (8 lignes)";
  assert(M.g3HorsSujet(suR, lettre).hors, "une lettre de vacances est hors sujet pour le règlement de la classe");
  assert(!M.g3HorsSujet(suR, regl).hors, "un vrai règlement n’est pas hors sujet");
  assert(js.includes("if(H&&H.hors)met('Vérifie que tu parles bien du sujet')") && !js.includes("G.note=3;G.hs=1"), "doute sur le sujet : un simple rappel, la note n’est pas plafonnée");
  assert(!M.g3HorsSujet("Tu es Kouamé. Réponds à la lettre de Yao : raconte-lui tes vacances à Abidjan et pose-lui des questions sur la ferme. (8 lignes)", lettre).hors, "la lettre à Yao traite son sujet");
  for (const t of ["⭐ ${cag}`", "Niv. ${st.lvl} · ⭐ ${cagnotte()}", "Il te restera ${cag-it.prix} étoile", "Durée réelle", "Moyenne : ${nf(moy)}/20"]) assert(!js.includes(t), "texte à corriger encore présent : " + t);
});
test("109. bonus du jour : le panier quitté se reprend le même jour, sans rejouer une question corrigée ni gagner deux fois (v412)", () => {
  const i = js.indexOf("function openDefiJourZeze(){"), b = js.slice(i, js.indexOf("ov.append(h('style'", i)); assert(i > 0 && b.length > 5000, "bonus introuvable");
  assert(/res\.push\(ok\);coursNote\(\);/.test(b), "la réponse est gardée dès qu’elle est donnée, avant la question suivante");
  assert(b.includes("const cours=already||prac?null:coursLit();"), "un panier fini ne se reprend pas");
  assert(b.includes("i=res.length;garnit(okN());if(i>=qs.length)return bpFinir();"), "on reprend après la dernière réponse donnée");
  assert(/localStorage\.setItem\(doneKey,JSON\.stringify\(already\)\)\}catch\(e\)\{\}coursOte\(\);/.test(b), "le panier fini efface la partie en cours");
  assert(!b.includes("while(res.length<qs.length)res.push(false)"), "quitter ne compte plus les questions pas faites comme fausses");
  assert(b.includes("'cap6:bonusCours:'+dayKey+':'+cl"), "un panier par jour et par classe");
});
test("c54b. critique 54 zone B : bonus fait avant la séance, pas de record à 0 au Marché (la rédaction hors sujet suit la règle de la v416)", () => {
  const e = js.slice(js.indexOf("/* ── v414-c54b ── */"), js.indexOf("try{ccApplyStored()}catch(e){}"));
  assert(e.length > 100 && e.includes("if(e3&&e3.done&&!(P.s1done&&e2&&e2.done)){e3.done=false") && e.includes("quand tu auras fait ta séance du jour"), "le bonus fait avant la séance ne coche pas l’étape 3");
  assert(js.includes("if(!(k>0))return null;/* v414-c54b B54-05"), "Marché : pas de « Ton record : 0 client »");
});
test("c54d. critique 54 zone D : « sûr » et « dû » ne passent plus pour « sur » et « du », fin du train cohérente (étoiles, message, voix)", () => {
  const cut = (a, b) => { const i = js.indexOf(a), k = js.indexOf(b, i); assert(i > 0 && k > i, "bloc introuvable : " + a); return js.slice(i, k); };
  const src = cut("function dictSansAcc(", "\n") + cut("const DICTEE_AUDIO_BANK={", "\n};") + "};" + cut("/* critique 52 D6 : on ne dit jamais", "/* cinq phrases");
  const M = new Function(src + ";return{DV_PH,DICTEE_AUDIO_BANK,dvCompare,dvIndice}")();
  const B = M.DICTEE_AUDIO_BANK, ph = (cl, i) => Object.assign({ t: B[cl][i] }, M.DV_PH[cl][i]);
  assert.strictEqual(B.CE1[0], "Le chat dort sur le tapis.", "la phrase enregistrée ne change pas");
  assert.strictEqual(B.CM1[6], "Les grands fleuves coulent du nord vers le sud.", "la phrase enregistrée ne change pas");
  /* D1 */
  for (const [cl, i, faux] of [["CE1", 0, "Le chat dort sûr le tapis."], ["CM1", 6, "Les grands fleuves coulent dû nord vers le sud."], ["CM1", 7, "Elles se sont réveillées dès le lever dû jour."]]) {
    assert.strictEqual(M.dvCompare(B[cl][i], B[cl][i]).fautes, 0, "phrase juste : " + B[cl][i]);
    const C = M.dvCompare(B[cl][i], faux); assert.strictEqual(C.fautes, 1, "l’accent en trop est une faute : " + faux);
    const x = C.mots.find((y) => !y.ok), t = M.dvIndice(x, ph(cl, i)); assert(t && !/« (sur|du) »/.test(t), "l’indice ne donne pas le mot : " + t); }
  assert.strictEqual(M.dvCompare("Les fleurs fraîches parfument le jardin du village.", "Les fleurs fraiches parfument le jardin du village.").fautes, 0, "fraiches (1990) passe toujours");
  /* D7 · les indices ne donnent plus le mot */
  for (const [cl, i, w] of [["CE1", 5, "Les"], ["CE1", 7, "Mon"]]) { const r = M.DV_PH[cl][i].m[w]; assert(r && !new RegExp("« ?" + w.toLowerCase() + " ?»|\\b" + w.toLowerCase() + "\\b", "i").test(r.replace(/^[A-Z]\S*/, "")), "indice qui donne le mot : " + r); }
  /* A54-4 · lettre finale oubliée : seule la partie de la règle qui parle de la fin */
  { const i = B.CE2.findIndex((x) => /courent/.test(x)); assert(i >= 0, "phrase des chevaux introuvable"); const C = M.dvCompare(B.CE2[i], B.CE2[i].replace("courent", "couren")), t = M.dvIndice(C.mots.find((y) => !y.ok), ph("CE2", i)); assert(/fin du mot/.test(t) && /-.?ent/.test(t) && !/Un seul r/.test(t), "couren : " + t); }
  /* D3, A54-1, B54-02 · étoiles et message du train */
  const g = new Function(cut("function g43Factor(", "\n") + cut("function g43Stars(", "\n") + ";const gameStarsLeft=()=>60;return g43Stars")();
  const tm = cut("function openGameTrain", "const partie=()=>"); assert(tm.includes("g43Stars(justes(),Math.max(NB,reps.length),4,30,0.04)"), "barème du train");
  const st = [0, 1, 2, 3, 4, 5, 6, 7, 8].map((b) => g(b, 8, 4, 30, 0.04)); assert(st[1] > 0 && st[4] >= 16 && st[8] === 30, "barème : " + st.join(","));
  for (let b = 1; b < 9; b++) assert(st[b] >= st[b - 1], "plus de trains réussis ne rapporte jamais moins");
  assert(tm.includes("'Pas d’étoile cette fois : il faut au moins un train réussi du premier coup. Tu y es presque !'") && tm.includes("h('p',{class:'tm-st'},tmMsg(b,N,g))"), "message de fin propre au train");
  assert(!tm.includes("v348StarsMsg(0))") && !js.includes("Pense à fraise") && !js.includes("À son amie,") && !js.includes("Aux parents,"), "ancien message ou phrase à corriger");
  assert(tm.includes("e.tagName!=='DETAILS'&&!(e.classList&&e.classList.contains('tm-act'))") && tm.includes("' étoiles':' étoile'"), "texte lu de la fin du train");
  assert(tm.includes("n++;errIci=0;"), "deux erreurs au même endroit avant de montrer le wagon");
});
test("c54c. critique 54 zone C : le train des mots compte comme un jeu, la carte diplôme se range sous le bouton principal", () => {
  const i = js.indexOf("function g4EstJeu(e){"), k = js.indexOf("\n", i); assert(i > 0 && k > i, "g4EstJeu introuvable");
  const G = new Function(js.slice(i, k) + ";return g4EstJeu")();
  assert(G({ lecon: "TRAIN_MOTS" }), "une ancienne partie de train (sans game:1) est un jeu");
  assert(G({ lecon: "TRAIN_MOTS", game: 1 }) && G({ lecon: "JEUX_LECT_PNAPAS", game: 1 }) && G({ lecon: "JEU_PAIRES" }), "train, bingo/chaîne des ateliers et paires sont des jeux");
  assert(!G({ lecon: "CONJ_PRESENT" }) && !G({ lecon: "CEPEM" }), "un vrai entraînement n’est pas un jeu");
  assert(js.includes("{date:today(),lecon:'TRAIN_MOTS',game:1,score:justes()"), "le train enregistre game:1 comme les autres jeux");
  const a = js.indexOf("function c54Act(j,e,g){"), A = new Function(js.slice(a, js.indexOf("\n", a)) + ";return c54Act")();
  assert(A(0, 0, 1) === "0 séance et 1 jeu" && A(1, 2, 3) === "1 séance, 2 entraînements et 3 jeux" && A(2, 1, 0) === "2 séances et 1 entraînement", "bilan parent : les jeux sont nommés à part");
  assert(js.includes("const act7=c54Act(j7.length,") && js.includes("${c54Act(w7.length,"), "espace parent et bilan à envoyer utilisent le compte séparé");
  assert(!/const act7=`\$\{j7\.length\} séance/.test(js), "l’ancien compte (jeux = entraînements) ne doit plus exister");
  const d = js.split("w.querySelector('.card.hero .hero-cta')||w.querySelector('.card.hero')").length - 1;
  assert(d === 2, "les deux rangements de la carte « Nouveau diplôme » repèrent le bouton principal par sa classe (" + d + ")");
  assert(!js.includes("const go=[...w.querySelectorAll('button')].find(b=>/C’est parti|C'est parti/.test(b.textContent));"), "plus de recherche du bouton par l’ancien texte « C’est parti »");
});
test("110. Marché : le client servi n'emporte que les articles demandés, au bon nombre, et il en reste sur l'étal (v414)", () => {
  const i = js.indexOf("const MZ_ART={"), k = js.indexOf("const mzArg=v=>", i); assert(i > 0 && k > i, "étal introuvable");
  const M = new Function("h", js.slice(i, k) + ";return{MZ_ART,MZ_UN,MZ_VUS,mzStock,mzPrend}")((t, a, ...e) => ({ t, a, e, dataset: {}, style: {}, querySelectorAll() { return this.e; } }));
  for (const id in M.MZ_ART) for (const lot of [0, 1]) for (let q = 1; q <= (lot ? 6 : 4); q++) {
    if (lot && Math.min(...M.MZ_ART[id].x) > 500) continue; const st = M.mzStock({ id, q, a: M.MZ_ART[id] }, lot), T = M.mzPrend(st, id, q);
    assert.strictEqual(T.length, q, `${id} : ${q} demandés, ${T.length} partis`); assert.strictEqual(new Set(T.map(([im, r]) => st.e.indexOf(im) + "/" + r)).size, q, "le même article part deux fois");
    assert(!M.MZ_VUS[id] || st.e.length * M.MZ_VUS[id] > q, `${id} : l'étal est vide après ${q}`);
    if (M.MZ_UN[id]) assert(fs.existsSync(path.join(ROOT, `images_marche/${id}_un.webp`)), "découpe manquante : " + id); }
  assert(!js.includes("mzVendu") && !js.includes("Étal vide : tout est vendu"), "la pile entière ne part plus");
});
test("112. Rédaction : une copie qui ne reprend pas les mots de la consigne garde sa note, avec un simple rappel ; copie recopiée ou sans phrase : toujours plafonnée (v415)", () => {
  const i = js.indexOf("function redacEvalLocal("), k = js.indexOf("function redacCard(", i), f = js.slice(i, k); assert(i > 0 && k > i, "correcteur introuvable");
  assert(!/offTopic\)note=/.test(f), "la note ne doit plus baisser"); assert(f.includes("else if(offTopic)amel.push('Vérifie que tu parles bien du sujet')"), "le rappel est affiché");
  assert(f.includes("if(nonsense)note=Math.min(note,2)") && f.includes("if(copied)note=Math.min(note,2);else if(dupHeavy)note=Math.min(note,4)"), "liste de mots, consigne recopiée ou phrases répétées : plafonds gardés");
});
test("111. Défi Tables : la plantation de Zézé, seulement les tables vues, quatre réponses expliquées, récolte au doigt ou au bouton (v415)", () => {
  const i = js.indexOf("function plMax(cl){"), k = js.indexOf("function openDefiTables(){", i); assert(i > 0 && k > i, "plantation introuvable");
  let sem = 15; const mag = {}; const M = new Function("c1Sem", "c1Vue", "c2Garde", "tbGet", "tbLevel", "LS", "kidKey", js.slice(i, k) + ";return{plMax,plDiv,plTirage,plChoix}")(() => sem, (id, s) => sem >= s, () => [], () => ({}), f => 0, { get: x => mag[x], set: (x, v) => { mag[x] = v; } }, x => x);
  let g = 7; const R = { f: () => (g = (g * 16807) % 2147483647) / 2147483647, shuffle(a) { a = a.slice(); for (let n = a.length - 1; n > 0; n--) { const j = Math.floor(R.f() * (n + 1)); [a[n], a[j]] = [a[j], a[n]]; } return a; } };
  for (const cl of ["CE1", "CE2", "CM1", "CM2"]) for (sem of [1, 8, 15, 18, 26]) for (let n = 0; n < 40; n++) {
    const [ma, mb] = M.plMax(cl), T = M.plTirage(R, cl, 10); assert(T.length >= 8 && new Set(T.map(q => q.id)).size === T.length, cl + " : partie trop courte ou calcul répété");
    for (const q of T) { assert(q.a >= 2 && q.a <= ma && q.b >= 2 && q.b <= mb && ma <= 10 && mb <= 10, `${cl} semaine ${sem} : ${q.id} pas encore vu`); if (cl === "CE1") assert(q.a <= 5 && !q.div, "CE1 : tables de 2 à 5, sans division");
      const c = M.plChoix(R, q, cl); assert(c.ch.length === 4 && new Set(c.ch).size === 4 && c.ch.includes(q.div ? q.b : q.a * q.b), "quatre réponses dont la bonne : " + q.id);
      for (const v of c.ch) assert(v > 0 && (v === c.ans || c.pq.get(v)), "chaque erreur est expliquée : " + q.id + " " + v); } }
  const J = js.slice(k, js.indexOf("ccApplyStored()}catch(e){}\nboot()", k)); for (const x of ["'Tout récolter'", "pointerdown", "pointermove", "prefers-reduced-motion", "cap6:plantBest:"]) assert(js.includes(x) && (J.includes(x) || x === "pointermove"), "manque : " + x);
  for (const n of ["horizon", "terre", "vert", "mur", "feuilles", "ananas", "couverture", "brume", "volutes"]) assert(fs.existsSync(path.join(ROOT, `images_ananas/${n}.webp`)) && sw.includes(`./images_ananas/${n}.webp`), "image absente ou pas gardée hors ligne : " + n);
  assert(js.includes("body.replaceChildren(carte,scene,reps4,zeze)") && js.includes("const range2=") && js.includes("h('div',{class:'pl-coin'},panier)"), "Zézé, grand, se tient à côté de la carte ; le panier reste au champ");
  assert(js.includes("if(tgt&&tgt.matches('[data-close]'))tgt=null;"), "pendant un jeu, le clavier ne retombe jamais sur Quitter");
  assert(js.includes(".brume .pl-r *{visibility:hidden!important}") && js.includes("nuee=cl==='CM1'||cl==='CM2'?"), "CM1 et CM2 : le champ reste caché sous la brume avant la réponse");
  assert(js.includes("plantBest):(?:CE1|CE2|CM1|CM2)"), "le record voyage dans la sauvegarde"); assert(!js.includes("bestTables"), "l'ancien chrono est retiré");
});
test("113. Rédaction de l'épreuve : les 3 points du sujet ne partent que si le hors-sujet est sûr ; une copie pleine de fautes les garde (v416)", () => {
  const i = js.indexOf("const G3_SUJ_MOTS="), k = js.indexOf("{const _g=g3RedacGrade", i); assert(i > 0 && k > i, "détection introuvable");
  const M = new Function(js.slice(i, k) + ";return{g3SurHorsSujet}")(), S = "Rédige le règlement de ta classe : écris les règles que chaque élève doit respecter pour bien travailler ensemble. (8 lignes)";
  const plage = "Pendant les vacances, je suis allé à la plage de Bassam avec mon oncle. D'abord, nous avons pris le car très tôt. La mer était belle et les vagues étaient hautes. J'ai joué dans le sable et ma cousine a ramassé des coquillages. À midi, nous avons mangé du poisson. Enfin, le soir, nous sommes rentrés fatigués mais contents.";
  const faute = "lé réglemen de la clase on doi arivé a leur é di bonjour o metre il fo pa bavardé can le metre parl on lev le doi pour parlé il fo respecté les camarad on ne jet pa lé papié par ter celui ki fé du brui va o fon de la clase é il é puni on doi apran sé leson tou lé jour";
  assert.strictEqual(M.g3SurHorsSujet(S, plage), true, "vacances à la place du règlement : hors sujet"); assert.strictEqual(M.g3SurHorsSujet(S, faute), false, "copie pleine de fautes, dans le sujet");
  assert.strictEqual(M.g3SurHorsSujet("Sujet inconnu de la liste.", plage), false, "sujet inconnu : on ne retire rien"); assert.strictEqual(M.g3SurHorsSujet(S, "Je suis allé à la plage. La mer était belle."), false, "texte trop court : on ne retire rien");
  assert(js.includes("A.bareme.sujet=0") && js.includes("A.bareme.organisation+A.bareme.vocabulaire+A.bareme.langue"), "seulement les points du sujet");
});
test("114. Rédaction de l'épreuve : la correction de fin explique la note, aussi en mode copie d'examen (v417)", () => {
  const i = js.indexOf("{const _g=g3RedacGrade"), k = js.indexOf("function g3RenderRedacQ", i); assert(i > 0 && k > i, "correction introuvable");
  const note = (sur, hors) => { const ret = { bareme: { sujet: 3, organisation: 2, vocabulaire: 2, langue: 1 }, a_ameliorer: ["Fais des phrases plus courtes."] };
    return new Function("sur", "hors", "ret", "let g3RedacGrade=()=>({wc:60,note:8,ret,res:{ok:.8,r:'8/10 · 60 mots'}});const g3SurHorsSujet=()=>sur,g3HorsSujet=()=>({hors});" + js.slice(i, k) + ";return g3RedacGrade({sujet:'x'},'y')")(sur, hors, ret); };
  const A = note(true, true), B = note(false, true), C = note(false, false);
  assert.strictEqual(A.note, 5); assert(/tu perds les 3 points du sujet/.test(A.res.exp), "hors sujet sûr : la correction dit pourquoi");
  assert.strictEqual(B.note, 8); assert(/Vérifie que tu parles bien du sujet/.test(B.res.exp), "doute : simple rappel"); assert.strictEqual(C.res.exp, "Fais des phrases plus courtes.");
  assert(js.includes("x.exp?h('span',{class:'small muted'},x.exp)"), "la correction affiche l'explication");
  const e = js.match(/function essai2\(x\)\{[^\n]*/)[0], E2 = new Function(e + ";return essai2")();
  assert.strictEqual(E2({ ok: 0.5, redac: 1 }), false, "une rédaction à 5/10 n'est pas une réponse trouvée au 2e essai"); assert.strictEqual(E2({ ok: 0.5 }), true);
});
test("115. L'awalé remplace le Duel à deux : vraies règles, débuts vivants, Zézé battable, questions des leçons vues, anciens résultats gardés (v418)", () => {
  const i = js.indexOf("const AW_DEB="), k = js.indexOf("function openAwale(){", i); assert(i > 0 && k > i, "awalé introuvable");
  const M = new Function(js.slice(i, k) + ";return{AW_DEB,awSeme,awPeut,awZeze}")(), som = P => P.reduce((a, b) => a + b, 0);
  for (const D of M.AW_DEB) assert(D.length === 6 && som(D) === 24 && D.filter((_, x) => M.awSeme(D.concat(D), x, 0).g).length > 2, "24 graines de chaque côté, au moins trois prises dès le premier tour");
  let r = M.awSeme([1, 2, 0, 4, 3, 1, 3, 2, 1, 4, 0, 3], 4, 0); assert.deepStrictEqual([r.va, r.fin, r.pris, r.g], [[5, 6, 7], 7, [7], 3], "la dernière graine fait 3 chez l'autre : prise");
  r = M.awSeme([0, 0, 0, 0, 0, 3, 1, 1, 1, 4, 0, 0], 5, 0); assert.deepStrictEqual([r.pris, r.g], [[8, 7, 6], 6], "les cases qui se suivent avec 2 ou 3 sont prises aussi");
  r = M.awSeme([2, 0, 0, 0, 0, 2, 1, 1, 0, 0, 0, 0], 5, 0); assert(r.g === 0 && r.trop && som(r.P) === 6, "on ne prend jamais toutes les graines de l'autre");
  r = M.awSeme([14, 0, 0, 0, 0, 0, 4, 4, 4, 4, 4, 4], 0, 0); assert(r.P[0] === 0 && r.va.length === 14 && !r.va.includes(0), "12 graines ou plus : on saute la case de départ");
  r = M.awSeme([0, 1, 1, 0, 0, 0, 5, 0, 0, 0, 0, 0], 1, 0); assert(r.g === 0, "pas de prise de son propre côté");
  assert.deepStrictEqual(M.awPeut([0, 1, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0], 0), [4], "il faut nourrir l'autre quand il n'a plus rien"); assert.deepStrictEqual(M.awPeut([0, 1, 0, 0, 3, 0, 0, 0, 1, 0, 0, 0], 0), [1, 4]);
  /* un enfant qui répond juste 3 fois sur 4 et vise une fois sur deux gagne au moins une partie sur deux ; au hasard, il gagne encore parfois */
  let g = 11; let vide = 0; const f = () => (g = (g * 16807) % 2147483647) / 2147483647, joue = vise => { let v = 0; for (let n = 0; n < 1400; n++) { const D = M.AW_DEB[n % M.AW_DEB.length]; let sec = 0, pr = 0, P = D.concat(D); const s = [0, 0];
    for (let t = 0; t < 16; t++) { const j = t % 2, L = M.awPeut(P, j); if (!L.length) break; if (f() < .25) continue; let c; if (j) c = M.awZeze(P, L, s[1] - s[0], f, sec); else if (f() < vise) c = L.slice().sort((a, b) => M.awSeme(P, b, 0).g - M.awSeme(P, a, 0).g)[0]; else c = L[Math.floor(f() * L.length)]; const S = M.awSeme(P, c, j); P = S.P; s[j] += S.g; if (!j) { sec = S.g ? 0 : sec + 1; if (S.g) pr++; } assert.strictEqual(som(P) + s[0] + s[1], 48, "aucune graine perdue"); }
    if (s[0] > s[1]) v++; if (vise === 1 ? pr < 2 : !s[0]) vide++; } return v / 1400; };
  assert(joue(.5) > .5, "Zézé doit rester battable"); assert(joue(1) > .7 && vide / 1400 < .06, "peu de parties où l'enfant qui vise ne prend presque rien : " + vide); vide = 0; assert(joue(0) > .4 && vide / 1400 < .12, "même au hasard, l'enfant prend des graines presque à chaque partie : " + vide);
  const J = js.slice(k, js.indexOf("/* ===== v425 ·", k)); for (const x of ["tire=zdTirage()", "lecon:'JEU_AWALE'", "prefers-reduced-motion", "'Comment jouer ?'", "Contre Zézé", "Avec un grand"]) assert(J.includes(x), "manque : " + x);
  /* v420 · les graines gagnées par terre : une place par graine, dans le rectangle, sans deux graines au même endroit, et plus un seul panier */
  assert(!/panier/i.test(J.replace("plus de paniers", "")), "il reste un panier dans l'awalé"); const q = js.indexOf("function awTas("), awTas = new Function(js.slice(q, js.indexOf("/* semer la case i", q)) + ";return awTas")();
  for (const [l, m] of [[4.4, 6.5], [5.2, 5], [9, 3], [5.6, 3.2]]) { const P = awTas(l, m, 0, 0); assert(P.length >= 22, "au moins 22 graines visibles : " + P.length); P.forEach(([x, y], n) => { assert(Math.abs(x) <= l / 2 && Math.abs(y) <= m / 2, "graine hors du tas"); P.slice(0, n).forEach(([a, b]) => assert(Math.hypot(x - a, y - b) > (n < 24 ? .42 : .3), "deux graines au même endroit")); }); }
  assert(!js.includes("openDuel2J") && js.match(/DUEL_2J:1/g).length === 2 && js.match(/JEU_AWALE:1/g).length === 2, "l'ancien duel est retiré, ses résultats restent comptés"); assert(js.includes("num('awaleBest:'+c)") && js.includes("|awaleBest|"), "le record voyage dans la sauvegarde");
  /* v421 · Zézé n'est plus dans le côté d'un joueur : il a sa place, calculée pour la colonne laissée libre, et il réagit à chaque prise */
  assert(js.includes("cotes[0].e,zeze,main)") && !js.includes("prepend(zeze)") && js.includes("const prend=(S0,j,cb)=>{reagit(j);"), "Zézé a sa propre place dans l'awalé et réagit quand des graines sont prises");
  assert(js.includes("n’a plus de graines !") && js.includes("classList.toggle('non',non)") && js.includes("'Pas cette case !'"), "quand il faut nourrir l'autre, la règle est dite et une case refusée explique pourquoi");
  assert(!/data-close\]'\);if\(b\)b\.focus\(\)\},40\)/.test(js) && js.includes("!ov.contains(document.activeElement))ov.focus("), "à l'ouverture d'un jeu, le clavier ne tombe pas sur Quitter");
  for (const n of ["plateau", "graine", "couverture"]) assert(fs.existsSync(path.join(ROOT, `images_awale/${n}.webp`)) && sw.includes(`./images_awale/${n}.webp`), "image absente ou pas gardée hors ligne : " + n);
});
test("116. Awalé et plantation : étoiles selon le vrai hasard, et arrêter ne rapporte jamais plus que finir (v422)", () => {
  const f = js.match(/function g43Factor\(right,total,chance\)\{[^\n]*/)[0], g = js.match(/function g43Stars\(right,total,per,max,chance\)\{[^\n]*/)[0];
  const S = new Function(f + '\n' + g + ';return g43Stars')(), pl = (b, n, NB) => S(b, Math.max(NB, n, 1), 3, 30, 0.25), aw = (b, n, fin) => S(b, fin ? Math.max(1, n) : Math.max(8, n), 3, 24, 1 / 3);
  assert(js.includes("etoiles=()=>g43Stars(justes(),Math.max(NB,reps.length,1),3,30,0.25)"), "plantation : formule des étoiles");
  assert(js.includes("etoiles=()=>g43Stars(bons[0],phase==='fin'?Math.max(1,reps.length):Math.max(NT,reps.length),3,24,1/3)"), "awalé : formule des étoiles");
  assert(pl(5, 10, 10) > 0 && pl(3, 3, 10) <= pl(3, 10, 10) && pl(3, 3, 10) < pl(5, 10, 10), "plantation : 5 sur 10 rapporte, arrêter à 3 champs ne rapporte pas plus");
  for (let b = 0; b <= 8; b++) for (let n = b; n <= 8; n++) assert(aw(b, n, false) <= aw(b, 8, true), "awalé : arrêter à " + b + "/" + n + " rapporte plus que finir");
  assert(aw(3, 3, false) < aw(5, 8, true) && aw(4, 6, true) >= 7, "awalé : abandon à 3/3 sous une partie finie à 5/8, 4 sur 6 rapporte");
  assert(js.includes("etoiles=()=>g43Stars(justes(),Math.max(NB*5,reps.length),2,30,0.46)") && js.includes("P:P.slice(0,5).map("), "Jeu des paires : 5 paires par photo, hasard 46 %, abandon jamais mieux payé que la fin");
});
test("117. Le gbaka remplace les quatre jeux de vitesse : billet jugeable seul, un sur trois juste, taper au hasard ne paie pas, anciens résultats gardés (v426)", () => {
  const i = js.indexOf("const GB_HASARD="), k = js.indexOf("function openGbaka(){", i); assert(i > 0 && k > i, "gbaka introuvable");
  const m = js.indexOf("function zdMele("), mele = js.slice(m, js.indexOf("\n", m)), M = new Function(mele + ";" + js.slice(i, k) + ";return{GB_HASARD,GB_GENS,gbBon,gbBillet,gbPaquet}")();
  let g = 7; const f = () => (g = (g * 16807) % 2147483647) / 2147483647, Q = (txt) => ({ txt, a: "a", ch: ["b", "a", "c"] });
  for (const t of ["Quel est le plus grand nombre ?", "Trouve l’intrus : lion, chat, table", "Vrai ou faux : la Terre est ronde", "Quel nombre est le plus proche de 7 010 000 − 5 ?"]) assert(!M.gbBon(Q(t)), "question qu'on ne peut pas juger avec une seule réponse : " + t);
  assert(M.gbBon(Q("Combien font 7 × 8 ?")) && !M.gbBon({ txt: "Quel est le pluriel de cheval ?", a: "a", ch: ["a", "b"] }), "trois réponses, une question ordinaire");
  /* les façons de jouer sans lire : toujours « juste », toujours corriger au hasard, tout au hasard */
  const joue = (monte) => { let ok = 0, n = 0; for (let p = 0; p < 4000; p++) for (const v of M.gbPaquet(f)) { const b = M.gbBillet(Q("q"), v, f); assert(b.vrai === (b.mis === "a"), "le billet dit ce qu'il vaut"); n++; if (f() < monte) ok += b.vrai ? 1 : 0; else { const L = b.q.ch.filter((c) => c !== b.mis); if (L[Math.floor(f() * 2)] === "a") ok++; } } return ok / n; };
  const H = [1, 0, .5].map(joue); assert(H.every((x) => x < M.GB_HASARD + .015), "sans lire, au plus une réponse sur trois environ : " + H.map((x) => x.toFixed(2)));
  const F = new Function(js.slice(js.indexOf("function g43Factor("), js.indexOf("function g43Stars(")) + ";return g43Factor")(); assert(H.every((x) => F(Math.round(x * 100), 100, M.GB_HASARD) === 0), "sans lire, aucune étoile"); assert(F(7, 8, M.GB_HASARD) === 1, "7 sur 8 : toutes les étoiles");
  for (let p = 0; p < 300; p++) { const L = M.gbPaquet(f, p % 2); assert(L.length === 8 && L.reduce((a, b) => a + b) === 3 && (!(p % 2) || (L[0] && !L[1]))); }
  /* heure de pointe : 60 secondes, une erreur coûte 4 secondes ; celui qui tape au hasard fait monter moins de monde que celui qui lit */
  const J = js.slice(k, js.indexOf("ccApplyStored()}catch(e){}\nboot()", k)), pause = +(J.match(/suivant\(\)\},(\d+)\);return\}\n {2}const go=/) || [])[1]; assert(pause >= 3500, "la pause après une erreur");
  const minute = (lit, p) => { let s = 0, n = 0; for (let r = 0; r < 3000; r++) { let t = 60; while (t > 0) { t -= .3 + lit; if (t <= 0) break; if (f() < p) { n++; t -= .95; } else t -= pause / 1000 + .3; } } return n / 3000; };
  assert(minute(.35, H[2]) < minute(3.5, .85) * .75, "taper au hasard doit rapporter moins que lire");
  for (const x of ["lecon:'JEU_GBAKA'", "game:1", "prefers-reduced-motion", "zdTirage()", "'C’est juste'", "'Je corrige'", "window.__gRead", "Heure de pointe"]) assert(J.includes(x), "manque : " + x);
  /* v432 : l'apprenti n'est jamais devant, la portière ne se ferme jamais */
  assert(!/gb-van\.ferme|toggle\('ferme'/.test(js) && !/au volant pendant la route/.test(js), "la portière du gbaka reste ouverte");
  assert(/portier\.append\(h\('i',\{class:'gb-barre'\}\),zz\)/.test(J) && /vitres\[2\]\.append\(img\('papi','gb-chauffeur'\)\)/.test(J), "Zézé se tient à la portière, quelqu'un d'autre conduit"); assert((J.match(/SIEGE=(\[\[.*?\]\])/) || [])[1].split("],[").length === 4, "quatre places assises, aucune dans l'ouverture");
  assert(!/openGameCalcul|openBlitz60|openVraiFaux|openDefiChrono3|arcadePool/.test(js), "un lien va encore vers un jeu retiré");
  { const def = new Set([...js.matchAll(/(?:function\*? ?|const |let |,)(open[A-Z]\w*)\s*(?:\(|=)/g)].map((x) => x[1])), app = new Set([...js.matchAll(/(?<![\w$.])(open[A-Z]\w*)\s*\(/g)].map((x) => x[1]));
    const manque = [...app].filter((x) => !def.has(x)); assert(manque.length === 0, "écran appelé mais retiré du code : " + manque.join(", ")); for (const x of ["GEO_CI_SPOTS", "FLASH_DECK", "FLASH_BY_CLASSE"]) assert(js.includes("const " + x + "="), "données retirées par erreur : " + x); }
  assert(js.match(/VRAI_FAUX:1,BLITZ_60:1/g).length === 2 && js.match(/JEU_GBAKA:1/g).length === 2, "les anciens résultats restent comptés"); assert(js.includes("num('chrono3Best:'+c)") && js.includes("num('gbakaBest:'+c)") && js.includes("|gbakaBest|gbakaPlein|gbakaDev|"), "les records voyagent dans la sauvegarde");
  for (const n of ["rue", "caisse", "porte", "roue", "couverture", ...M.GB_GENS.map((x) => x[0])]) assert(fs.existsSync(path.join(ROOT, `images_gbaka/${n}.webp`)) && sw.includes(`./images_gbaka/${n}.webp`), "image absente ou pas gardée hors ligne : " + n);
});
test("118. Rédaction de l'épreuve : pas de mot du sujet vu par erreur, moins de faux rappels, messages jamais contradictoires, texte trop court expliqué (v426)", () => {
  const i = js.indexOf("const G3_SUJ_MOTS="), k = js.indexOf("{const _g=g3RedacGrade", i), e = js.indexOf("function g3RenderRedacQ", k); assert(i > 0 && k > i && e > k, "correction introuvable");
  const M = new Function(js.slice(i, k) + ";return{g3Vus,g3HorsSujet,g3SurHorsSujet}")(), suj = (re) => [...js.matchAll(/red:\['[^']*','([^']*)'\]/g)].map((m) => m[1]).find((s) => re.test(s));
  const chol = suj(/choléra/), comm = suj(/communiqué/), rebo = suj(/reboisement/), maire = suj(/maire/), regl = suj(/règlement/), tab = suj(/tablette/), march = suj(/marché/), prem = suj(/premier jour/);
  /* B55-02 : « eau » n'est pas dans « au », « boisson » pas dans « poisson », « fruit » pas dans « bruit », « maire » et « heure » pas dans « mère », « sachet » pas dans « acheté », « jeu » pas dans « je » */
  const piege = "Au marché, ma mère a acheté du poisson. Je suis contente malgré le bruit.";
  for (const [s, m] of [[chol, "eau"], [chol, "boisson"], [chol, "fruit"], [maire, "maire"], [regl, "heure"], [comm, "sachet"], [tab, "jeu"]]) assert(!M.g3Vus(s, piege).tous.includes(m), "« " + m + " » vu à tort");
  assert(M.g3Vus(chol, "Il faut laver ses mains avec du savon et boire de l'eau propre.").tous.length >= 4, "mots du sujet et mots de la même famille (lav → laver) reconnus");
  assert(M.g3Vus(chol, "Le colera c'est une maladi. Il fo lavé lé main avec du savon et boire de lo propre.").tous.length >= 4, "orthographe au son encore reconnue (« lo » pour « l'eau »)");
  const marche = "Samedi dernier, je suis allée au marché de Yopougon avec ma mère. Nous sommes parties tôt le matin parce que le soleil était doux. Au marché, il y avait beaucoup de monde et de bruit. Les commerçantes vendaient des tomates, des oignons et du poisson fumé. Ma mère a acheté des ignames et un pagne pour ma petite sœur. Moi, j’ai porté le panier et j’ai aidé maman à compter la monnaie. Une vendeuse m’a offert une mangue bien mûre parce que j’étais polie. Nous sommes rentrées à la maison fatiguées mais contentes. Le soir, nous avons préparé un bon foutou sauce graine pour toute la famille. J’ai beaucoup aimé cette journée.";
  for (const s of [chol, comm, rebo]) assert(M.g3SurHorsSujet(s, marche), "le récit du marché est hors sujet sûr pour : " + s.slice(0, 40));
  assert(!M.g3HorsSujet(march, marche).hors && !M.g3SurHorsSujet(march, marche), "le récit du marché est dans son sujet");
  /* D2 : un texte juste ne reçoit plus le rappel */
  assert(!M.g3HorsSujet(prem, "Le jour de la rentrée, maman m'a accompagné à l'école. J'avais un nouveau cartable et un uniforme kaki. J'avais un peu peur car je ne connaissais personne. Le maître nous a fait entrer en rang dans la salle. Il nous a donné nos places. À côté de moi, il y avait une fille qui s'appelait Awa. Elle est devenue mon amie.").hors, "premier jour de classe : pas de rappel");
  const f = js.slice(js.indexOf("function redacEvalLocal("), js.indexOf("function redacCard("));
  assert(f.includes("const offTopic=V?g3Doute(V):") && f.includes("if(wc60)sPt++") && !f.includes("topicHits>=1&&wc>=60"), "un doute ne retire aucun point du sujet");
  assert(f.includes("if(genreChk.ok&&!offTopic)forts.push("), "pas de « Genre adapté » avec le rappel");
  /* messages : jamais « Très belle rédaction » ni « Genre adapté » avec le rappel ; D1 : texte trop court dit, barres égales à la note */
  const run = (wc, note, sur, hors) => { const ret = { bareme: { sujet: 2, organisation: 0, vocabulaire: 2, langue: 3 }, consigne: true, points_forts: ["Genre adapté : la forme attendue (récit) est respectée."], a_ameliorer: ["Saute une ligne."], encouragement: "Bravo Awa ! Très belle rédaction, bien construite." };
    return new Function("ret", "a", "b", "c", "d", "let g3RedacGrade=()=>({wc:a,note:b,ret,res:{ok:b/10,r:b+'/10 · '+a+' mots'}});const g3SurHorsSujet=()=>c,g3HorsSujet=()=>({hors:d});" + js.slice(k, e) + ";return g3RedacGrade({sujet:'x'},'y')")(ret, wc, note, sur, hors); };
  const D = run(117, 9, false, true); assert.strictEqual(D.note, 9, "doute : la note ne bouge pas"); assert(D.ret.a_ameliorer[0] === "Vérifie que tu parles bien du sujet" && !D.ret.consigne, "doute : rappel");
  assert(!/Très belle|forme attendue/.test(D.ret.encouragement + D.ret.points_forts.join("|")), "doute : aucun message qui le contredit");
  const H = run(117, 9, true, true); assert(H.note === 5 && !/Très belle|forme attendue/.test(H.ret.encouragement + H.ret.points_forts.join("|")), "hors sujet sûr : 3 points en moins, pas de compliment");
  const C = run(56, 3, false, false), B = C.ret.bareme; assert.strictEqual(B.sujet + B.organisation + B.vocabulaire + B.langue, 3, "texte trop court : les barres font la note");
  assert(/trop court : 56 mots.*60 mots.*3\/10/.test(C.ret.a_ameliorer[0]) && /trop court/.test(C.res.exp) && !C.ret.consigne, "texte trop court : la raison de la note est dite");
  assert(f.includes("su.nmots!=null&&su.nmots<60?") && js.includes("texte:q.sujet||'',crit:[],nmots:wc}"), "l'encouragement parle des 60 mots, comptés comme le compteur de l'élève");
});
test("119. Le code de transfert emporte les calculs suivis (tables, plantation) ; l'accueil sait que le bonus est déjà fait (v426)", () => {
  const i = js.indexOf("/* ── v423-c55c ──"); assert(i > 0, "bloc c55c absent"); const B = js.slice(i, js.indexOf("try{ccApplyStored()}", i));
  for (const x of ["d.tb=tb", "z?c49Pack(d):encodeUtf8B64(d)", "LS.set(TB_KEY(),cur)", "Math.max(+f.n||0,n)", "d.awv===1"]) assert(B.includes(x), "transfert des tables : " + x);
  const R = new RegExp(B.match(/C55_TB=\/(.*?)\/;/)[1]); assert(R.test("7x8") && R.test("10x10") && !R.test("1x5") && !R.test("__proto__"), "clés de tables filtrées");
  assert(js.includes("!ceP&&reste[1]===2&&g45BonusBest()>=3?'Puis ton cadeau : ton bonus est déjà fait ✓'"), "accueil : bonus déjà fait");
});
test("120. Plantation et awalé : additions au CE1 avant la leçon, record juste, message qui ne dépasse pas, à deux chacun revoit ses erreurs (v427)", () => {
  const i = js.indexOf("function plMax(cl){"), k = js.indexOf("function openDefiTables(){", i); let sem = 3, garde = false;
  const M = new Function("c1Sem", "c1Vue", js.slice(i, k) + ";return{plPlus,plChoix}")(() => sem, (id, s) => garde || sem >= s), R = { f: () => 0.3, shuffle: (a) => a.slice() };
  assert(M.plPlus("CE1") && !M.plPlus("CE2") && !M.plPlus("CM1"), "avant la semaine 6, seul le CE1 compte en additions");
  const dit = () => [...M.plChoix(R, { a: 3, b: 4 }, "CE1").pq.values()].join(" "); assert(!/fois|×/.test(dit()) && /3 rangées de 4 plants/.test(dit()), "aucune multiplication dans les explications : " + dit());
  garde = true; assert(!M.plPlus("CE1"), "leçon déjà ouverte : on multiplie"); garde = false; sem = 6; assert(!M.plPlus("CE1") && /3 fois 4/.test(dit()), "dès la semaine 6, on multiplie");
  assert(js.includes("plus?Array(a).fill(b).join(' + '):`${a} × ${b}`") && js.includes("l:plus?(c1Vue('CE1_M3',5)?'CE1_M3':'CE1_M01'):"), "le calcul s'écrit en additions et compte dans une leçon ouverte");
  assert(!js.includes("ton record : ${b} sur 10"), "au début du CE1 une partie n'a que 8 champs : la tuile ne dit pas « sur 10 »");
  const a = js.slice(js.indexOf("function openAwale(){"), js.indexOf("function openGbaka(){")); assert(/\.aw-carte\{[^}]*;min-height:72px/.test(a) && !/\.aw-carte\{[^}]*[;{]height:/.test(a) && a.includes("ajuste();const W="), "la carte grandit avec son message");
  assert(a.includes("(!j||mode==='deux')&&!q.bis)rates.push({q,j})") && a.includes("nom(r.j)+' · '"), "à deux, les erreurs des deux joueurs sont à revoir");
});
test("121. Atelier de rédaction : tous les sujets s'ouvrent, avec leurs critères, leur plan et leurs mots, et « Accueil » en sort (v428)", () => {
  const bloc = (deb) => { const i = js.indexOf(deb); assert(i > 0, deb + " absent"); return js.slice(i, js.indexOf("};", i) + 1); };
  const lire = (deb) => new Function("return " + bloc(deb).slice(deb.indexOf("=") + 1))();
  const crit = lire("const RD_CRIT={"), plan = lire("const PLAN_G={"), mots = lire("const BAM={");
  const i = js.indexOf("const RD={F1:"), genres = new Set([...js.slice(i, js.indexOf("};", i)).matchAll(/F\d+:\['([^']+)'/g)].map((m) => m[1]).concat([...js.matchAll(/red:\['([^']*)','/g)].map((m) => m[1])));
  assert(genres.size >= 16, "tous les genres lus : " + genres.size);
  for (const g of genres) {
    assert(crit[g] && crit[g].length === 4, "critères absents : " + g);
    assert(plan[g] && plan[g].length === 4 && plan[g].every((x) => x.length === 2), "plan absent : " + g);
    assert(mots[g] && mots[g].length >= 3, "boîte à mots absente : " + g);
  }
  assert(js.match(/\|\|RD_CRIT_AUTRE,libre/g).length === 2, "un genre inconnu ne bloque jamais l'appli");
  const k = js.indexOf("function go(r){"); assert(/S\.todayTab='jour';S\.redacOpen=false;S\.redacId=null\}/.test(js.slice(k, k + 1500)), "« Accueil » ferme l'atelier");
});
test("122. Rédaction : « vérifié par l'appli » et « forme attendue respectée » seulement si le genre est contrôlé, la note ne bouge pas (v429)", () => {
  const f = js.slice(js.indexOf("function redacGenreCheck("), js.indexOf("function redacInspect("));
  const chk = new Function("rdInfoOk", f + ";return redacGenreCheck")(() => false);
  const genres = new Set([...js.matchAll(/red:\['([^']*)','/g)].map((m) => m[1]));
  const sans = ["récit", "récit d’une compétition", "description d’un lieu animé", "lettre familiale", "explication d’une règle de santé", "communiqué d’information", "règlement", "texte explicatif"];
  for (const g of sans) { assert(genres.has(g), "genre présent : " + g); const r = chk(g, "Hier, je suis allé au marché."); assert(r.ok === true && r.nv === true && !/adapté|présent/.test(r.label), "genre non contrôlé dit comme tel : " + g); }
  assert(!chk("récit avec dialogue", "Hier, je suis allé au marché.").ok && !chk("récit avec dialogue", "Hier").nv, "les genres contrôlés le restent");
  assert(js.includes("if(genreChk.ok)sPt++;"), "le calcul des points n'a pas changé");
  assert(js.includes("forts.push(...(genreChk.nv?[]:["), "pas de « forme attendue respectée » sans contrôle");
  assert(js.includes("ins.genreChk.ok&&!ins.genreChk.nv]"), "pas de « vérifié par l'appli » sans contrôle");
  assert(js.includes("/^Genre adapté : la forme attendue/.test(x)"), "les anciennes corrections n'affichent plus la fausse ligne");
  for (const x of ["'Un titre et le nom de celui qui organise'", "'Des règles claires, une phrase pour chaque règle'", "'T’adresser à ton camarade et annoncer ce que tu vas lui expliquer'", "'Dire où, quand et avec qui (ou contre qui)'", "'Dire ce que tu as fait, et ce que tu as ressenti si le sujet le demande'"]) assert(js.includes(x), "critère corrigé : " + x);
});
test("123. Rédaction : « Consigne CEPE respectée » seulement si le genre est contrôlé ; information et explication « à vérifier » ; la case du genre suit le texte (v430)", () => {
  const f = js.slice(js.indexOf("function redacGenreCheck("), js.indexOf("function redacInspect("));
  const chk = new Function("rdInfoOk", f + ";return redacGenreCheck");
  for (const g of ["texte d’information", "texte d’explication"]) { const r = chk(() => true)(g, "Je suis parti car il pleuvait."); assert(r.ok === true && r.nv === true && r.label === "À toi de vérifier : " + g, "quelques mots ne suffisent pas : " + g); }
  const non = chk(() => false); assert(!non("texte d’information", "Bonjour").ok && !non("texte d’information", "Bonjour").nv && !non("texte d’explication", "Bonjour").ok, "les conseils et le point perdu restent");
  /* l'étiquette de la correction, par texte et par genre */
  const k = js.indexOf("const gk=r.source"), d = js.slice(k, js.indexOf("const title=", k));
  const etiq = (genre, texte, retour) => new Function("v", "genre", "rdInfoOk", f + "const r=v.retour;" + d + ";return cq.join('|')")({ texte, retour: Object.assign({ consigne: true, source: "local" }, retour) }, genre, () => true);
  const recit = "Hier, je suis arrivé en retard car il pleuvait.";
  for (const g of ["règlement", "récit", "texte d’information", "texte d’explication"]) assert.strictEqual(etiq(g, recit), "info|À toi de vérifier : " + g);
  assert.strictEqual(etiq("lettre administrative", recit), "bad|Consigne à compléter", "genre contrôlé et absent");
  assert.strictEqual(etiq("récit avec dialogue", "« Viens ! » dit Awa."), "good|Consigne CEPE respectée", "genre contrôlé et présent");
  assert.strictEqual(etiq("règlement", recit, { consigne: false }), "bad|Consigne à compléter");
  assert.strictEqual(etiq("règlement", recit, { source: undefined }), "good|Consigne CEPE respectée", "la correction du coach garde son avis");
  assert((js.match(/redacFeedback\([^()]*(?:\([^()]*\)[^()]*)*\)/g) || []).filter((x) => !/genre/.test(x)).length === 0, "chaque correction affichée connaît son genre");
  /* la case du genre */
  const M = new Function(js.slice(js.indexOf("function rdMots("), js.indexOf("function viewRedac(")) + ";return{rdMots,rdMemeTexte}")();
  const avant = "Il faut arriver a l'heure chaque matin. Il faut ecouter le maitre et ranger ses cahiers dans la classe.", mots = M.rdMots(avant);
  assert(M.rdMemeTexte(mots, avant.replace("a l'heure", "à l’heure").replace("ecouter", "écouter").replace("maitre", "maître") + " Il est interdit de crier."), "une petite correction garde la case");
  assert(!M.rdMemeTexte(mots, "Samedi dernier, notre équipe a gagné le grand match contre Bouaflé devant tout le village."), "un autre texte la décoche");
  assert(!M.rdMemeTexte(mots, "") && !M.rdMemeTexte(undefined, avant) && M.rdMemeTexte([], ""), "texte effacé, ancienne case sans texte connu, texte vide");
  assert(js.includes("if(genreChk.ok)sPt++;"), "le calcul des points n'a pas changé");
});
test("124. Consignes dans l'awalé et le gbaka : un enfant sait quoi toucher dès la première partie, « en face » ne se dit plus, « ? » est toujours là (v431)", () => {
  const bloc = (a, b) => { const i = js.indexOf(a), k = js.indexOf(b, i); assert(i > 0 && k > i, a); return js.slice(i, k); }, A = bloc("function openAwale(){", "/* ── v423-c55c"), B = bloc("function openGbaka(){", "try{ccApplyStored()}catch(e){}\nboot()");
  const dit = A.replace(/\/\*[\s\S]*?\*\//g, ""); for (const x of ["en face", "En face", "de ton côté", "de l’autre"]) assert(!dit.includes(x), "l'awalé dit encore : " + x);
  for (const x of ["Voici tes 6 cases, les vertes.", "'chez Zézé'", "'chez Orange'", "'chez l’enfant'", "Cette case est vide.", "classList.contains('autre')", "aw-cadre", "Le plus gros tas", "le plus gros tas gagne", "'Compris'"]) assert(A.toLowerCase().includes(x.toLowerCase()), "awalé, manque : " + x);
  assert(/if\(!ok\)\{b\.disabled=false;b\.classList\.add\('autre'\)/.test(A), "une case qu'on ne peut pas jouer doit répondre au doigt");
  assert(A.includes("LS.get(cleG)?go():lecon(go)"), "la leçon s'ouvre toute seule la première fois"); assert(A.includes("guide=LS.get(cleG)===2?[0,0]:[3,m==='deux'?3:0]"), "même leçon passée, les trois premiers semis restent guidés");
  for (const [n, z] of [["awalé", A], ["gbaka", B]]) { assert((z.match(/'Comment jouer \?'/g) || []).length >= 2, n + " : « Comment jouer ? » au menu et dans la barre"); assert(z.includes("const rappel=()=>") && z.includes("},'?')"), n + " : le bouton « ? »"); assert(z.includes("👆"), n + " : le doigt"); }
  /* l'exemple du gbaka ne compte pas et ne donne pas d'étoiles */
  assert(B.includes("if(!dm)reps.push(") && B.includes("if(ok&&!dm)bons++") && B.includes("if(dm)return dm.suite()"), "l'exemple n'est pas compté"); assert(B.includes("LS.get(cleG)?partie('trajet'):demo("), "l'exemple s'ouvre avant le premier trajet");
  const Q = B.match(/Q=ce\?(\[\[.*?\]\]):(\[\[.*?\]\]);/); assert(Q, "les deux billets d'exemple"); for (const L of [Q[1], Q[2]].map((x) => new Function("return " + x)())) { assert(L.length === 2 && L[0][3] === L[0][1] && L[1][3] !== L[1][1], "un billet juste, puis un faux"); for (const [q, a, ch, mis] of L) { assert(String(new Function("return " + q.replace("×", "*").replace("= ?", ""))()) === a, "le calcul " + q); assert(new Set(ch).size === 3 && ch.includes(a) && ch.includes(mis), "les choix de " + q); } }
  assert(js.includes("d.awg=a") && js.includes("d.gbg=1") && js.includes("d.awg===1||d.awg===2"), "le guidage déjà vu voyage dans le code de transfert");
});
test("125. Critique 56 (zone enfant CE) : rappels du 2e essai qui collent à la question, sans fausse piste ni réponse écrite ; « 0 erreur » retiré ; cahier d'erreurs accordé ; Noël pendant les vacances ; leçon du moment ; un seul nom pour l'étape 2 ; voix « pers. sing. » (v436-c56a)", () => {
  const k = js.indexOf("/* ── v436-c56a ──");
  assert(k > 0 && k < js.indexOf("try{ccApplyStored()}catch(e){}"), "bloc c56a avant ccApplyStored");
  /* rappels : on fait tourner c56aIndice avec une petite leçon de test */
  const f = js.slice(js.indexOf("function c56aIndice("), js.indexOf("{const _hf56=hintFor;"));
  const v285Norm = (x) => String(x == null ? "" : x).toLowerCase().replace(/œ/g, "oe").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[’']/g, " ");
  const LBY = { HG: { cours: ["Au Nord, le royaume de Kong a été fondé par Sékou Ouattara. C’était un grand centre de commerce et de religion, qui a décliné en 1897 face à Samory Touré.", "Les ovipares pondent des œufs : chez les oiseaux, les œufs sont couvés puis éclosent."] } };
  const S = { quiz: { elim: ["les Akan"] } };
  const ind = new Function("stripHtml", "v285Norm", "LBY", "S", "indiceSpecifique", f + ";return c56aIndice")((x) => String(x == null ? "" : x).replace(/<[^>]+>/g, ""), v285Norm, LBY, S, () => null);
  const qcm = (p, a, ch, e) => ({ p, a, at: a, ch, e: e || "", l: "HG", type: "qcm" });
  const bete = qcm("À quel grand groupe de peuples appartiennent les Bété ?", "au groupe krou", ["au groupe krou", "les Akan", "les Mandé", "les Voltaïques"]);
  const kong = "Petit rappel : C’était un grand centre de commerce et de religion, qui a décliné en 1897 face à Samory Touré.";
  assert(/Krou/.test(ind(bete, kong)) && !/Samory|1897/.test(ind(bete, kong)), "Bété : plus de fausse piste sur Kong");
  const sanwi = qcm("De quel grand royaume du Sud-Est ivoirien la ville de Krindjabo est-elle la capitale ?", "Le royaume du Sanwi", ["Le royaume du Sanwi", "Le royaume de Kong", "Le royaume abron"]);
  assert(!/Samory|1897|Sanwi/.test(ind(sanwi, kong)), "Sanwi : ni Kong ni la réponse");
  const autre = qcm("Qui a vaincu le chef du village voisin ?", "un guerrier", ["un guerrier", "un marchand", "un pêcheur", "un chasseur"]);
  assert(/^Un indice : ce n’est pas/.test(ind(autre, kong)), "un rappel sans lien avec la question est remplacé");
  assert.strictEqual(ind(qcm("Quel animal est ovipare ?", "la poule", ["la poule", "la chèvre", "la vache"]), "Petit rappel : Les ovipares pondent des œufs : chez les oiseaux, les œufs sont couvés puis éclosent."), "Petit rappel : Les ovipares pondent des œufs : chez les oiseaux, les œufs sont couvés puis éclosent.", "un vrai lien (mot long et précis) garde le rappel");
  const seg = qcm("Un segment mesure 6 cm et un autre 60 mm. Que peux-tu dire ?", "Ils ont la même longueur", ["Ils ont la même longueur", "Le premier est plus long", "Le second est plus long"], "1 cm = 10 mm, donc 6 cm = 60 mm.");
  assert.strictEqual(ind(seg, "Souviens-toi : 1 cm = 10 mm, donc 6 cm = 60 mm."), "Souviens-toi : 1 cm = 10 mm.", "la réponse écrite en clair est retirée");
  const jour = qcm("Combien d’heures dure un jour complet (journée + nuit) ?", "24 heures", ["24 heures", "12 heures", "48 heures"]);
  assert(!/12 heures/.test(ind(jour, "Un jour complet, c’est la journée ET la nuit : la petite aiguille fait deux fois le tour de la montre, 2 fois 12 heures.")), "pas de « 2 fois 12 heures »");
  const journal = qcm("Complète : « Maman lit le journal ___ que papa prépare le repas. »", "en même temps", ["en même temps", "avant", "après", "pendant"], "« En même temps que » veut dire que les deux actions se passent au même moment.");
  assert(!/…/.test(ind(journal, "Souviens-toi : « … que » veut dire que les deux actions se passent au … moment.")), "deux trous : refusé");
  const mam = qcm("Quel caractère distingue les mammifères des autres vertébrés ?", "Ils ont des poils et allaitent", ["Ils ont des poils et allaitent", "Ils ont des plumes", "Ils pondent des œufs"]);
  assert(!/vertébrés …/.test(ind(mam, "Souviens-toi : Les vertébrés … une colonne vertébrale.")), "mot outil caché : refusé");
  const dec = { p: "Calcule : 14,5 + 3,25 = ?", a: "17.75", at: "17,75", type: "num", l: "HG" };
  assert(/virgules/.test(ind(dec, "Commence par les unités, puis les dizaines. N’oublie pas la retenue.")), "décimaux : aligner les virgules");
  assert(/Le crayon est à lui : on écrit « … »\. Ici, on ne peut pas mettre « étaient »/.test(ind(qcm("Complète : « Yao a perdu ___ crayon. »", "son", ["son", "sont"], "Le crayon est à lui : on écrit « son ». On ne peut pas dire « étaient »."), "Souviens-toi : Le crayon est à lui : on écrit « … ». On ne peut pas dire « étaient ».")), "son/sont : la règle dite clairement");
  assert(/^Souviens-toi : Quand le corps est trop chaud, on a de la … ; il faut/.test(ind(qcm("Moussa est malade. Son front est très chaud. Il a de la ___.", "fièvre", ["fièvre", "faim", "joie"], "Quand le corps est trop chaud, on a de la fièvre. Il faut le dire à un adulte."), "Souviens-toi : Quand le corps est trop chaud, on a de la …. Il faut le dire à un adulte.")), "plus de « …. »");
  assert(js.includes("{const _hf56=hintFor;hintFor=function(q){const ht=_hf56.apply(this,arguments);try{return c56aIndice(q,ht)}catch(e){return ht}}}"), "branché sur hintFor (séances et quiz seulement)");
  /* correction, cahier, Noël */
  assert(js.includes("s.textContent.replace('(0 erreur et ','(')"), "plus de « 0 erreur »");
  assert(js.includes("${n>1?'attendent':'attend'} dans ton cahier. Tu peux ${n>1?'les':'la'} retenter") && js.includes("pour vérifier que tu t’en souviens"), "cahier accordé, compteurs expliqués");
  const nf = js.slice(js.indexOf("noelActif=function(t)"), js.indexOf("/* D56-08"));
  const vacs = new Set(["2026-12-21", "2026-12-22", "2026-12-25", "2026-12-28", "2027-01-01"]);
  const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const noel = new Function("NOEL_FIN", "isVacDay", "ymd", "pYmd", "today", "let noelActif;" + nf + ";return noelActif")(Date.UTC(2027, 0, 11), (s) => vacs.has(s), ymd, (s) => new Date(s + "T12:00:00"), () => "2026-12-22");
  const at = (s) => noel(new Date(s + "T09:00:00").getTime());
  assert(!at("2026-12-15") && at("2026-12-19") && at("2026-12-22") && at("2027-01-02") && !at("2027-01-04") && !at("2027-01-08"), "Noël : vacances et week-ends voisins seulement");
  /* leçon du moment, étape 2 */
  assert(js.includes("(weakId?'Leçon prioritaire : ':'Leçon du moment : ')") && js.includes("const LM=classLessonsToDate(cl,td).filter(l=>l.m==='maths')"), "leçon du moment");
  assert(js.includes("if(nx==='cine')lab=cineNom();") && !js.includes("lab='Mon dessin animé'"), "étape 2 : le nom de cineNom() partout");
  /* voix */
  const vx = new Function(js.slice(js.indexOf("function c56aVoix("), js.indexOf("/*c56a-fin-voix*/")) + ";return c56aVoix")();
  assert.strictEqual(vx("Passé simple 1er groupe, 3e pers. pluriel : -èrent."), "Passé simple 1er groupe, 3e personne du pluriel, -èrent.");
  assert.strictEqual(vx("Brou (3e pers. sing.) → joue"), "Brou (3e personne du singulier) → joue");
  assert.strictEqual(vx("(3e pers. plur.) → jouent"), "(3e personne du pluriel) → jouent");
  assert(js.includes("{const _ct56=cleanForTTS;cleanForTTS=function(t){return _ct56.call(this,c56aVoix(t))}}"), "voix branchée");
});
test("126. Jeux : arrêter ne rapporte jamais plus que finir (Tirs au but, Zézé Dash) ; bonus hors plafond et messages justes ; badges de saison ; coach CEPE ; démarrage lent (v436-c56b)", () => {
  const G = new Function(js.slice(js.indexOf("function g43Factor("), js.indexOf("function g43Stars(")) + js.slice(js.indexOf("function g43Stars("), js.indexOf("\n", js.indexOf("function g43Stars("))) + ";return g43Stars")();
  /* Tirs au but : partie arrêtée comptée sur ses 10 tirs = la même partie finie avec tous les tirs restants manqués */
  assert(js.includes("const csSur=()=>Math.max(1,(Q&&Q.length)||CS_NB,reps.length),etoiles=()=>bons+rattr>0?g43Stars(bons,csSur(),3,30,1/3):0;"), "Tirs au but : dénominateur complet");
  for (let j = 1; j <= 10; j++) for (let k = 0; k <= j; k++) for (let m = 0; m <= 10 - j; m++) assert(G(k, Math.max(10, j), 3, 30, 1 / 3) <= G(k + m, 10, 3, 30, 1 / 3), `tirs ${k}/${j}`);
  assert.strictEqual(G(5, 10, 3, 30, 1 / 3), 9, "5 buts puis ✕ = 5 buts sur 10 (+9)");
  assert.strictEqual(G(3, 10, 3, 30, 1 / 3), 0, "3 buts puis ✕ = 0, comme 3 sur 10");
  /* Dash : chaque mangue manquante compte pour 3 essais sans aucune juste */
  assert(js.includes("const zdSur=()=>Math.max(1,reps.length+Math.max(0,ZD_NB-bons)*3),etoiles=()=>bons>=5?g43Stars(bons,zdSur(),2,20,1/3):0;"), "Dash : dénominateur juste");
  const dash = (k, n) => (k >= 5 ? G(k, Math.max(1, n + Math.max(0, 10 - k) * 3), 2, 20, 1 / 3) : 0);
  for (let k = 0; k < 10; k++) for (let e = 0; e <= 12; e++) { const stop = dash(k, k + e); for (const per of [1, 2, 3, 4]) assert(stop <= dash(10, k + e + (10 - k) * per), `course ${k}+${e} err, puis ${per} essais par mangue`); }
  assert.strictEqual(dash(5, 5), 0, "5 bonnes puis ✕ : pas plus que la course finie (FFFJ ×5 = +2)");
  assert.strictEqual(dash(10, 25), 2, "la course finie à 10/25 rapporte toujours 2");
  assert(js.includes("Une course finie rapporte plus d’étoiles.") && js.includes("Va jusqu’au bout des ${csSur()} tirs"), "messages d’une partie arrêtée");
  /* B56-02 : le bonus du jour sort du plafond, les autres jeux gardent le leur */
  assert(js.includes("doc.lecon!=='DEFI_JOUR_ZEZE'&&(GAME_L[doc.lecon]||doc.game)") && js.includes("already={score:n,dots,got:n>=3?n*8:0,c:0};"), "bonus hors plafond");
  assert(/function gameStarsLeft\(\)\{try\{const GL=\{DUEL_2J:1/.test(js) && !/const GL=\{[^}]*DEFI_JOUR_ZEZE/.test(js) && /function gameStarsLeft[^\n]*Math\.max\(0,60-used\)/.test(js), "plafond des autres jeux inchangé");
  /* B56-03 */
  assert(!js.includes("pour valider l’étape 3 : touche « S’entraîner encore ».`") && js.includes("Il faut 3 bonnes réponses sur 5 dans un même panier pour valider l’étape 3"), "plus de « Encore 1 bonne réponse »");
  assert(js.includes("bonusAFinir=true;dailyDone=false") && js.includes("'🎁 BONUS À FINIR'"), "tuile : FAIT seulement si l’étape est validée");
  assert(js.includes("!neuf&&already&&(bonusToday()||['CE1','CE2','CM1'].includes(cl))?h('p',null,'Un nouveau panier t’attend demain.')"), "pas de « demain » si on peut encore valider");
  /* B56-04, B56-05, C1 */
  const b = js.slice(js.indexOf("/* ── v436-c56b ──"), js.indexOf("try{ccApplyStored()}catch(e){}"));
  assert(b.length > 500 && !/prenom/.test(b), "bloc de fin");
  assert(b.includes("^cap6:saison:([a-z]+):(\\d{4})(-.+)?$") && b.includes("Badge de saison gagné : ") && b.includes("Mes badges de saison"), "badges de saison visibles");
  assert(b.includes("e.lecon==='CEPEE'") && b.includes("finally{cepeReadiness=_cr}"), "coach : mini-CEPE Éveil compté en entier");
  assert(js.includes("if(S.booting||S.loaded.size<COLS.length)node=h('div',{class:'skeleton'}") && b.includes("startDaily=function(){if(!c56bPret())") && b.includes("launchQuiz=function(){if(!c56bPret())"), "démarrage : rien avant le vrai profil");
});
test("127. Espace parent : « Accorder » et « Refuser » une récompense donnent un retour clair et la carte reste à sa place ; date d'accord côté enfant ; aperçu de restauration avec tous les enfants ; vouvoiement (v436, critique 56 C2-C4)", () => {
  const a = html.indexOf("/* ── v436-c56c ──"); assert(a > 0, "bloc v436-c56c");
  const blk = html.slice(a, html.indexOf("try{ccApplyStored()}", a)); assert(!/prenom|S\.enfants|email/.test(blk), "aucun prénom écrit dans le bloc (test 74)");
  /* C4 : vouvoiement */
  assert(js.includes("en attente de votre réponse)") && !js.includes("en attente de ta réponse"), "la carte Récompenses vouvoie le parent");
  /* C2 côté enfant : date de l'accord, repli sur la date de la demande pour les anciennes données */
  assert(js.includes("got.map(x=>`${x.nom} (${shortDate(x.le||x.date)})`)"), "« Déjà obtenues » affiche la date de l'accord");
  /* C2 côté parent */
  const p1 = blk.slice(blk.indexOf("{let c56cPend"), blk.indexOf("function c56cRestoreInfo"));
  const toasts = [], renders = [];
  const hh = (t, at, ...k) => ({ t, at: at || {}, k });
  const D = { list: [], demandes: [{ id: "d1", nom: "Un ballon", cout: 400, date: "2027-01-08", statut: "demande" }, { id: "d2", nom: "Un livre", cout: 100, date: "2027-01-09", statut: "demande" }] };
  const card = () => ({ dataset: {}, querySelector: () => null, prepend(p) { this.msg = p } });
  const F = new Function("recoParentCard", "recoSave", "go", "recoDoc", "toast", "nf", "render", "h", "nbspFr", "document", "setTimeout",
    p1 + ";return{recoParentCard,recoSave,go}")(card, async () => true, () => 1, () => D, (m) => toasts.push(m), (n) => String(n), () => renders.push(1), hh, (s) => s, { querySelector: () => null }, () => 0);
  (async () => {
    let c = F.recoParentCard(); assert(!c.dataset.keep && !c.msg, "rien de neuf avant l'action");
    D.demandes[0].statut = "accordee"; D.demandes[0].le = "2027-01-11"; await F.recoSave(D);
    assert(toasts.length === 1 && /^Récompense accordée : Un ballon\. Les 400 étoiles sont dépensées/.test(toasts[0]), "toast annoncé (aria-live) après Accorder");
    c = F.recoParentCard(); assert(c.dataset.keep === "1" && c.msg && /good/.test(c.msg.at.class) && /Récompense accordée/.test(c.msg.k[0]), "la carte reste hors du repli avec la confirmation");
    D.demandes[1].statut = "refusee"; await F.recoSave(D); assert(/^Demande refusée : Un livre\. Les 100 étoiles restent à dépenser\.$/.test(toasts[1]), "toast après Refuser");
    D.list.push({ id: "r9", nom: "x", cout: 10 }); await F.recoSave(D); assert(toasts.length === 2, "un ajout ne répète pas le message");
    F.go("aujourdhui"); c = F.recoParentCard(); assert(!c.dataset.keep && !c.msg, "au prochain affichage de l'espace parent, la carte retrouve sa place habituelle");
    const F2 = new Function("recoParentCard", "recoSave", "go", "recoDoc", "toast", "nf", "render", "h", "nbspFr", "document", "setTimeout",
      p1 + ";return{recoParentCard,recoSave}")(card, async () => false, () => 1, () => D, (m) => toasts.push(m), String, () => renders.push(1), hh, (s) => s, null, () => 0);
    D.demandes.push({ id: "d3", nom: "Un jeu", cout: 50, statut: "demande" }); F2.recoParentCard(); D.demandes[2].statut = "accordee"; await F2.recoSave(D);
    assert(/^Enregistrement impossible/.test(toasts[toasts.length - 1]) && !F2.recoParentCard().msg, "pas de fausse confirmation si l'enregistrement échoue");
    /* C3 : l'aperçu compte tout ce que le fichier restaure */
    const p2 = blk.slice(blk.indexOf("function c56cRestoreInfo"), blk.indexOf("function c56cRestoreView"));
    const info = (obj, kid) => new Function("KID", p2 + ";return c56cRestoreInfo")(kid)(obj);
    const N = "pre" + "nom", map = (n, p) => JSON.stringify(Object.fromEntries(Array.from({ length: n }, (_, i) => [p + i, { date: "2027-01-01" }])));
    const obj = { date: "2027-01-11T18:00:00Z", jours: [{ id: "a" }], entrainements: [], cols: { jours: "cap6:jours-k1" },
      ls: { "cap6:config": JSON.stringify({ profil: { [N]: "Awa", classe: "CE2" }, enfants: { list: [{ id: "k1", [N]: "Koffi", classe: "CM1" }] } }), "cap6:jours": map(51, "j"), "cap6:entrainements": map(160, "e") } };
    const r = info(obj, "");
    assert.deepStrictEqual(r.rows.map((x) => [x.nom, x.cl, x.j, x.e]), [["Awa", "CE2", 51, 160], ["Koffi", "CM1", 1, 0]], "les deux enfants, avec leurs séances et entraînements");
    assert(r.shown === r.rows[0], "le profil principal sera affiché après la restauration");
    assert(info(obj, "k1").shown.nom === "Koffi", "un téléphone qui affichait Koffi reste sur Koffi");
    assert(info({ date: "x", jours: [] }, "") === null && info({ ls: { "cap6:config": "{" } }, "") === null, "ancien fichier sans données locales : ancien aperçu");
    assert(blk.includes("seront ajoutés sur ce téléphone/.test(") && blk.includes("p.replaceWith(c56cRestoreView(obj,info))"), "l'aperçu remplace l'ancien message");
    assert(blk.includes("le profil affiché sera ${lab(sh)}"), "l'aperçu dit quel enfant sera affiché");
  })().catch((e) => { console.error("FAIL [127. partie asynchrone]: " + e.message); process.exit(1); });
});
test("128. Rédaction CEPE (critique 56) : rappel du sujet sans faux mots, 0/10 expliqué, barres = note sans dialogue, un seul nombre de mots, aucune note changée (v437)", () => {
  const a = js.indexOf("const G3_SUJ_MOTS"), z = js.indexOf("{const _g=g3RedacGrade");
  const b0 = js.indexOf("/* ── v437-c56d ──"), b1 = js.indexOf("const G3_OUTILS", b0), b2 = js.indexOf("/* D56-03", b1);
  assert(a > 0 && z > a && b0 > 0 && b1 > b0 && b2 > b1, "blocs trouvés");
  const H = new Function(js.slice(a, z) + js.slice(b1, b2) + ";return{g3Vus,g3Doute,g3SurHorsSujet,g3MotStrict,g3Son}")();
  const marche = "Décris le marché de ton village ou de ton quartier un jour d’affluence : ce que tu vois, ce que tu entends, ce que tu sens. (8 lignes)";
  const comm = "Rédige un communiqué pour informer les élèves de ton école d’une journée de propreté : qui l’organise, quand, où, et ce que chacun doit apporter.";
  const eau = "Le mois dernier, l’eau a manqué dans notre quartier pendant trois jours. Le premier matin, quand maman a ouvert le robinet, rien n’est sorti. Elle m’a dit : « Prends les bidons, nous allons à la pompe du marché. » Avec mon grand frère, nous avons marché longtemps sous le soleil. Il y avait une longue file de femmes et d’enfants avec des seaux. Mon frère m’a demandé : « Tu es fatiguée ? » J’ai répondu : « Un peu, mais il faut de l’eau pour cuisiner. » À la maison, nous avons gardé l’eau dans une grande jarre fermée. Nous avons appris à ne pas gaspiller une seule goutte.";
  const chien = "Mon chien s'appelle Rex. Il a le poil marron et une longue queue qui bouge tout le temps. Chaque matin, il m'accompagne jusqu'au bout de la rue quand je pars à l'école. Le soir, il m'attend devant le portail et il saute sur moi. Un jour, il a disparu pendant deux jours. J'ai pleuré et je l'ai cherché partout dans le quartier. Enfin, un voisin l'a retrouvé près du marigot. Depuis, je fais attention à bien fermer le portail. Rex est mon meilleur ami.";
  const bon = "Le samedi, le marché de mon village est plein de monde. Sous les hangars, les femmes vendent des tomates, du piment, des ignames et du poisson fumé. Les couleurs des pagnes brillent au soleil. J'entends les commerçantes qui appellent les clients et les motos qui klaxonnent. Une dame crie : « Venez, c'est pas cher ! » Ça sent l'attiéké, le poisson grillé et les mangues mûres. Les gens se bousculent entre les étals. Le soir, tout le monde rentre fatigué mais content.";
  assert(H.g3Doute(H.g3Vus(marche, eau)) && H.g3Vus(marche, eau).tous.length >= 4, "la coupure d'eau sur le marché : rappel (l'ancien compte la laissait passer)");
  assert(H.g3Doute(H.g3Vus(comm, chien)), "le chien sur le communiqué : rappel (« partout » n'est pas « parent », « quand » vient de la consigne)");
  assert(!H.g3Doute(H.g3Vus(marche, bon)), "une vraie description du marché : pas de rappel");
  assert(!H.g3SurHorsSujet(marche, eau), "le retrait des 3 points ne change pas");
  const T = (t) => { const brut = " " + t + " ", mots = t.split(" "); return [[...new Set(mots.map(H.g3Son))], { brut, mots }]; };
  for (const [m, t, v] of [["cour", "il courait dans le couloir", false], ["cour", "la cour est propre", true], ["jou", "une belle journee", false], ["jou", "ils jouent", true], ["parent", "il cherche partout", false], ["quand", "quand", true]]) assert.strictEqual(H.g3MotStrict(m, ...T(t)), v, m + " / " + t);
  assert(/G3_OUTILS=\/\^\(quand\|court\|pourquoi\|jusqu\|comment/.test(js), "mots-outils de la consigne");
  /* aucune note ne change : seuls les messages et les barres affichées */
  assert(js.includes("if(genreChk.ok)sPt++;") && js.includes("if(noDlg){sPt=Math.min(sPt,1);note=Math.min(note,7)}const sBar=noDlg&&sPt+oPt+vPt+lPt<note?Math.min(sPt0,note-oPt-vPt-lPt):sPt;"), "D56-05 : la note est calculée comme avant, la barre du sujet suit la note");
  assert(js.includes("bareme:{sujet:sBar,") && js.includes("consigne:sPt>=2&&wc60"), "la consigne garde le point retiré");
  assert(js.includes("if(!genreChk.ok&&!noDlg)amel.push("), "D56-05 : un seul conseil sur le dialogue");
  assert(js.includes("Texte riche de ${su.nmots!=null?su.nmots:wc} mots") && js.includes("if(wc>=85)forts.push("), "D56-06 : le nombre du compteur, même seuil");
  assert(js.includes("e.avis?h('span',null,String(e.phrase))") && js.includes("phrases.push({avis:1,"), "D56-07 : avis sans guillemets ni italique");
  const blk = js.slice(b0, js.indexOf("try{ccApplyStored()}catch(e){}", b0));
  assert(blk.includes("L’application n’a pas trouvé assez de verbes") && blk.includes("G.res.exp=msg") && !/G\.note\s*=|note:\s*[1-9]/.test(blk.replace(/note:G\.note/g, "")), "D56-01 : le 0/10 est expliqué, sans changer la note");
  assert(blk.includes("if(G&&G.ret&&G.wc<60)") && blk.includes("filter(x=>x!=='Vérifie que tu parles bien du sujet')"), "D56-07 : texte court, pas de rappel du sujet");
  assert(blk.includes("Tu donnes déjà tes conseils à l’impératif") && !/r\.ok\s*=/.test(blk), "D56-03 : seul le conseil change");
});
test("129. L'enquête du village remplace Détective Zézé : une seule solution à chaque fois, phrases reliées aux leçons, taper au hasard ne paie pas, anciens résultats gardés (v435)", () => {
  const i = js.indexOf("const EQ_HASARD="), k = js.indexOf("function openEnquete(){", i); assert(i > 0 && k > i, "enquête introuvable");
  const m = js.indexOf("function zdMele("), mele = js.slice(m, js.indexOf("\n", m)), d = js.indexOf("function eqDit("), M = new Function(mele + ";" + js.slice(i, d) + ";return{EQ_HASARD,EQ_DITS,EQ_BETES,EQ_INDICES,EQ_AFFAIRES,eqPiste}")();
  let g = 11; const f = () => (g = (g * 16807) % 2147483647) / 2147483647;
  assert(M.EQ_BETES.length === 8 && M.EQ_AFFAIRES.length >= 4, "huit suspects, plusieurs affaires");
  for (const cm of [false, true]) for (let q = 0; q < 8; q++) for (let r = 0; r < 60; r++) { const P = M.eqPiste(q, cm, f); assert(P && P.length === 4, `pas de piste pour ${M.EQ_BETES[q][0]} (${cm ? "CM" : "CE"})`); let R = M.EQ_BETES.map((_, x) => x);
    P.forEach((x, n) => { assert(x[1](M.EQ_BETES[q][3]), "un indice faux sur le coupable : " + x[0]); assert(cm || !x[2], "indice double au CE"); const S = R.filter((b) => x[1](M.EQ_BETES[b][3])); assert(S.length < R.length, "un indice qui n'innocente personne : " + x[0]); assert(n === 3 ? S.length === 1 && S[0] === q : S.length >= 2, "le coupable se trouve au 4e indice, pas avant"); R = S; }); }
  /* les phrases : une leçon qui existe, une explication, autant de vraies que possible des deux côtés */
  for (const c of ["CE1", "CE2", "CM1", "CM2"]) { const L = M.EQ_DITS[c]; assert(L && L.length, "phrases " + c); for (const x of L) { assert(x.length === 4 && (x[1] === 0 || x[1] === 1) && x[2], "phrase incomplète : " + x[0]); assert(js.includes(`id:'${x[3]}'`) || js.includes(`id:"${x[3]}"`), "leçon inconnue " + x[3]); } assert(L.some((x) => x[1]) && L.some((x) => !x[1]), c + " : des vraies et des pièges"); }
  const F = new Function(js.slice(js.indexOf("function g43Factor("), js.indexOf("function g43Stars(")) + ";return g43Factor")(); assert(F(37, 100, M.EQ_HASARD) === 0, "au hasard, aucune étoile"); assert(F(8, 8, M.EQ_HASARD) === 1, "tout juste : toutes les étoiles");
  const J = js.slice(k, js.indexOf("try{ccApplyStored()}catch(e){}\nboot()", k)); for (const x of ["lecon:'JEU_ENQUETE'", "game:1", "zdTirage()", "'Comment jouer ?'", "👆", "prefers-reduced-motion", "essais>=2", "x.dataset.juste"]) assert(J.includes(x), "manque : " + x); assert(!J.replace(/\/\*[\s\S]*?\*\//g, "").includes("en face"), "« en face » ne parle pas aux enfants");
  assert(!/openDetectiveZeze|detectiveZezeOv/.test(js), "un lien va encore vers Détective Zézé"); assert(js.match(/JEU_ENQUETE:1/g).length === 2 && js.includes("DETECTIVE_ZEZE"), "les anciens résultats restent comptés"); assert(js.includes("o.ec=") && js.includes("d.ec") && js.includes("|enqCarnet|"), "le carnet voyage dans la sauvegarde");
  for (const n of ["cour", "couverture", "livre", ...M.EQ_BETES.map((x) => x[0])]) assert(fs.existsSync(path.join(ROOT, `images_enquete/${n}.webp`)) && sw.includes(`./images_enquete/${n}.webp`), "image absente ou pas gardée hors ligne : " + n);
});
test("130. Rédaction : un texte dont les sujets sont des noms (« la vendeuse crie ») n'a plus 0/10 ; listes, mots en vrac et mots mélangés restent à 0 (v438)", () => {
  const i = js.indexOf("function g3Words("), k = js.indexOf("{const _sr=submitRedac", i); assert(i > 0 && k > i, "règle introuvable");
  const junk = new Function(js.slice(i, k) + ";return g3RedacJunk")();
  const bons = ["Le samedi, le marché de mon village déborde de monde. Sous les hangars, chaque vendeuse crie le prix de ses tomates. Une odeur de poisson fumé flotte partout. Une moto klaxonne, un enfant pleure, une dame discute le prix du pagne. Au fond, le boucher découpe la viande. Plus loin, la vendeuse d'attiéké sert les clients. Le soleil chauffe les têtes. Le soir, la place se vide peu à peu.", "COMMUNIQUÉ. Le directeur de l'école primaire de Yopougon informe tous les élèves qu'une journée de salubrité aura lieu le samedi 20 mars, de 7 heures à 11 heures, dans la cour.", "Samedi, l'équipe de mon école affronte l'école de Bouaké. L'arbitre siffle le début. Koffi dribble deux joueurs et tire. Le gardien plonge mais le ballon entre. Tout le public hurle de joie. En deuxième mi-temps, l'autre équipe égalise. À la dernière minute, Yao marque de la tête. Le directeur remet la coupe au capitaine. Mon cœur bat très fort.", "Le jour du match arriva enfin. L'arbitre siffla le début. Koffi dribbla un joueur et tira. Le gardien plongea mais le ballon entra. Tout le public cria de joie. L'autre équipe égalisa. Puis Yao marqua de la tête. Le capitaine leva la coupe. Le directeur félicita chaque joueur. La fête dura toute la soirée dans la cour de l'école.", "Pour bien te laver les mains, ouvre le robinet et mouille tes mains. Prends du savon et frotte la paume. Frotte aussi le dos de la main et chaque doigt. Compte jusqu'à vingt. Rince avec de l'eau propre. Ferme le robinet. Essuie avec une serviette propre. Garde tes ongles courts. Répète ces gestes avant chaque repas et après les toilettes.", "Le marché de mon vilage comense tro to. La vendeuse pose sé tomate sur la table. Le boucher coupe la viande. Un garson pouse une brouete. La fumé pique lé zieu. Un bébé pleure dan le do de sa maman. La vandeuse apelle lé client. Le soleil tape for. Le soir la place reste sal.", "Mon petit frère fête ses cinq ans. Maman confectionne un gâteau au chocolat. Papa gonfle des ballons rouges. Ma tante offre un joli camion. Le petit frère souffle les bougies. Toute la famille chante. Un cousin renverse son jus sur la nappe. Grand-père raconte un conte de tortue.", "Le planteur visite son champ de cacao. Sa machette tranche les cabosses mûres. Un ouvrier casse la cabosse et retire les fèves. La femme du planteur étale les fèves au soleil. Le camion de la coopérative transporte les sacs. Le peseur note le poids. Le planteur empoche son argent.", "La tortue défie le lièvre. Tous les animaux entourent la piste. Le lion donne le départ. Le lièvre file comme le vent puis s'endort sous un arbre. La tortue avance pas à pas. La hyène ricane. Quand le lièvre se réveille, la tortue franchit la ligne. Le lion couronne la tortue."];
  const bas = ["Le marché du village. La vendeuse de tomates. Une odeur de poisson fumé. Le boucher et la viande. Un enfant avec un panier. La table de la dame. Le bruit des motos. Le soleil sur les têtes. Le prix du pagne. La place du village le soir.", "Tomate rouge. Banane mûre. Viande grillée. Grande table. Vieille femme. Petite robe. Route large. Pluie fine. Musique douce. Cuisine propre. Marche haute. Porte verte. Danse rapide. Lampe blanche. Montre dorée. Cloche grise.", "marché le de tomate et la crie vert dans soleil un pour table avec sur grand panier rouge des village chaud vite petite mère sous poisson beau le sac par moto en huile du riz", "crie mange porte marche danse pose tape chante saute lave range coupe pleure vole tombe monte brûle garde frotte compte achète pousse arrose balaie plante parle", "La vendeuse, la tomate, le client, la table, une marche, la danse, le groupe, une porte, la place, une classe, le reste, la montre, une bande, la charge, la pêche, la chasse, une cloche, la brosse, la lutte, une visite.", "La grande porte de la maison. Une belle danse du village. Une petite marche dans la forêt. La place du marché. Une bonne pêche. Le reste de la soupe. La montre de papa. Une longue visite. La charge du camion. Une nouvelle classe avec une grande table. La cloche de l'école.", "La vendeuse crie. La vendeuse crie. La vendeuse crie. La vendeuse crie. La vendeuse crie. La vendeuse crie. La vendeuse crie. La vendeuse crie. La vendeuse crie.", "azerty qsdf wxcv poiu lkjh mnbv ghjk tyui zert dfgh cvbn uiop qsdfgh jklm wxcvb azer rtyu fghj vbnk oplm sdfe rgbn"];
  for (const t of bons) assert(junk(t) === "", "bon texte encore refusé : " + t.slice(0, 50));
  for (const t of bas) assert(junk(t) !== "", "devait rester à 0 : " + t.slice(0, 50));
  /* les mêmes mots, mélangés au hasard : presque jamais acceptés */
  let g = 5, n = 0, ok = 0, ordre = 0; const f = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (const t of bons.filter((x) => x.split(" ").length > 45)) for (let r = 0; r < 25; r++) { const W = t.toLowerCase().replace(/[.!?:;«»,]/g, " ").split(/\s+/).filter(Boolean); for (let a = W.length - 1; a > 0; a--) { const b = Math.floor(f() * (a + 1)); [W[a], W[b]] = [W[b], W[a]]; } n++; const r1 = junk(W.join(" ")); if (r1 === "") ok++; else if (/bon ordre/.test(r1)) ordre++; }
  assert(ok <= n * 0.03, `mots mélangés acceptés : ${ok} sur ${n}`);
  /* ce que l'enfant lit : des phrases aux verbes rares, ce n'est pas forcément sa faute ; des mots mélangés, ce ne sont pas les verbes qui manquent */
  const dit = new Function(js.slice(i, k) + ";return t=>g3RedacDit(g3RedacJunk(t),t)")();
  assert(/verbes qu’elle connaît/.test(dit("Le tailleur rapièce un boubou. Le forgeron martèle une houe. La cliente palpe les avocats.")), "l'atelier accuse l'enfant");
  assert(ordre > 0, "mots mélangés : la vraie raison n'est jamais dite");
});
test("131. Rédaction : les mots mal écrits sont vus (« vilage », « garson », « comense ») et coûtent seulement des points de langue ; bons textes, mots d'ici, lieux et prénoms sans alerte (v439)", () => {
  const G = js.slice(js.indexOf('const G5_MOTS="'), js.indexOf("\n", js.indexOf('const G5_MOTS="'))), a = js.indexOf("d1Words=function(){"), fin = "return (_d1W={set,fold})};", c = js.indexOf(fin, a) + fin.length, d = js.indexOf("function d1Fold("), i = js.indexOf("/* ── v439 · orthographe des rédactions ── */"), k = js.indexOf("/* ── fin v439 orthographe ── */", i);
  assert(a > 0 && c > a && d > 0 && k > i && i > 0, "blocs introuvables");
  const { rdOrtho } = new Function("let _d1W=null,d1Words;" + js.slice(d, js.indexOf("\n", d)) + "\n" + G + "\n" + js.slice(a, c) + "\n" + js.slice(i, k) + "\nreturn{rdOrtho}")();
  const F = (t) => rdOrtho(t).f.map((x) => x[0]), O = (t) => rdOrtho(t);
  /* le texte « écrit au son » du propriétaire */
  const son = O("Le marché de mon vilage comense tro to. La vendeuse pose sé tomate sur la table. Le boucher coupe la viande. Un garson pouse une brouete. La fumé pique lé zieu. Un bébé pleure dan le do de sa maman. La vandeuse apelle lé client. Le soleil tape for. Le soir la place reste sal."), vus = new Map(son.f);
  for (const [m, j] of [["vilage", "village"], ["comense", "commence"], ["garson", "garçon"], ["vandeuse", "vendeuse"], ["brouete", "brouette"], ["zieu", "yeux"], ["dan", "dans"], ["tro", "trop"]]) assert.strictEqual(vus.get(m), j, "faute manquée : " + m);
  assert(son.f.length >= 12 && son.d.includes("to"), "« to » reste à vérifier, sans point en moins");
  /* fautes jamais écrites dans la liste : elles sont trouvées au son */
  for (const [m, j] of [["maizon", "maison"], ["téléfone", "téléphone"], ["courajeux", "courageux"], ["inondassion", "inondation"], ["camarad", "camarade"], ["moutont", "mouton"], ["tablo", "tableau"]]) assert.strictEqual((O("il voit " + m + " ici").f[0] || [])[1], j, m);
  /* une fausse alerte est pire qu'une faute manquée */
  for (const t of ["Le samedi, le marché de mon village déborde de monde. Sous les hangars, chaque vendeuse crie le prix de ses tomates. Une odeur de poisson fumé flotte partout. Une moto klaxonne, un enfant pleure, une dame discute le prix du pagne. Au fond, le boucher découpe la viande. Plus loin, la vendeuse d'attiéké sert les clients. Le soleil chauffe les têtes. Le soir, la place se vide peu à peu.", "Samedi, l'équipe de mon école affronte l'école de Bouaké. L'arbitre siffle le début. Koffi dribble deux joueurs et tire. Le gardien plonge mais le ballon entre. Tout le public hurle de joie. En deuxième mi-temps, l'autre équipe égalise. À la dernière minute, Yao marque de la tête. Le directeur remet la coupe au capitaine. Mon cœur bat très fort.", "Le jour du match arriva enfin. L'arbitre siffla le début. Koffi dribbla un joueur et tira. Le gardien plongea mais le ballon entra. Tout le public cria de joie. L'autre équipe égalisa. Puis Yao marqua de la tête. Le capitaine leva la coupe. Le directeur félicita chaque joueur. La fête dura toute la soirée dans la cour de l'école.", "Le choléra est une maladie très grave. On l'attrape quand on boit de l'eau sale ou quand on mange des fruits non lavés. Pour se protéger, il faut se laver les mains avec du savon, faire bouillir l'eau et couvrir les aliments. Les ordures doivent rester loin de la maison. Si quelqu'un est malade, il faut vite aller au centre de santé.", "La pluie tombe depuis le matin. L'eau envahit la cour de l'école. Le gardien creuse une petite rigole. Les élèves regardent par la fenêtre. Le maître allume la lampe. Un éclair traverse le ciel et le tonnerre gronde. Ma voisine sursaute. À midi, le soleil revient et la terre sèche vite.", "Le pêcheur pousse sa pirogue dans la lagune. Son fils rame derrière. Le filet s'enfonce dans l'eau verte. Un gros mâchoiron secoue la corde. Le pêcheur hisse la prise à bord. Un martin-pêcheur survole la pirogue. Au village, la femme du pêcheur fume le poisson et négocie le prix.", "Une fumée noire monte du toit. Un voisin crie au feu. La foule accourt avec des seaux. Un jeune homme défonce la porte et sauve un bébé. Le camion des pompiers déboule. La lance arrose les flammes. Le feu recule. La maman serre son bébé contre son cœur."]) assert.deepStrictEqual(F(t), [], "bon texte : fausse faute");
  const ici = "Awa et Koffi mangent de l'attiéké, du foutou, du placali, du kédjénou et du garba. À Yamoussoukro, à Bouaké, à San-Pédro et à Grand-Bassam, les Baoulé et les Dioula dansent. Le gbaka et le wôrô-wôrô passent. Tantie vend du bissap, des gbofloto et de l'aloco. Le machoiron ou mâchoiron nage. Nguessan salue Zoumana. Dan est un peuple, San-Pédro une ville.";
  assert.deepStrictEqual(O(ici), { f: [], d: [] }, "mots d'ici");
  for (const t of ["Il sème des cessions de sein, un cartier, une amende et une potion.", "La boite est sous la table, coeur et soeur.", "Ecole fermée. Moussa et Zramin arrivent. Mawuli chante.", "Quelqu’un vient jusqu’à la porte aujourd’hui, peut-être.", "Nous recueillions, ils envahissaient, vous plongiez, elle grandira, nous mangeons, il plaçait.", "Il pèse 3 kg et 20 cm."]) assert.deepStrictEqual(F(t), [], t);
  assert.deepStrictEqual(O("Le vilage. Un vilage. VILAGE").f, [["vilage", "village"]], "un même mot compte une fois");
  assert.deepStrictEqual(rdOrtho("une ecole", new Set(["ecole"])).f, [], "déjà relevé ailleurs : pas compté deux fois");
  /* les points : la règle d'avant, et rien d'autre que la langue */
  assert(js.includes("const nLang=nErr+RO.f.length;const lPt=nLang<=0?3:nLang<=2?2:nLang<=5?1:0;"), "règle des 3 points de langue");
  assert(js.includes("if(nErr>=10)note=Math.min(note,6);else if(nErr>=6)note=Math.min(note,8);"), "les plafonds ne comptent pas l'orthographe");
  assert(js.includes("mots:RO.d.slice(0,8)") && js.includes("'Mots à vérifier'") && js.includes("Aucun point n’est retiré."), "les mots douteux sont montrés");
  assert(js.slice(i, k).length < 110000, "liste de mots trop lourde : " + js.slice(i, k).length);
});
test("132. Le pont de lianes remplace Les 4 grands défis : ordres uniques et reliés aux leçons, ponts de nombres recalculés, un pont raté revient, médailles gardées (v440)", () => {
  const i = js.indexOf("const PDL_HASARD="), k = js.indexOf("function openPontLianes(){", i); assert(i > 0 && k > i, "pont introuvable");
  const L = (n) => { const a = js.indexOf("function " + n + "("); assert(a > 0, n); return js.slice(a, js.indexOf("\n", a)) + "\n"; };
  const M = new Function(L("zdMele") + L("r8") + L("nf") + js.slice(i, k) + ";return{PDL_HASARD,PDL_EX,PDL_G,PDL_M,PDL_MAT,pdlTous,pdlChoix,pdlMele,pdlPlace}")();
  let g = 11; const f = () => (g = (g * 16807) % 2147483647) / 2147483647;
  assert(M.PDL_MAT.map((x) => x[0]).join() === "maths,fr,hg,sci", "les quatre médailles gardent leur nom");
  const U = { mm: .001, cm: .01, dm: .1, m: 1, km: 1000, g: 1, hg: 100, kg: 1000, tonne: 1e6, quintal: 1e5, quintaux: 1e5, mL: .1, cL: 1, dL: 10, L: 100, daL: 1000, hL: 1e4, F: 1, secondes: 1, minute: 60, minutes: 60, heure: 3600, jour: 86400, jours: 86400, heures: 3600, semaine: 604800, ans: 31557600, siècle: 3155760000, "cm²": 1e-4, "dm²": .01, "m²": 1, are: 100, ares: 100, hectare: 1e4, "km²": 1e6 };
  const n = (t) => +t.replace(/[\s\u202f\u00a0]/g, "").replace(",", ".");
  const val = (t) => { let m; if ((m = t.match(/^(\d+) h(?: (\d+))?$/))) return +m[1] * 60 + (+m[2] || 0); if ((m = t.match(/^(\d+)\/(\d+) de (.+) F$/))) return m[1] / m[2] * n(m[3]); if ((m = t.match(/^(\d+)\/(\d+)$/))) return m[1] / m[2]; if ((m = t.match(/^(\d+) % de (.+) F$/))) return m[1] * n(m[2]) / 100;
    if ((m = t.match(/^([\d ,\u202f]+) ([×÷+−]) ([\d ,\u202f]+)$/))) { const a = n(m[1]), b = n(m[3]); return { "×": a * b, "÷": a / b, "+": a + b, "−": a - b }[m[2]]; } if (/^[\d ,\u202f]+$/.test(t)) return n(t); m = t.match(/^([\d ,\u202f]+) (\S+)$/); assert(m && m[2] in U, "planche illisible : " + t); return n(m[1]) * U[m[2]]; };
  for (const c of ["CE1", "CE2", "CM1", "CM2"]) {
    const P = c === "CM2" ? /^[A-Z]\d+$/ : new RegExp("^" + c + "_");
    for (const m of ["maths", "fr", "hg", "sci"]) { const T = M.pdlTous(c, m); assert(T.length >= 12, `${c} ${m} : douze ponts au moins`); assert(new Set(T.map((x) => x.k)).size === T.length, "deux ponts du même nom");
      for (const x of T) { assert(P.test(x.l) && (js.includes(`id:'${x.l}'`) || js.includes(`id:"${x.l}"`)), `${x.k} : leçon ${x.l} hors de la classe`);
        for (let r = 0; r < (x.g ? 300 : 1); r++) { const y = x.fait(f); assert(y.c && y.e && y.o.length >= 4 && y.o.length <= 6 && y.o.every((t) => t && t.length <= 42), "pont mal formé : " + JSON.stringify(y)); assert(y.r ? y.r.length === y.o.length : x.k === "CE1-fr5" || new Set(y.o).size === y.o.length, "deux planches pareilles : " + y.o); const z = M.pdlMele(y.o, f); assert(z.slice().sort().join("|") === y.o.slice().sort().join("|") && z.join("|") !== y.o.join("|"), "mélange : " + z);
          if (x.g) { const v = y.o.map(val), bas = /grande? au plus petit|grande à la plus petite|envers/.test(y.c); for (let j = 1; j < v.length; j++) assert(bas ? v[j] < v[j - 1] - 1e-9 : v[j] > v[j - 1] + 1e-9, "ordre faux : " + y.c + " " + y.o); } } }
      const vues = new Set(T.map((x) => x.l)), R = M.pdlChoix(T, vues, [T[3].k], [], f); assert(R.length === 3 && R[0].k === T[3].k && new Set(R.map((x) => x.k)).size === 3, "un pont raté revient en premier"); assert(M.pdlChoix(T, new Set(), [], T.slice(0, 5).map((x) => x.k), f).length === 3, "trois ponts, même sans leçon vue"); } }
  for (const t of ["l’Est", "ordre alphabétique"]) assert(js.slice(i, k).includes(t), t); { const al = (o) => o.map((t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "")); for (const c of ["CE1", "CE2"]) for (const x of M.PDL_EX[c].fr) if (/alphabétique|dictionnaire/.test(x[1])) { const o = al(x[2].split("|")); assert(o.join() === o.slice().sort().join(), "ordre alphabétique : " + o); } }
  for (const c of [4, 5, 6]) for (let j = 1; j < c; j++) { const a = M.pdlPlace(j - 1, c), b = M.pdlPlace(j, c); assert(b.y - a.y >= b.h * .99 && b.l > a.l && a.g > 0 && b.g + b.l < 100, "planches qui se couvrent ou qui sortent du pont"); }
  const F = new Function(js.slice(js.indexOf("function g43Factor("), js.indexOf("function g43Stars(")) + ";return g43Factor")(); assert(F(33, 100, M.PDL_HASARD) === 0 && F(12, 12, M.PDL_HASARD) === 1, "au hasard, aucune étoile ; tout juste, toutes");
  const J = js.slice(k, js.indexOf("try{ccApplyStored()}catch(e){}\nboot()", k)); for (const x of ["lecon:'JEU_PONT'", "game:1", "'Comment jouer ?'", "👆", "prefers-reduced-motion", "cap6:zezeBosses", "pointermove", "essais>1"]) assert(J.includes(x), "manque : " + x);
  assert(js.includes("&&!(arguments[3]||{}).seule)toast(") && J.includes("voix(t,1)"), "une lecture automatique refusée par le téléphone ne doit rien poser sur les planches");
  assert(!/openZezeBossArena|zezeBossOv|grands défis',/.test(js), "un lien va encore vers Les 4 grands défis"); assert(js.match(/JEU_PONT:1/g).length === 2 && js.includes("|pontRevoir|pontFaits|"), "étoiles et sauvegarde");
  for (const x of ["decor", "planche", "zeze", "couverture"]) assert(fs.existsSync(path.join(ROOT, `images_pont/${x}.webp`)) && sw.includes(`./images_pont/${x}.webp`), "image absente ou pas gardée hors ligne : " + x);
});
test("133. Les gestes du métier remplacent Productions & Fleuves CI : questions reliées aux leçons de la classe, barrages sur le bon fleuve, tracés du Nord à l’océan, tournée variée, anciens résultats gardés (v441)", () => {
  const i = js.indexOf("const GDM_HASARD="), k = js.indexOf("function openGestesMetier(){", i); assert(i > 0 && k > i, "jeu introuvable");
  const L = (n) => { const a = js.indexOf("function " + n + "("); assert(a > 0, n); return js.slice(a, js.indexOf("\n", a)) + "\n"; };
  const M = new Function(L("zdMele") + js.slice(i, k) + ";return{GDM_HASARD,GDM_Q,GDM_F,GDM_T,GDM_M,gdmListe,gdmFleuve,gdmDeux,gdmTournee}")();
  let g = 11; const f = () => (g = (g * 16807) % 2147483647) / 2147483647;
  const voir = (c, x) => { assert((c === "CM2" ? /^[A-Z]\d+$/ : new RegExp("^" + c + "_")).test(x.l) && (js.includes(`id:'${x.l}'`) || js.includes(`id:"${x.l}"`)), `${x.k} : leçon ${x.l} hors de la classe`);
    assert(x.q && x.e && x.o.length === 3 && new Set(x.o).size === 3 && x.o.every((t) => t && t.length <= 48), "question mal formée : " + JSON.stringify(x));
    const b = x.o[0] + " " + x.q; if (/barrage|lac de barrage/.test(x.q) && /Bandama|Sassandra/.test(b)) { if (/Kossou|Taabo/.test(b)) assert(/Bandama/.test(b), x.q); if (/Buyo|Soubré/.test(b)) assert(/Sassandra/.test(b), x.q); } };
  assert(Object.keys(M.GDM_Q).join() === "CE2,CM1,CM2", "pas de CE1 : le jeu ne s'y montre pas");
  for (const c in M.GDM_Q) { const N = Object.keys(M.GDM_Q[c]); assert(N.length >= 4 && N.every((m) => M.GDM_M[m]), c + " : quatre métiers au moins"); const vus = new Set();
    for (const m of N) { const T = M.gdmListe(c, m); assert(T.length >= (m === "fleuve" ? 3 : 6), `${c} ${m} : trop peu de questions`); T.forEach((x) => { voir(c, x); assert(!vus.has(x.q), "question en double : " + x.q); vus.add(x.q); }); }
    for (let r = 0; r < 200; r++) { const t = M.gdmTournee(c, new Set(), [], [], [], f); assert(t.length === 4 && new Set(t.map((a) => a.m)).size === 4 && t.every((a) => a.q.length === 2 && a.q[0].k !== a.q[1].k), "tournée"); assert(c !== "CM1" || t[0].m === "fleuve", "au CM1, les fleuves ouvrent la tournée"); }
    const m = N.find((x) => x !== "fleuve"), k0 = `${c}-${m}2`; assert(M.gdmDeux(M.gdmListe(c, m), 2, new Set(), [k0], [k0], f).some((x) => x.k === k0), "une question ratée revient"); }
  assert(!M.GDM_Q.CE2.fleuve && !M.GDM_Q.CE2.barrage, "les fleuves et les barrages ne sont pas au CE2");
  const T = {}; for (const n in M.GDM_T) { T[n] = M.GDM_T[n].split(" ").map((s) => s.split(",").map(Number)); const p = T[n], z = p[p.length - 1]; assert(p.length > 10 && p.every((q) => q.length === 2 && q[0] > 60 && q[0] < 840), n); assert(p[0][1] < 470 && z[1] > 735, n + " va du Nord à l’océan"); }
  assert(Object.keys(M.GDM_F).join() === Object.keys(T).join() && Object.keys(T).join() === "cavally,sassandra,bandama,comoe", "les quatre fleuves");
  for (const y of [500, 600, 700]) { const x = Object.values(T).map((p) => p.reduce((a, q) => (Math.abs(q[1] - y) < Math.abs(a[1] - y) ? q : a))[0]); assert(x[0] < x[1] && x[1] < x[2] && x[2] < x[3], "de l’Ouest vers l’Est"); }
  for (const n in M.GDM_F) for (const c of ["CM1", "CM2"]) if (M.GDM_F[n][c]) { const F = M.gdmFleuve(c, n); assert(F.t.q.includes(M.GDM_F[n].n.replace(/^l[ea] /, "")), n); F.s.concat(M.gdmListe(c, "fleuve")).forEach((x) => { voir(c, x); assert(!F.t.q.includes(x.o[0].replace(/^L[ea] /, "")) && !(/Kossou|Buyo/.test(x.o[0]) && /Kossou|Buyo/.test(F.t.q) && x.o[0].split(" ")[0] === (F.t.q.match(/Kossou|Buyo/) || [])[0]), "la consigne du tracé donne la réponse : " + x.q); }); }
  assert(js.slice(k).includes("if(M.g==='trace')svg.replaceChildren()"), "le tracé et le nom du fleuve s’effacent avant la question");
  for (const m of [M.GDM_M.coton, M.GDM_M.cafe]) { assert(m.bolls.every(([x, y, r]) => y + (r || m.rayon) * m.ar * 0.6 < m.z[1] - m.z[2] || Math.abs(x - m.z[0]) > (0.44 * m.z[2]) / m.ar), m.t + " : Zézé cache ce qu’il faut cueillir"); assert(m.tas.length === 4, "le panier se remplit peu à peu"); }
  assert(Object.keys(M.GDM_F).every((n) => M.GDM_F[n].CM1) && !M.GDM_F.cavally.CM2, "les quatre fleuves au CM1");
  assert(!/prennent leur source au Nord/.test(js) && js.includes("Le Cavally et le Sassandra viennent de Guinée, la Comoé vient du Burkina Faso."), "la leçon du CM1 dit où naît chaque fleuve");
  const F = new Function(js.slice(js.indexOf("function g43Factor("), js.indexOf("function g43Stars(")) + ";return g43Factor")(); assert(F(33, 100, M.GDM_HASARD) === 0 && F(8, 8, M.GDM_HASARD) === 1, "au hasard, aucune étoile ; tout juste, toutes");
  const J = js.slice(k, js.indexOf("try{ccApplyStored()}catch(e){}\nboot()", k)); for (const x of ["lecon:'JEU_GESTES'", "game:1", "'Comment jouer ?'", "👆", "prefers-reduced-motion", "pointermove", "v353Zeze", "Au clavier"]) assert(J.includes(x), "manque : " + x);
  assert(!/machette/i.test(js.slice(i, k) + J), "pas de machette dans ce jeu"); assert(!/openGameGeoCI|geoCiView|Productions & Fleuves CI',/.test(js), "un lien va encore vers l'ancien jeu");
  assert(js.match(/JEU_GESTES:1/g).length === 2 && js.includes("|gestesRevoir|gestesFaits|gestesBadges|gestesDerniers|") && js.includes("jeuGeoCI"), "étoiles et sauvegarde");
  for (const m of Object.values(M.GDM_M)) for (const x of [m.av, m.ap, m.dev]) if (x) assert(fs.existsSync(path.join(ROOT, x)) && sw.includes(`"${x}"`), "image absente ou pas gardée hors ligne : " + x);
  for (const x of ["volant", "couverture"]) assert(fs.existsSync(path.join(ROOT, `images_gestes/${x}.webp`)) && sw.includes(`./images_gestes/${x}.webp`), x);
});
test("134. Le coffre du temps remplace le Jeu des dates : mêmes 33 dates, composées chiffre par chiffre, indices justes, objets rangés dans l’ordre, anciens résultats gardés (v442)", () => {
  const i = js.indexOf("const CDT_HASARD="), k = js.indexOf("function openCoffreTemps(){", i); assert(i > 0 && k > i, "jeu introuvable");
  const L = (n) => { const a = js.indexOf("function " + n + "("); assert(a > 0, n); return js.slice(a, js.indexOf("\n", a)) + "\n"; };
  const M = new Function(L("zdMele") + js.slice(i, k) + ";return{CDT_HASARD,CDT_D,CDT_PH,CDT_OB,CDT_M,cdtListe,cdtTour,cdtDit,cdtPlace,cdtImage}")();
  let g = 7; const f = () => (g = (g * 16807) % 2147483647) / 2147483647; const T = M.cdtListe();
  const G = new Function(js.slice(js.indexOf("const GAME_DATES="), js.indexOf("\n", js.indexOf("const GAME_DATES="))) + ";return GAME_DATES")();
  assert(T.length === G.length && G.every((d) => T.some((x) => x.a === d[0] && x.l === d[2])), "mêmes dates et mêmes leçons que la banque de l’appli");
  assert(new Set(T.map((x) => x.a)).size === T.length && T.every((x, j) => !j || x.a > T[j - 1].a), "une année par coffre, dans l’ordre");
  for (const x of T) { assert(x.a > 1000 && x.a < 2100 && /^En quelle année .* \?$/.test(x.q) && x.n.length <= 28 && x.e.length <= 120, "date mal formée : " + x.a); assert(!/\d{4}/.test(x.q) && !/\d{4}/.test(x.n), "la question ou le nom donne l’année : " + x.a);
    const im = M.cdtImage(x.im); assert((M.CDT_PH[x.im] || M.CDT_OB[x.im]) && fs.existsSync(path.join(ROOT, im)) && sw.includes(`"${im}"`), "image absente ou pas gardée hors ligne : " + im);
    for (const d of [1, -1, 10, 300]) { const m = M.cdtDit(x.a + d, x, 1); assert(m.includes(d > 0 ? "plus tôt" : "plus tard") && !m.includes(String(x.a)), "indice faux : " + m); } assert(M.cdtDit(x.a + 1, x, 2).includes(`Mets les roues sur ${x.a}`), "après deux erreurs, l’année est donnée"); }
  assert(!M.cdtDit(2222, { a: 1934 }, 1).includes("verts") && M.cdtDit(1935, { a: 1934 }, 1).includes("verts"), "chiffres verts annoncés seulement s’il y en a");
  for (let r = 0; r < 300; r++) { const t = M.cdtTour(T, 5, ["d1934"], ["d1934", "d1960"], "", f); assert(t.length === 5 && new Set(t.map((x) => x.k)).size === 5 && new Set(t.map((x) => x.im)).size === 5 && t.some((x) => x.a === 1934), "cinq coffres différents, et la date ratée revient"); assert(!M.cdtTour(T, 4, [], [], "d1960", f).some((x) => x.a === 1960), "le coffre guidé n’est pas repris"); }
  const H1 = T.filter((x) => x.l === "H1"); assert(H1.length >= 4 && M.cdtTour(H1, 5, [], [], "", f).length === 5, "la première leçon suffit pour jouer");
  const S = [1470, 1848, 1960].map((a) => ({ a })); assert(M.cdtPlace(S, 1400) === 0 && M.cdtPlace(S, 1900) === 2 && M.cdtPlace(S, 2000) === 3 && M.cdtPlace([], 1900) === 0, "place dans la vitrine");
  const F = new Function(js.slice(js.indexOf("function g43Factor("), js.indexOf("function g43Stars(")) + ";return g43Factor")(); assert(F(1, 9, M.CDT_HASARD) === 0 && F(9, 9, M.CDT_HASARD) === 1, "au hasard, aucune étoile");
  const J = js.slice(k, js.indexOf("try{ccApplyStored()}catch(e){}\nboot()", k)); for (const x of ["lecon:'JEU_DATES'", "game:1", "'Comment jouer ?'", "👆", "prefers-reduced-motion", "pointermove", "v353Zeze", "spinbutton", "ArrowUp", "case_(y)"]) assert(J.includes(x), "manque : " + x);
  assert(js.match(/JEU_DATES:1/g).length === 2 && js.includes("|coffreRevoir|coffreFaits|coffreObjets|") && js.includes("['jeuDates',"), "étoiles et sauvegarde, anciens records gardés");
  assert(!/openGameDates|function bestGame/.test(js) && js.includes("'🗝️ Le coffre du temps'"), "un lien va encore vers l'ancien jeu");
  assert(M.CDT_M.coffre[0] - M.CDT_M.coffre[2] / 2 > M.CDT_M.z[0] + 0.3 * M.CDT_M.z[2], "Zézé ne cache pas le coffre");
  for (const x of [M.CDT_M.ferme, M.CDT_M.ouvert, "./images_coffre/couverture.webp"]) assert(fs.existsSync(path.join(ROOT, x)) && sw.includes(`"${x}"`), x);
  assert(js.includes("curClasse()==='CE2'?'Pêche, cueille, déterre l’igname"), "au CE2, la carte des gestes n’annonce pas de barrage");
});
test("135. Le coffre du temps : une roue tapée vite ne saute aucun chiffre, et Zézé n’est jamais coupé par la fiche (v443)", () => {
  const k = js.indexOf("function openCoffreTemps(){"), J = js.slice(k, js.indexOf("try{ccApplyStored()}catch(e){}\nboot()", k));
  const i = J.indexOf("const va=(vers,ms)=>"), code = J.slice(i, J.indexOf("\n", i)); assert(i > 0, "roue introuvable");
  // une image d'écran datée d'avant le geste (téléphone lent) ne doit ni faire reculer ni faire sauter la roue
  for (const retard of [0, 16, 120, 400]) { const vus = []; let file = null, fini = null;
    const R = new Function("cancelAnimationFrame", "requestAnimationFrame", "calme", "vu", "fin", "let v=0,but=0,anim=0;const V=[0],i=0,el={isConnected:true,setAttribute(){}},affichePlaque=()=>{},dessin=()=>vu(v),pose=()=>{fin(v)};" + code + ";return{va,lit:()=>[but,V[0]]}")(() => { file = null; }, (f) => { file = f; return 1; }, () => false, (v) => vus.push(v), (v) => { fini = v; });
    R.va(-1, 150); assert(R.lit()[0] === -1 && R.lit()[1] === 9, "le chiffre choisi compte tout de suite"); let n = performance.now() - retard; for (let q = 0; q < 60 && file; q++) { const f = file; file = null; f(n); n += 16; }
    assert(fini === -1 && vus.every((v) => v <= 0 && v >= -1), "la roue sort de son cran : " + vus.slice(0, 4)); }
  assert(J.includes("va(but+d,150)") && J.includes("a={y:ev.clientY,v:but,d:but}"), "un geste repart du chiffre choisi, pas d’une image en cours de route");
  assert(J.includes("guet.observe(fiche)") && J.includes("visibility:hidden"), "Zézé se place selon la fiche");
});
test("136. Le coffre du temps : au départ, les roues ne montrent jamais la bonne année (v444)", () => {
  const k = js.indexOf("function openCoffreTemps(){"), J = js.slice(k), i = J.indexOf("su=/00$/.test(an)||"), code = J.slice(i, J.indexOf("roues=[0,1,2,3].map(roue)", i)); assert(i > 0, "départ des roues introuvable");
  const f = new Function("an", "guide", "connu", "let fixe,V;const x={k:'d'},cleObj=1,cleRat=2,liste=(c)=>c===1&&connu?['d']:[]," + code + ";return V.join('')");
  const M = new Function(js.slice(js.indexOf("const GAME_DATES="), js.indexOf("\n", js.indexOf("const GAME_DATES="))) + ";return GAME_DATES")();
  for (const d of M) for (const su of [true, false]) { const a = String(d[0]); assert(f(a, false, su) !== a, "la réponse est déjà sur les roues : " + a); }
  assert(f("1960", true, false) === "1940", "le coffre guidé ne change pas");
  assert(J.includes("dernier=guide?'':V.join('')") && J.includes("Tourne d’abord les roues."), "ouvrir sans toucher les roues ne compte pas comme une erreur");
});
test("137. Le coffre du temps : les objets redécoupés remplacent l’ancienne copie sur les téléphones (v445)", () => {
  const bloc = sw.slice(sw.indexOf("const IMG_REV = {"), sw.indexOf("};", sw.indexOf("const IMG_REV = {"))), L = fs.readdirSync(path.join(ROOT, "images_coffre")).filter((f) => !/^coffre_/.test(f));
  assert(L.length === 19, "19 images attendues : " + L.length);
  for (const f of L) { const m = bloc.match(new RegExp(`"\\./images_coffre/${f.replace(".", "\\.")}": (\\d+)`)); assert(m && +m[1] >= 445, "ancienne image gardée sur le téléphone : " + f); }
});
test("138. Critique 57 (A) : une série d’atelier = une partie avec ses fautes, dictée payée une fois par jour, phrases mélangées et indices de calcul vérifiés", () => {
  assert(js.includes("oninput:()=>{ecrits[cle]=ta.value;") && js.includes("ta.value=ecrits[cle]||''"), "dictée parlante : le texte écrit reste quand on change de phrase");
  const i = js.indexOf("/* ── v446-c57a ──"), k = js.indexOf("{const _hf57=hintFor;", i); assert(i > 0 && k > i, "bloc introuvable");
  const L = (n) => { const a = js.indexOf("function " + n + "("); assert(a > 0, n); return js.slice(a, js.indexOf("\n", a)) + "\n"; };
  const S = { entr: [] }, mem = {}, Store = { put: (c, id, d) => { S.entr.push(Object.assign({ id }, d)); } }, LS = { get: (x) => mem[x] || null, set: (x, v) => { mem[x] = v; } }; let jour = "2027-01-11"; const dits = [];
  const err = js.slice(js.indexOf("const PNAPAS_ERREURS=["), js.indexOf("];", js.indexOf("const PNAPAS_ERREURS=[")) + 2), at = js.slice(js.indexOf("function atStats("), js.indexOf("const MEDAL_ICO"));
  const M = new Function("S", "Store", "LS", "today", "toast", "window", "stripHtml", err + L("g43Factor") + L("g43Stars") + L("v348StarsMsg") + "async " + L("gameSave") + "const kidKey=x=>x,gameStarsLeft=()=>Math.max(0,60-S.entr.filter(e=>e.date===today()).reduce((a,e)=>a+(+e.xp||0),0));" + at + js.slice(i, k) + ";return{c57aSerie,c57aDictee,c57aDicteeVue,c57aErreurs,c57aTirs,c57aIndice,atStats,PNAPAS_ERREURS}")(S, Store, LS, () => jour, (t) => dits.push(t), { addEventListener() {}, removeEventListener() {} }, (x) => String(x).replace(/<[^>]+>/g, ""));
  const joue = (lecon, N, per, reps, ch) => { const ov = {}, P = M.c57aSerie(ov, lecon, N, per); reps.forEach((r) => P.note(r, ch)); ov._stop(); ov._stop(); return S.entr[S.entr.length - 1]; };
  /* anciennes médailles gardées ; une réponse juste puis arrêt ne donne ni 100 % ni médaille d'or */
  S.entr.push({ lecon: "HORLOGE_FCFA", date: "2026-10-01", score: 1, total: 1 }, { lecon: "HORLOGE_FCFA", date: "2026-10-02", score: 1, total: 1 }); assert(M.atStats("HORLOGE_FCFA").medal === "or", "la médaille déjà gagnée reste");
  for (let q = 0; q < 3; q++) joue("OPS_POSEES", 5, 5, [true], .05); assert(M.atStats("OPS_POSEES").n === 3 && M.atStats("OPS_POSEES").medal === "bronze" && S.entr[S.entr.length - 1].reponses.length === 1, "série arrêtée comptée sur 5, enregistrée une fois");
  jour = "2027-01-12"; const e = joue("BASE10_LAB", 5, 4, [true, false, true, false, false], .05); assert(e.score === 2 && e.total === 5 && e.reponses.filter((r) => !r.ok).length === 3, "les fautes sont enregistrées");
  jour = "2027-01-13"; for (let n = 1; n <= 10; n++) { jour = "2027-02-" + String(n).padStart(2, "0"); const a = joue("X", 10, 4, Array(n).fill(true), 1 / 3).xp; jour = "2027-03-" + String(n).padStart(2, "0"); const b = joue("X", 10, 4, Array(n).fill(true).concat(Array(10 - n).fill(false)), 1 / 3).xp; assert(a <= b, "arrêter rapporte plus que finir : " + n); }
  assert(!/gameSave\('(?:OPS_POSEES|HORLOGE_FCFA|BASE10_LAB)'/.test(js), "plus de partie par bonne réponse"); assert(["OPS_POSEES',5,5", "HORLOGE_FCFA',10,4", "BASE10_LAB',5,4"].every((x) => js.includes("c57aSerie(ov,'" + x + ")")), "les trois ateliers comptent en séries");
  assert(js.includes("${essais<2?'':` (Réponse complète : ${ans})`}"), "la réponse complète attend le 2e essai raté");
  /* dictée */
  jour = "2027-04-01"; const d = { cl: "CE1", t: "A" }, d2 = { cl: "CE1", t: "B" }, nb = () => S.entr.filter((x) => x.lecon === "DICTEE_VOC").length;
  assert(/\+14 ⭐/.test(M.c57aDictee(d, 7)) && nb() === 1, "première correction payée"); assert(/déjà comptée/.test(M.c57aDictee(d, 10)) && nb() === 1, "même dictée : une seule fois"); M.c57aDicteeVue(d2); assert(/regardé le modèle/.test(M.c57aDictee(d2, 10)) && nb() === 1, "modèle vu : pas d’étoile");
  jour = "2027-04-02"; assert(/\+20 ⭐/.test(M.c57aDictee(d2, 10)) && nb() === 2, "le lendemain, la dictée compte de nouveau");
  /* corriger une phrase */
  const pos = [0, 0, 0]; for (let q = 0; q < 200; q++) { const T = M.c57aErreurs(); assert(T.length === M.PNAPAS_ERREURS.length, "10 phrases"); T.forEach((x) => { const o = M.PNAPAS_ERREURS.find((y) => y.bad === x.bad); assert(x.opts[x.ok] === o.opts[o.ok], "bonne réponse perdue : " + x.bad); pos[x.ok]++; }); } assert(pos.every((n) => n > 500), "places de la bonne réponse : " + pos);
  assert(js.includes("if(!errFin){errFin=c48Fin('PNAPAS_LECT'") && js.includes("let triIdx=0,selS=-1,selV=-1,selC=-1;"), "partie enregistrée une fois ; triangle ouvert sans choix");
  /* tirs au but, petits plus, progrès */
  jour = "2027-04-03"; assert(/pas encore d’étoile/.test(M.c57aTirs(0)) && /tu gagnes 9 ⭐/.test(M.c57aTirs(9)), "l’arrêt dit ce qu’il rapporte"); assert(!js.includes("Défis, révisions et leçons du jour") && !js.includes("'Pas encore de réponses dans cette matière.'"), "contradictions retirées");
  /* indices : la bonne opération, vérifiée avec la réponse */
  const I = (p, a) => M.c57aIndice({ m: "maths", p, a, type: "qcm" }) || "";
  for (const [p, a, re] of [["Mariam a 18 bonbons. Aya en a 11 de plus. Combien en a Aya ?", "29 bonbons", /Aya en a plus que Mariam : il faut ajouter/], ["Aya a 67 bonbons. Mariam en a 18 de moins. Combien en a Mariam ?", "49 bonbons", /moins qu’Aya : il faut enlever/], ["Piège ! Mariam a 36 mangues, c’est 16 de plus que Koffi. Combien en a Koffi ?", "20 mangues", /enlever/], ["Piège ! Mariam a 78 billes, c’est 14 de moins que Koffi. Combien en a Koffi ?", "92 billes", /ajouter/], ["Yao a 60 bonbons. Il en donne 30. Combien lui en reste-t-il ?", "30 bonbons", /enlever/], ["Awa a 21 mangues. Elle fait des tas de 3. Combien de tas ?", "7 tas", /3 fois combien font 21/], ["Quelle décomposition correspond au nombre 8 324 ?", "8 000 + 300 + 20 + 4", /milliers/]]) assert(re.test(I(p, a)), p + " → " + I(p, a));
  assert(I("Mariam a 18 bonbons. Aya en a 11 de plus. Combien en a Aya ?", "30 bonbons") === "", "aucun indice si le calcul ne tombe pas juste");
  assert(/contraire/.test(M.c57aIndice({ m: "edhc", p: "Que permet le feu VERT au conducteur ?", a: "Passer" })), "feu vert");
});
test("139. Critique 57 · CM2 et jeux : fiche de l’épreuve, défis honnêtes, Jeu de l’oie à la date, ✕ sans perte, bonus hors des 60 ⭐ (v446-c57b)", () => {
  assert(js.includes("return {l:le.id,m:le.m,"), "oie : la réponse est rangée dans sa vraie leçon et sa matière");
  const fn = (n) => { const i = js.indexOf("function " + n + "("); assert(i > 0, "fonction absente : " + n); return js.slice(i, js.indexOf("\n", i)); };
  /* B57-01 : le bulletin reste pour les 4 épreuves du CEPE blanc, la fiche pour le reste */
  assert(js.includes("onclick:()=>CB.some(c=>c.id===d.lecon)?openBulletinCepe():openFicheEpreuve(d)"), "bouton de la fiche");
  const ti = js.indexOf("function cepeTitre("), titre = new Function("CB", "ANNALES", "G3_EP", js.slice(ti, js.indexOf("function ficheEpreuveHTML(")) + ";return cepeTitre")([{ id: "CEPEB_M", t: "Mathématiques" }], [{ id: "A1", t: "Sujet 1" }], [{ k: "edhc", lec: "SUJETEDHC_", bank: () => [{ id: "SE1", t: "L’impôt" }] }]);
  assert.deepStrictEqual(["SUJETEDHC_SE1", "CEPEE", "ANNALE_A1", "CEPEB_M"].map(titre), ["EDHC · L’impôt", "Mini-CEPE d’éveil", "Annale · Sujet 1", "CEPE blanc · Mathématiques"]);
  /* B57-05 : le bonus ne prend rien dans les 60 étoiles, les autres jeux partagent toujours le même plafond */
  const reste = (E) => new Function("S", "today", fn("gameStarsLeft") + ";return gameStarsLeft()")({ entr: E.map(([lecon, xp]) => ({ date: "j", game: 1, lecon, xp })) }, () => "j");
  assert.strictEqual(reste([["DEFI_JOUR_ZEZE", 40]]), 60); assert.strictEqual(reste([["DEFI_JOUR_ZEZE", 40], ["JEU_OIE", 20]]), 40);
  for (const l of ["JEU_AWALE", "JEU_GBAKA", "JEU_ENQUETE"]) assert.strictEqual(reste([[l, 25], ["DEFI_JOUR_ZEZE", 40], ["JEU_OIE", 20]]), 15, l);
  const si = js.indexOf("{const GAME_L={"), Store = { put: (c, id, d) => d }; new Function("Store", "S", "today", "setTimeout", "window", js.slice(si, js.indexOf("\n// F4 + F10", si)))(Store, { entr: [{ date: "j", game: 1, lecon: "DEFI_JOUR_ZEZE", xp: 40 }, { date: "j", game: 1, lecon: "JEU_GBAKA", xp: 40 }] }, () => "j", () => 0, {});
  assert.strictEqual(Store.put("entrainements", "x", { date: "j", lecon: "JEU_AWALE", game: 1, xp: 30 }).xp, 20, "l’enregistrement suit la même règle");
  /* B57-04 : arrêter le Jeu de l’oie ne rapporte jamais plus que le finir */
  const O = new Function("gameStarsLeft", fn("g43Factor") + "\n" + fn("g43Stars") + "\n" + fn("c57bOie") + ";return{g43Stars,c57bOie}")(() => 60);
  for (let k = 0; k <= 12; k++) for (let e = 0; e <= 8; e++) for (let r = 1; r <= 29; r += 2) { const stop = O.c57bOie(k, k + e, r, 0.33); for (let j = 0; j <= r; j++) for (const c of [0.02, 0.33, 0.5]) assert(stop <= O.g43Stars(k + j, k + e + r, 2, 20, c), `oie ${k}/${k + e}, reste ${r}`); }
  assert(js.split("c57bQuitter(ov,{encours:").length === 4, "trois jeux demandent avant de quitter"); assert(js.includes("if(await partir())openCroises(j)"), "changer de grille ne perd rien");
  /* B57-03 et B57-14 */
  const oie = (ouv, cl) => new Function("curClasse", "classLessons", "classLessonsToDate", "today", "esc", fn("oieQuestion").replace(/const P=plan[^]*$/, "}") + ";return oieQuestion")(() => cl, () => [{ m: "maths", q: [["futur", ["a"], ""]] }], () => ouv, () => "j", (x) => x);
  const Rd = { n: 0, pick(L) { return L[this.n++ % L.length]; }, shuffle: (L) => L }, L1 = [{ m: "maths", q: [["un", ["a"], ""], ["deux", ["a"], ""]] }];
  for (const m of ["maths", "fr", "sci", "hg", "edhc"]) assert(["un", "deux"].includes(oie(L1, "CE1")(m, Rd).p), "leçon pas encore ouverte : " + m);
  assert.strictEqual(oie(L1, "CE1")("maths", Rd, new Set(["un"])).p, "deux", "pas deux fois la même question"); assert.strictEqual(oie([], "CM1")("maths", Rd).p, "futur", "jamais de partie vide");
  assert(!fn("oieBoard").includes(">M</text>") && js.includes("L=L||zdLecons()"), "pion ; Zézé Dash reste dans les leçons ouvertes");
  /* B57-02, B57-06, B57-09 */
  const A = new Function("curClasse", "AMI_MODES", "buildDefiQs", ["hashStr", "amiEmpreinte", "amiMemes", "amiClasse", "amiGraine", "defiShortCode", "parseDefiShortCode"].map((n) => { const i = js.indexOf("function " + n + "("); return js.slice(i, js.indexOf("\n", i)); }).join("\n") + ";return{amiEmpreinte,amiMemes,amiClasse,amiGraine,defiShortCode,parseDefiShortCode}")(() => "CE1", { MIX: 1, MATHS: 1, FR: 1, EVEIL: 1 }, (m, s, c) => [{ p: m + s + c }]);
  for (let i = 1; i < 3000; i++) { const g = A.amiGraine(i * 104729), c = A.defiShortCode("MIX", g, "CM2"); assert(/^CM2-MIX-[2-9A-HJ-NP-Z]{4}$/.test(c) && A.parseDefiShortCode(c).s === g, "code ambigu : " + c); }
  assert.deepStrictEqual(["MIX-4K0P", "MIX-4KOP", "CE1-FR-1A2B"].map((c) => { const p = A.parseDefiShortCode(c); return [p.s, p.c]; }), [[212569, "CM2"], [213433, "CM2"], [59699, "CE1"]], "les anciens codes donnent le même défi"); assert.strictEqual(A.parseDefiShortCode("CEPE-2026"), null);
  const D = { m: "MIX", s: 77, c: "CM2", sc: 5 }; assert.strictEqual(A.amiMemes({ ...D, h: A.amiEmpreinte("MIX", 77, "CM2") }), true); assert.strictEqual(A.amiMemes({ ...D, h: "-" }), false); assert.strictEqual(A.amiMemes(D), null, "ancien lien avec un score : on ne promet rien");
  assert(A.amiClasse("CM2").dur && A.amiClasse("CE1") === null, "avertissement de classe");
  assert(js.includes("duel=!r.defi.memes?") && !js.includes("Relève le même défi ici"), "pas de gagnant sur des questions différentes");
  /* B57-08, 10 à 13 : textes */
  for (const x of ["de 20 à 140", "Les mêmes 8 questions pour toute la famille", "trouvé${ok>1?'s':''} sans aide."]) assert(!js.includes(x), "ancien texte : " + x);
  assert(js.includes("note20>=14?'Bien joué, tu as une bonne note !'") && js.includes("const isCepe=/^(CEPE|ANNALE_|SUJET)/"), "phrase selon la mention, sujet partagé avec sa note");
});
test("140. critique 57 : les trois nouveaux jeux (code de transfert, leçons ouvertes d'abord, date ratée rejouée, étoiles d'une partie arrêtée, poids des images)", () => {
  const nu = (n) => { const m = sw.match(new RegExp("const " + n + "\\s*=\\s*\\[([\\s\\S]*?)\\];")); assert(m, n + " introuvable"); return [...m[1].matchAll(/"(\.\/[^"]+)"/g)].map((x) => x[1]); };
  const mo = (l) => l.reduce((n, u) => n + fs.statSync(path.join(ROOT, u)).size, 0) / 1e6;
  /* C2 · rien de ces deux jeux dans l'installation ni dans le pack ; plafonds de poids */
  const H = nu("HOME_IMG"), G = nu("GESTES_IMG"), C = nu("COFFRE_IMG");
  assert(![...H, ...nu("IMAGE_ASSETS"), ...nu("CORE_ASSETS")].some((u) => /images_(gestes|coffre)\//.test(u)), "images d'un jeu absent de certaines classes téléchargées d'office");
  assert(mo(H) < 5.26, "HOME_IMG dépasse 5,26 Mo à l'installation (5,2 + le cadeau du jour, 64 Ko, v476) : " + mo(H).toFixed(2)); assert(mo(G) < 1.3, "images_gestes : " + mo(G).toFixed(2) + " Mo"); assert(mo(C) < 0.7, "images_coffre : " + mo(C).toFixed(2) + " Mo");
  for (const [d, l] of [["images_gestes", G], ["images_coffre", C]]) assert(fs.readdirSync(path.join(ROOT, d)).filter((f) => /\.webp$/.test(f)).every((f) => l.includes(`./${d}/${f}`)), "image oubliée dans sw.js : " + d);
  {
    const ph = [...js.match(/const CDT_PH=\{([^\n]*)\};/)[1].matchAll(/([hg]_[a-z_]+):\[/g)].map((m) => m[1]);
    const re = new RegExp(sw.match(/const COFFRE_PHOTOS = IMAGE_ASSETS\.filter\(\(u\) => \/(.*)\/\.test\(u\)\);/)[1]);
    assert(ph.length === 10 && ph.every((n) => re.test("./images_hg/" + n + ".jpg") && sw.includes('"./images_hg/' + n + '.jpg"')), "photos du coffre gardées hors ligne : " + ph);
  }
  assert(sw.includes("event.data.type === 'CACHE_JEUX'") && sw.includes("jeuxUrls(event.data.jeux)") && js.split("jeux:c57eJeux()}").length === 3 && js.includes("{type:'CACHE_JEUX',jeux:J}"), "images des jeux gardées après l'activation et comptées");
  { const F = (S) => new Function("S", js.slice(js.indexOf("function c57eJeux(){"), js.indexOf("let c57eFait=")) + ";return c57eJeux()")(S).join(); assert(F({ profil: { classe: "CE1" } }) === "" && F({ profil: { classe: "CM1" } }) === "gestes" && F({ profil: { classe: "CM2" } }) === "gestes,coffre" && F({ profil: { classe: "CE1" }, enfants: [{ classe: "CM2" }] }) === "gestes,coffre" && F({}) === "", "images demandées selon les classes du téléphone"); }
  /* NJ-02, NJ-03 · leçons ouvertes d'abord, puis les plus proches */
  const L = (n) => js.split("\n").find((l) => l.startsWith("function " + n + "(")); let g = 5; const f = () => { g = (g * 16807) % 2147483647; return g / 2147483647; };
  const a = js.indexOf("const PDL_HASARD="), b = js.indexOf("function openPontLianes(){", a), c = js.indexOf("const GDM_HASARD="), d = js.indexOf("function openGestesMetier(){", c), e = js.indexOf("const CDT_HASARD="), z = js.indexOf("function openCoffreTemps(){", e);
  const M = new Function(L("zdMele") + L("r8") + L("nf") + js.slice(a, b) + js.slice(c, d) + js.slice(e, z) + ";return{pdlTous,pdlChoix,GDM_Q,GDM_F,GDM_M,gdmListe,gdmDeux,gdmTournee,gdmInfo,PDL_EX,PDL_MAT,gdmFleuve,CDT_D}")();
  const T = M.pdlTous("CM2", "hg"), ls = [...new Set(T.map((x) => x.l))], v = new Set([ls[0]]), rg = (l) => ls.indexOf(l), nv = T.filter((x) => v.has(x.l)).length; assert(nv > 0 && nv < 6, "cas de test");
  for (let r = 0; r < 100; r++) { const o = M.pdlChoix(T, v, [], [], f, rg); assert(o.length === 3 && new Set(o.map((x) => x.k)).size === 3 && o.filter((x) => v.has(x.l)).length === Math.min(3, nv) && Math.max(...o.map((x) => rg(x.l))) <= 6, "pont : la leçon ouverte d'abord, puis les plus proches"); }
  { const seen = new Set(); let F = []; for (let r = 0; r < 4; r++) { const o = M.pdlChoix(T, v, [], F, f, rg).map((x) => x.k); o.forEach((k) => seen.add(k)); F = F.concat(o); } assert(seen.size >= 5, "les parties varient dès la rentrée"); }
  for (const cl of ["CE2", "CM1", "CM2"]) for (const m of Object.keys(M.GDM_Q[cl])) { const Q = M.gdmListe(cl, m); if (Q.length < 3) continue; const l0 = Q[0].l, n0 = Q.filter((x) => x.l === l0).length; for (let r = 0; r < 20; r++) { const o = M.gdmDeux(Q, 2, new Set([l0]), [], [], f, () => 1); assert(o.length === 2 && o.filter((x) => x.l === l0).length === Math.min(2, n0), "gestes : leçon ouverte d'abord"); } for (const x of Q) assert(M.gdmInfo(x).includes(x.e), "l'information vient de l'explication"); }
  assert(M.gdmInfo({ q: "Et où ?", o: ["Le port d'Abidjan"], e: "Il est grand." }) === "Où ? Le port d'Abidjan. Il est grand.", "l'information donne la réponse si l'explication ne la dit pas");
  assert(js.includes("if(notee||(q.neuf&&!ok&&!essais))return;notee=true;") && js.includes("const joker=!ok&&!!ponts[np].neuf&&!ponts[np].jk;"), "leçon nouvelle : la première erreur ne compte pas");
  /* NJ-07 · une date ratée revient une seule fois, sans note */
  assert(js.includes("encore=aRevoir.shift()||null;if(encore)coffre();else resultat()") && js.includes("if(!guide&&!encore&&!essais){note(") && js.split("aRevoir.push(").length === 2, "date ratée rejouée avant le bilan");
  /* NJ-15 · s'arrêter ne rapporte jamais plus que finir */
  assert(js.split("g43Stars(bons,Math.max(1,prevu,reps.length),3,30,").length === 4 && !js.includes("g43Stars(bons,Math.max(1,reps.length),3,30,PDL"), "étoiles sur la partie entière");
  { const S = new Function("gameStarsLeft", L("g43Factor") + L("g43Stars") + ";return g43Stars")(() => 60); for (let ok = 0; ok <= 18; ok++) for (let fin = ok; fin <= 18; fin++) assert(S(ok, 18, 3, 30, 0.33) <= S(fin, 18, 3, 30, 0.33), "arrêter " + ok); }
  /* NJ-08, NJ-09, NJ-13, C3, C4 */
  assert(/\['ci',\/gestes du métier\|/.test(js) && js.includes("njGains('gestes')||") && js.includes("njGains('coffre')||") && !js.includes("les boss vaincus") && !js.includes("Que vient-il juste après"), "filtre, tuiles et textes");
  assert(M.CDT_D.find((x) => x[0] === 1904)[5] === "locomotive", "1904 : pas de train d'aujourd'hui");
  /* NJ-01, C1 · code de transfert : aller-retour, union, identifiants inconnus refusés, ancien code accepté */
  const i = js.indexOf("const NJ_CLES="), k = js.indexOf("try{ccApplyStored()}catch(e){}\nboot()", i); assert(i > 0 && k > i, "transfert introuvable");
  const tel = (LSo, base, long) => new Function("LS", "base", "ctx", "let c49Info=null;const kidKey=(x)=>x,g4Num=(v,m)=>{v=+v;return isFinite(v)?Math.max(0,Math.min(m,v)):0},render=()=>{},decodeUtf8B64=(x)=>JSON.parse(x.charAt(0)==='Z'?x.slice(1):x),c49Pack=(d)=>'Z'+JSON.stringify(d),encodeUtf8B64=(d)=>JSON.stringify(d);" + L("zdMele") + L("r8") + L("nf") + js.slice(a, b) + js.slice(c, d) + js.slice(e, z) + "let exportTransferCode=()=>base,importTransferCode=(x)=>decodeUtf8B64(x.slice(5));" + js.slice(i, k).replace("async function(){const d=await _im57.", "function(){const d=_im57.") + ";return{ex:()=>exportTransferCode(),im:(x)=>importTransferCode(x),info:()=>c49Info}")({ get: (x) => LSo[x], set: (x, y) => { LSo[x] = y; } }, base, long);
  const plein = { "cap6:gestesBadges": ["pecheur", "coton"], "cap6:coffreObjets": ["d1960", "d1893"], "cap6:coffreRevoir": ["d1912"], "cap6:pontRevoir": [T[0].k], "cap6:gestesRevoir": ["CM2-pecheur1"], "cap6:coffreGuide": 1 };
  for (const base of ['CAP6-{"p":1}', 'CAP6-Z{"p":1}']) { const code = tel({ ...plein }, base).ex(); assert(code.startsWith(base.slice(0, 6)) && code !== base, "même forme de code");
    const ici = { "cap6:gestesBadges": ["cacao"], "cap6:coffreObjets": ["d1960", "d1999"] }; tel(ici, "").im(code); assert(ici["cap6:gestesBadges"].join() === "cacao,pecheur,coton" && ici["cap6:coffreObjets"].join() === "d1960,d1999,d1893" && ici["cap6:coffreRevoir"][0] === "d1912" && ici["cap6:pontRevoir"][0] === T[0].k && ici["cap6:gestesRevoir"][0] === "CM2-pecheur1" && ici["cap6:coffreGuide"] === 1 && !ici["cap6:pontGuide"], "tout arrive, rien n'est effacé"); }
  { const ici = { "cap6:gestesBadges": ["cacao"] }; tel(ici, "").im('CAP6-{"p":1}'); tel(ici, "").im('CAP6-{"nj":{"b":"pirate <b> pecheur","o":"d1 d1960 x","g":99,"pr":5}}'); assert(ici["cap6:gestesBadges"].join() === "cacao,pecheur" && ici["cap6:coffreObjets"].join() === "d1960" && !ici["cap6:pontRevoir"], "ancien code accepté, identifiants inconnus refusés"); }
  { const t = tel({ ...plein }, "CAP6-" + JSON.stringify({ x: "a".repeat(59980) })); assert(t.ex().length < 60000 && t.info() && t.info().reduit, "code plein : on le dit"); }
});
test("141. Rédaction (critique 57) : l’incise d’un dialogue garde sa minuscule, « les pousse-pousse » et « Les Baoulé » sont justes, « il se vante » aussi, un portrait plein d’actions est reconnu (v447)", () => {
  const seg = (a, b, n = 0) => { const i = js.indexOf(a), k = js.indexOf(b, i); assert(i > 0 && k > i, "bloc introuvable : " + a); return js.slice(i, k + n); };
  const G = seg('const G5_MOTS="', "\n"), D1 = seg("d1Words=function(){", "return (_d1W={set,fold})};", "return (_d1W={set,fold})};".length);
  const M = new Function("rdInfoOk", "let _d1W=null,d1Words;" + seg("function d1Fold(", "\n") + "\n" + G + "\n" + D1 + "\n" + seg("/* ── v439 · orthographe des rédactions ── */", "/* ── fin v439 orthographe ── */") + "\n" + seg("function redacGenreCheck(", "function redacInspect(") + "\n" + seg("/* ── v447-c57d ──", "/* ── fin v447-c57d ── */") + "\nreturn{rdMinusc,rdPluFaux,rdOrtho,portrait:t=>redacGenreCheck('portrait d’une personne en action',t).ok}")(() => false);
  /* 1 · la minuscule est obligatoire dans l'incise d'une réplique ; ailleurs, c'est toujours un oubli */
  for (const t of ["— Maman, l'eau est coupée ! ai-je crié.", "- C'est mon tour ! disait une dame.", "— Où vas-tu ? m'a-t-il demandé.", "— Je pars… dit maman.", "— Je pars... murmura-t-elle.", "— Oui ! ont-ils tous répondu."]) assert.deepStrictEqual(M.rdMinusc(t), [], t);
  for (const t of ["— Viens ! il est parti.", "— Viens. dit Ali.", "Il pleut. ensuite, on rentre.", "Quelle fête ! disait la foule.", "— Viens ! explique-moi tout.", "— Viens ! demande à papa."]) assert.strictEqual(M.rdMinusc(t).length, 1, t);
  /* 2 · pluriel : noms composés et noms de peuples */
  const plu = (t) => { const m = /(les|des|ces) ([A-Za-zÀ-ÿ]+)/i.exec(t); return M.rdPluFaux(t, m); };
  for (const t of ["Les pousse-pousse grincent", "Les grand-mères rient", "Les demi-finales", "les woro-woro", "des tam-tam", "les porte-monnaie", "des haut-parleurs", "les nouveau-nés", "Les Baoulé dansent", "Les Bété", "des Sénoufo", "Les Kouamé"]) assert.strictEqual(plu(t), false, "fausse faute : " + t);
  for (const t of ["les enfant jouent", "Les enfant", "les grand-mère", "les demi-finale", "les petit-enfants", "des arc-en-ciel", "ces enfant-là", "Les Enfant", "Les Ivoirien"]) assert.strictEqual(plu(t), true, "faute oubliée : " + t);
  assert(js.includes("plu.filter(m=>rdPluFaux(' '+txt+' ',m))") && js.includes("const minApresPt=rdMinusc(txt);"), "le correcteur utilise ces règles");
  /* 3 · mots justes */
  const F = (t) => M.rdOrtho(t).f.map((x) => x.join("=")).join(" ");
  for (const t of ["Il se vante d'être fort.", "Je suis sure de gagner.", "Il est surement parti.", "Les sacs sont pêle-mêle.", "Surement, il viendra."]) assert.strictEqual(F(t), "", t);
  for (const t of ["Le sac est sure la table.", "Une vante de riz.", "Ils sont en vante.", "Il fait surment chaud."]) assert(F(t) !== "", "faute oubliée : " + t);
  /* D57-04 · la suggestion : d'abord le mot qui ne change que par un accent ou une cédille ; un nom propre en début de phrase reste sans alerte */
  for (const [m, j] of [["recu", "reçu"], ["macon", "maçon"], ["achette", "achète"], ["sante", "santé"], ["apelait", "appelait"]]) assert.strictEqual(F("il voit " + m + " ici"), m + "=" + j, m);
  assert.strictEqual(F("Macon est venu."), "");
  /* 4 · portrait */
  const P = "Elle est petite, avec un visage rond. ";
  for (const t of ["Le matin, elle nous salue un par un.", "Il explique doucement la leçon.", "Tantie Rose soigne les malades.", "Elle marche entre les tables."]) assert(M.portrait(P + t), "action pas vue : " + t);
  for (const t of ["Elle a une voix grave.", "Je raconte tout à ma mère. J'explique la leçon à papa.", "Elle porte un pagne et elle habite ici."]) assert(!M.portrait(P + t), "pas une action de la personne : " + t);
  assert(!M.portrait("Il explique la leçon et il corrige les cahiers."), "sans description, le conseil reste");
  /* 5 · mots mélangés : 0 même avec beaucoup de verbes ; jamais pour un texte maladroit, écrit au son ou coupé à chaque ligne */
  const junk = new Function(seg("function g3Words(", "{const _sr=submitRedac") + ";return g3RedacJunk")();
  assert(js.includes("return g3Melange(t)&&g3Melange(g3Lu(t))?DES:''"), "g3Melange sur tous les textes");
  const bon = "Trop regarder la tablette est dangereux pour les enfants. D'abord, la lumière de l'écran fatigue les yeux et donne mal à la tête. Ensuite, l'enfant qui joue la nuit dort mal et il somnole en classe. Ses notes baissent. De plus, il ne parle plus avec sa famille et il ne fait plus de sport, donc il grossit. Je conseille de ne pas dépasser une heure par jour et de ranger l'appareil avant de dormir.";
  assert(/bon ordre/.test(junk("cela mal peut tablette faire passes te Mon du tu ta sur ami cher de et trop temps. longtemps donne yeux l'écran et D'abord regarder mal tête fatigue la à les. Ensuite fatigué tu classe joues tard le matin soir en tu le dors tu et es si. tes Tu ni tes leçons baissent temps alors faire le devoirs de plus n'as d'apprendre notes tes. tu avec ne plus En joues camarades les plus dehors. Je week-end le une te de conseille jouer seulement heure. plus Ta importantes santé sont école et ton.")), "mots mélangés acceptés");
  let g = 5, n = 0; const f = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let r = 0; r < 60; r++) { const W = bon.replace(/[.,]/g, "").split(" "); for (let a = W.length - 1; a > 0; a--) { const b = Math.floor(f() * (a + 1)); [W[a], W[b]] = [W[b], W[a]]; } if (junk(W.map((x, k) => (k % 9 === 8 ? x + "." : x)).join(" "))) n++; }
  assert(n >= 36, "mots mélangés le plus souvent vus : " + n + " sur 60");
  for (const t of [bon, bon.split(" ").map((x, k) => x + (k % 5 === 4 ? "\n" : " ")).join(""), "Mon ami, tu jou tro avec ta tablet. Sa fatig tes yeu et tu vas avoir mal a la tete. Tu ne dor plu bien la nuit. Tu ne fé plu tes devoir et ta note a baisé. Tu ne jou plu avec nou dehor. Il fo arreté un peu et faire autre chose.",
    "Ses la fete a lecole. Les enfants son dans la cour mes il ne joue pas. Le directeur a di sa va comencé. Ces un grand jour. Maman ma donné un pagne et papa ma di bravo. Le maitre est la. Il a ce micro la. On a dansé et on a mangé. Ses la fin, on est contan.",
    /* « avec de la sauce », « dans de grandes bassines », « sur de la braise » sont du français courant */
    "Pour faire le foutou il faut. Des bananes et du manioc on met dans de grandes marmites avec de l'eau. Et du sel on pile avec de l'huile on cuit sur de la braise. On mange avec de la sauce graine ou avec de la sauce arachide avec de bons amis.",
    "Règlement de la classe. 1. Chaque élève arrive à l'heure. 2. On lève le doigt avant de parler. 3. Il est interdit de se battre. 4. Chacun garde sa place propre. 5. Les devoirs sont faits à la maison. 6. On respecte le maître et les autres."]) assert.strictEqual(junk(t), "", "bon texte mis à 0 : " + t.slice(0, 60));
});
test("142. Marché du jour : au CE1, CE2 et CM1, seule la première partie du jour rapporte des étoiles, hors de la limite de 60 ; au CM2, rien ne change (v448)", () => {
  const ligne = (a) => { const i = js.indexOf(a); assert(i >= 0, "introuvable : " + a); return js.slice(i, js.indexOf("\n", i)); };
  const bloc = js.slice(js.indexOf("function mzUne(){"), js.indexOf("function openMarcheUnique(){"));
  const plafond = (() => { const i = js.indexOf("{const GAME_L={DUEL_2J:1"); const k = js.indexOf("return _sp.call(this,c,id,doc)}}", i); return js.slice(i, k + "return _sp.call(this,c,id,doc)}}".length); })();
  /* les vraies règles de l'application : limite de 60, calcul des étoiles, enregistrement */
  const jour = (cl) => new Function("cl", "let jour='2027-01-11';const window={__gStarsShown:Date.now()},toast=()=>{},setTimeout=()=>{},today=()=>jour,curClasse=()=>cl,S={entr:[]},Store={put(c,id,doc){S.entr=S.entr.filter(e=>e.id!==id).concat({...doc,id})}};"
    + plafond + "\n" + [ligne("function gameStarsLeft("), ligne("function g43Factor("), ligne("function g43Stars("), ligne("function v348StarsMsg(")].join("\n") + "\n" + bloc
    + "\nlet n=0,chrono=false,servis=0,reps=[],etoiles=0;" + ligne(" const gains=()=>{if(mzUne())") + "\nreturn{S,left:gameStarsLeft,msg:mzMsg,demain:()=>{jour='2027-01-12'},"
    + "marche(ch,bons,total){chrono=ch;servis=bons;reps=Array(total);etoiles=bons*2;const got=gains();const id='m'+(++n);Store.put('entrainements',id,{date:jour,lecon:'JEU_MARCHE',game:1,xp:got});return[got,S.entr.find(e=>e.id===id).xp]},"
    + "force(xp){const id='f'+(++n);Store.put('entrainements',id,{date:jour,lecon:'JEU_MARCHE',game:1,xp});return S.entr.find(e=>e.id===id).xp},"
    + "autre(xp){const id='a'+(++n);Store.put('entrainements',id,{date:jour,lecon:'JEU_CONJ',game:1,xp});return S.entr.find(e=>e.id===id).xp}}")(cl);
  for (const cl of ["CE1", "CE2", "CM1"]) {
    let J = jour(cl);
    assert.deepStrictEqual(J.marche(false, 5, 5), [10, 10], cl + " : première partie payée");
    for (let k = 0; k < 8; k++) assert.deepStrictEqual(J.marche(k % 2 === 1, 5, 5), [0, 0], cl + " : partie rejouée ou défi 60 s payés");
    assert.strictEqual(J.force(10), 0, cl + " : l'enregistrement refuse aussi un deuxième paiement");
    assert(/déjà gagnées aujourd’hui/.test(J.msg(0)), "message honnête");
    /* la partie payée ne prend rien aux autres jeux, qui gardent leur limite de 60 */
    assert.strictEqual(J.left(), 60); assert.strictEqual(J.autre(50), 50); assert.strictEqual(J.autre(50), 10); assert.strictEqual(J.autre(5), 0);
    J.demain(); assert.deepStrictEqual(J.marche(false, 5, 5), [10, 10], cl + " : le lendemain, payée de nouveau");
    /* limite de 60 déjà atteinte : la première partie est payée quand même, en partie normale ou en défi */
    for (const ch of [false, true]) { J = jour(cl); J.autre(60); assert.strictEqual(J.left(), 0); assert.deepStrictEqual(J.marche(ch, 10, 10), [10, 10], cl + " : hors de la limite"); assert.deepStrictEqual(J.marche(ch, 10, 10), [0, 0]); }
    /* une partie sans étoile n'use pas la partie payée */
    J = jour(cl); assert.deepStrictEqual(J.marche(false, 0, 5), [0, 0]); assert(/il faut plus de bonnes réponses/.test(J.msg(0))); assert.deepStrictEqual(J.marche(false, 4, 5), [8, 8]);
  }
  const J = jour("CM2"); let s = 0; for (let k = 0; k < 9; k++) s += J.marche(false, 5, 5)[1];
  assert.strictEqual(s, 60, "CM2 : chaque partie paie, dans la limite de 60"); assert.strictEqual(J.left(), 0);
});
test("143. Marché du jour : un code de transfert avec d'autres parties des mêmes jours passés n'enlève aucune étoile (v448)", () => {
  const ligne = (a) => { const i = js.indexOf(a); assert(i >= 0, "introuvable : " + a); return js.slice(i, js.indexOf("\n", i)); };
  const bloc = js.slice(js.indexOf("function mzUne(){"), js.indexOf("function openMarcheUnique(){"));
  const cap = (() => { const f = "return _sp.call(this,c,id,doc)}}", i = js.indexOf("{const GAME_L={DUEL_2J:1"); return js.slice(i, js.indexOf(f, i) + f.length); })();
  /* la vraie fonction d'import, jouée sans attente */
  const imp = (() => { const i = js.indexOf("async function importTransferCode(raw){"); return js.slice(i, js.indexOf("\nfunction transfertCard(", i)).replace(/\basync /g, "").replace(/\bawait /g, ""); })();
  const tel = (cl) => new Function("cl", "const window={__gStarsShown:Date.now()},toast=()=>{},setTimeout=()=>{},today=()=>'2027-01-11',curClasse=()=>cl,render=()=>{},g4Expand=d=>d,cleanImported=x=>({...x}),S={entr:[]},Store={put(c,id,doc){if(c==='entrainements')S.entr=S.entr.filter(e=>e.id!==id).concat({...doc,id})}};"
    + cap + "\n" + [ligne("function encodeUtf8B64("), ligne("function decodeUtf8B64("), ligne("function trUnReps("), ligne("function gameStarsLeft("), ligne("function g43Factor("), ligne("function g43Stars("), ligne("function v348StarsMsg(")].join("\n") + "\n" + bloc + "\n" + imp
    + "\nreturn{S,pose:(id,doc)=>{S.entr.push({...doc,id})},recoit:e=>importTransferCode('CAP6-'+encodeUtf8B64({v:1,e})),total:()=>S.entr.reduce((a,e)=>a+e.xp,0)}")(cl);
  const P = (date, xp, ts) => ({ date, lecon: "JEU_MARCHE", score: 5, total: 5, xp, ts });
  for (const cl of ["CE1", "CE2", "CM1", "CM2"]) {
    const T = tel(cl), J = ["2027-01-04", "2027-01-05", "2027-01-07"];
    J.forEach((d, i) => T.pose(d + "-jeu_marche-a", { ...P(d, 9, i + 1), game: 1 }));
    T.recoit(J.flatMap((d, i) => [P(d, 10, 100 + i), P(d, 8, 200 + i)]));
    assert.strictEqual(T.S.entr.length, 9, cl + " : toutes les parties sont là");
    assert.strictEqual(T.total(), 27 + 54, cl + " : aucune étoile ne disparaît");
    assert(T.S.entr.every((e) => e.xp > 0 && !e.xpCap), cl + " : aucune partie passée remise à 0");
  }
  /* pour le jour même, la règle reste : une seule partie payée */
  const T = tel("CE1"); T.pose("a", { ...P("2027-01-11", 10, 1), game: 1 }); T.recoit([P("2027-01-11", 10, 2)]);
  assert.strictEqual(T.total(), 10, "le jour même : une seule partie payée");
});
test("144. Transfert : les codes de deux téléphones s'ajoutent, aucune séance n'en remplace une autre (v449)", () => {
  const ligne = (a) => { const i = js.indexOf(a); assert(i >= 0, "introuvable : " + a); return js.slice(i, js.indexOf("\n", i)); };
  const imp = (() => { const i = js.indexOf("async function importTransferCode(raw){"); return js.slice(i, js.indexOf("\nfunction transfertCard(", i)).replace(/\basync /g, "").replace(/\bawait /g, ""); })();
  const tel = () => new Function("const render=()=>{},g4Expand=d=>d,cleanImported=x=>({...x}),uiConfirm=()=>true,g6de=x=>x,onbMaj=x=>x,S={entr:[],jours:[],profil:{prenom:'Awa'}},K={entrainements:'entr',jours:'jours'},Store={put(c,id,doc){if(K[c])S[K[c]]=S[K[c]].filter(e=>e.id!==id).concat({...doc,id})}};"
    + [ligne("function encodeUtf8B64("), ligne("function decodeUtf8B64("), ligne("function trUnReps(")].join("\n") + "\n" + imp
    + "\nreturn{S,recoit:o=>importTransferCode('CAP6-'+encodeUtf8B64({v:1,...o})),xp:()=>S.entr.reduce((a,e)=>a+e.xp,0)}")();
  const D = ["2027-01-04", "2027-01-05", "2027-01-07"];
  const L = (lecon, xp, ts) => D.map((date, i) => ({ date, lecon, score: 5, total: 5, xp, ts: ts ? ts + i : 0 }));
  const A = { p: { prenom: "Awa" }, e: [...L("M1", 10, 1000), ...L("F1", 7, 0)], j: [{ date: D[0], fini: true, xp: 40 }, { date: D[1], fini: true, xp: 20 }], s: { xp: 50, best: 6, cur: 0 } };
  const B = { p: { prenom: "Awa" }, e: [...L("M2", 6, 2000), ...L("F2", 5, 0)], j: [{ date: D[0], fini: false, xp: 0 }, { date: D[1], fini: true, xp: 35 }], s: { xp: 30, best: 9, cur: 0 } };
  for (const ordre of [[A, B], [B, A], [A, B, A, B]]) {
    const T = tel(); ordre.forEach((c) => T.recoit(c));
    assert.strictEqual(T.S.entr.length, 12, "les séances des deux téléphones sont là, une seule fois");
    assert.strictEqual(T.xp(), 3 * (10 + 7 + 6 + 5), "aucune étoile perdue ni comptée deux fois");
    assert.deepStrictEqual(T.S.jours.map((x) => [x.date, x.fini, x.xp]).sort(), [[D[0], true, 40], [D[1], true, 35]], "la séance du jour terminée, avec le plus d'étoiles, est gardée");
    assert.deepStrictEqual([T.S.profil.trReport.xp, T.S.profil.trReport.best], [50, 9], "le meilleur report");
  }
  /* deux séances identiques et sans heure dans le même code restent deux séances */
  let T = tel(); const deux = { e: [L("M1", 10, 0)[0], L("M1", 10, 0)[0]] }; T.recoit(deux); T.recoit(deux); assert.strictEqual(T.S.entr.length, 2);
  /* séances déjà reçues avec une version d'avant (rangées -tr-0, -tr-1…) : le même code ne les ajoute pas une deuxième fois */
  T = tel(); T.S.entr = A.e.map((x, i) => ({ ...x, id: x.date + "-tr-" + i })); T.recoit(A); assert.strictEqual(T.S.entr.length, 6); T.recoit(B); assert.strictEqual(T.S.entr.length, 12);
  /* v453 : le code d'un autre enfant va dans le profil de cet enfant (test 150) */
});
test("149. Épreuves : chaque épreuve en pause a sa place, une autre épreuve ne l'efface pas (v453)", () => {
  const i = js.indexOf("const EX_CLE="), j = js.indexOf("\nfunction saveDraft()", i); assert(i > 0 && j > i);
  const essai = (KID, M) => { const localStorage = { get length() { return M.size; }, key: (n) => [...M.keys()][n] };
    const LS = { get: (k) => (M.has(k) ? JSON.parse(M.get(k)) : null), set: (k, v) => { M.set(k, JSON.stringify(v)); return true; }, del: (k) => M.delete(k) };
    return new Function("KID", "LS", "localStorage", "const kidKey=k=>KID?k+'@'+KID:k;" + js.slice(i, j) + ";return{exGarde,exOte,exBrouillons}")(KID, LS, localStorage); };
  const M = new Map(), Q = (lecon, n, start) => ({ lecon, start, qs: [1, 2, 3], res: Array(n).fill(1) }), L = (e) => e.exBrouillons().map((d) => d.lecon + d.res.length);
  M.set("cap6:draft:cepe", JSON.stringify(Q("VIEUX", 1, 1)));
  const A = essai("", M), B = essai("e1", M), un = Q("EDHC", 2, 3), deux = Q("EVEIL", 1, 2);
  A.exGarde(un); A.exGarde(deux); B.exGarde(Q("FRERE", 1, 9)); un.res.push(1); un.qs.push(4); A.exGarde(un);
  assert.deepStrictEqual(L(A), ["EDHC3", "EVEIL1", "VIEUX1"], "les trois épreuves sont gardées, la plus récente d'abord");
  assert.deepStrictEqual(L(B), ["FRERE1"], "un autre enfant ne voit que les siennes"); assert(!M.has("cap6:draft:cepe"));
  A.exOte(un.dk); assert.deepStrictEqual(L(A), ["EVEIL1", "VIEUX1"], "finir une épreuve n'enlève qu'elle");
  assert(!js.includes("kidKey('cap6:draft:cepe')"), "plus aucune place commune"); assert(js.includes("exOte(r.dk)") && js.includes("S.result.dk=Q.dk"));
});
test("150. Transfert : rien du téléphone n'est perdu, deux enfants ne sont jamais mélangés (v453)", () => {
  const ligne = (a) => { const i = js.indexOf(a); assert(i >= 0, "introuvable : " + a); return js.slice(i, js.indexOf("\n", i)); };
  const imp = (() => { const i = js.indexOf("async function importTransferCode(raw){"); return js.slice(i, js.indexOf("\nfunction transfertCard(", i)).replace(/\basync /g, "").replace(/\bawait /g, ""); })();
  const tel = (prenom, classe) => new Function("prenom", "classe", "const G=new Map(),KID='',Q=[],render=()=>{},applyWorld=()=>{},g4Expand=d=>d,cleanImported=x=>({...x}),cleanAvatarImport=x=>({...x}),zezeHugKey=()=>'h',uiConfirm=m=>{Q.push(m);return true},g6de=x=>x,onbMaj=x=>x,LS={get:k=>G.get(k),set:(k,v)=>{G.set(k,v);return true},del:k=>G.delete(k)},kidSwitch=id=>{throw new Error('vers '+id)},S={entr:[],jours:[],enfants:[],avatar:{},profil:{prenom,classe},mainProfil:{prenom}},K={entrainements:'entr',jours:'jours'},Store={put(c,id,doc){if(K[c])S[K[c]]=S[K[c]].filter(e=>e.id!==id).concat({...doc,id})}};"
    + [ligne("function encodeUtf8B64("), ligne("function decodeUtf8B64("), ligne("function trUnReps(")].join("\n") + "\n" + imp
    + "\nreturn{S,G,Q,trRecomp,trJourMieux,recoit:o=>importTransferCode('CAP6-'+encodeUtf8B64({v:1,...o}))}")(prenom, classe);
  const E = { date: "2027-01-04", lecon: "M1", score: 5, total: 5, xp: 10, ts: 5 }, code = { p: { prenom: "Awa", classe: "CM1", ecole: "EPP" }, a: { bg: "b2", achats: ["b2"] }, e: [E], h: { total: 5, today: 1, date: "2027-01-04" } };
  /* même enfant, téléphone déjà utilisé */
  let T = tel("Awa", "CM2"); T.S.entr = [{ ...E, id: "x", ts: 9 }]; T.S.avatar = { bg: "b1", achats: ["b1"] }; T.G.set("h", { total: 30, today: 0, date: "2027-01-02" }); T.recoit(code);
  assert.deepStrictEqual([T.S.profil.classe, T.S.profil.ecole, T.S.avatar.bg, T.S.avatar.achats, T.G.get("h").total, T.S.entr.length], ["CM2", "EPP", "b1", ["b1", "b2"], 30, 2]);
  /* téléphone neuf : tout arrive */
  T = tel("Awa", "CE1"); T.recoit(code); assert.deepStrictEqual([T.S.profil.classe, T.S.avatar.bg, T.S.avatar.achats, T.G.get("h").total], ["CM1", "b2", ["b2"], 5]);
  /* récompenses réunies ; une demande déjà traitée ne revient pas en attente */
  const d = (id, statut) => ({ id, statut }), r = T.trRecomp({ list: [{ id: "a", cout: 1 }], demandes: [d("1", "accordee"), d("2", "demande"), d("3", "refusee")] }, { list: [{ id: "a", cout: 9 }, { id: "b" }], demandes: [d("1", "demande"), d("2", "accordee"), d("3", "demande"), d("4", "demande")] });
  assert.deepStrictEqual(r.list, [{ id: "a", cout: 1 }, { id: "b" }]); assert.deepStrictEqual(r.demandes.map((x) => x.statut), ["accordee", "accordee", "refusee", "demande"]);
  /* C3 : à égalité d'étoiles, la séance complète n'est pas remplacée par son résumé */
  const J = (xp, q) => ({ fini: true, xp, reponses: [{ q }] });
  assert.strictEqual(T.trJourMieux(J(10, "q"), J(10, "")), true); assert.strictEqual(T.trJourMieux(J(10, ""), J(10, "q")), false); assert.strictEqual(T.trJourMieux(J(10, "q"), J(20, "")), false);
  /* C4 : autre enfant → son propre profil ; celui du téléphone ne bouge pas */
  T = tel("Awa", "CM2"); T.S.entr = [{ ...E, id: "x" }]; const avant = JSON.stringify([T.S.profil, T.S.entr, T.S.jours, T.S.avatar]);
  assert.throws(() => T.recoit({ ...code, p: { prenom: "Koffi", classe: "CE2" } }), /vers e/); assert.strictEqual(JSON.stringify([T.S.profil, T.S.entr, T.S.jours, T.S.avatar]), avant);
  assert.deepStrictEqual([T.S.enfants[0].prenom, T.S.enfants[0].classe, T.G.get("cap6:trAttente").id === T.S.enfants[0].id, T.Q.length], ["Koffi", "CE2", true, 1]);
  assert(/prenom:info\.prenom,trReport:null/.test(js), "les étoiles d'avant le code ne passent pas à l'autre enfant");
});
test("151. Sujet sur feuille, tournoi, ateliers : ce qui est écrit est gardé (v453)", () => {
  const corps = (n) => { const i = js.indexOf("function " + n + "("); assert(i > 0, n); return js.slice(i, js.indexOf("\nfunction ", i + 20)); };
  const so = corps("openSujetOfficiel"); assert(so.includes("ov.addEventListener('input',garder)") && so.includes("ov.addEventListener('change',garder)") && /const close=async\(\)=>\{garder\(\)/.test(so)); assert(/saved=true;brEcrit\(BR,\{\}\);saveBtn/.test(so), "effacé une fois la note enregistrée");
  const to = corps("openTournoi"); assert(/playState\.i\+\+;garder\(\)/.test(to) && to.includes("Reprendre ma partie") && /done=true;brEcrit\('tour',\{\}\)/.test(to));
  for (const [n, k] of [["openDicteeParlante", "atl:dictee"], ["openInvente", "atl:invente"], ["openExplique", "atl:explique"]]) { const c = corps(n); assert(c.includes("brLit('" + k + "')") && c.includes("brEcrit('" + k + "'"), n); }
});
/* v450 · le vrai service worker (install + fetch), avec un réseau et des caches simulés */
async function essaiMaj(nom, sert) {
  const V = +sw.match(/cap6-offline-v(\d+)/)[1], src = sw.replace(/setTimeout\(r, 1500\)/g, "r()"), ex = {}, C = new Map(), appels = [], place = { n: 99 };
  const cle = (u) => new URL(u.url || u, "https://x.app/").href;
  const ouvre = (n) => { if (!C.has(n)) C.set(n, new Map()); const m = C.get(n); return { put: async (u, r) => { const x = await r.text(); if (/app\.js/.test(cle(u)) && !m.has(cle(u)) && [...C.values()].flatMap((q) => [...q.keys()]).filter((q) => /app\.js/.test(q)).length >= place.n) throw new Error('QuotaExceededError'); m.set(cle(u), x); }, match: async (u) => (m.has(cle(u)) ? new Response(m.get(cle(u))) : undefined), addAll: async () => {}, keys: async () => [...m.keys()].map((url) => ({ url })), delete: async (u) => m.delete(cle(u)) }; };
  const caches = { open: async (n) => ouvre(n), keys: async () => [...C.keys()], delete: async (n) => C.delete(n), match: async (u) => { for (const m of C.values()) if (m.has(cle(u))) return new Response(m.get(cle(u))); } };
  const http = new Map(), bonne = (u, v) => (/index\.html/.test(u) ? `<script src="./app.js?v=${v}"></script><script src="./boot.js?v=${v}"></script>` : /(app|boot)\.js/.test(u) ? `/*cap6 v${v}*/code ${v}` : "media");
  let essais = {}, avantApp = async () => {};
  let coupe = false;
  const reseau = async (r) => { if (coupe) throw new Error("pas d'Internet"); if (r.cache === "only-if-cached") return http.has(cle(r)) ? new Response(http.get(cle(r))) : new Response("", { status: 504 }); const u = cle(r), f = (u.match(/index\.html|app\.js|boot\.js/) || [""])[0]; if (f) { essais[f] = (essais[f] || 0) + 1; appels.push(f + ":" + (r.cache || "")); } if (f === "app.js") await avantApp(); const x = f ? sert(f, essais[f], V, bonne) : "media"; return new Response(x === undefined ? bonne(u, V) : x); };
  class Req { constructor(u, o) { this.url = cle(u); this.cache = (o || {}).cache || "default"; this.method = "GET"; this.mode = "no-cors"; this.headers = new Headers(); } }
  const self = { addEventListener: (n, f) => { ex[n] = f; }, location: { href: "https://x.app/sw.js", origin: "https://x.app" }, skipWaiting: async () => { self.saute = 1; }, clients: { claim: async () => {} }, registration: {} };
  new Function("self", "caches", "fetch", "Request", src)(self, caches, reseau, Req);
  const vieux = "cap6-offline-v" + (V - 1); for (const f of ["index.html", "app.js?v=" + (V - 1), "boot.js?v=" + (V - 1)]) await ouvre(vieux).put("./" + f, new Response("ancien complet"));
  const installe = async () => { essais = {}; let p; ex.install({ waitUntil: (x) => { p = x; } }); try { await p; return true; } catch (e) { return false; } };
  const garde = (f) => (C.get("cap6-offline-v" + V) || new Map()).get("https://x.app/" + f);
  const demande = async (f) => { let p; ex.fetch({ request: new Req("./" + f), respondWith: (x) => { p = x; }, waitUntil() {} }); const t = await (await p).text(); await new Promise((r) => setTimeout(r, 5)); return t; };
  /* ouverture de l'application : la version de la page montrée */
  const navigue = async (net) => { let p; const r = new Req("./index.html"); r.mode = "navigate"; http.page = net; ex.fetch({ request: r, respondWith: (x) => { p = x; }, waitUntil() {} }); const t = await (await p).text(); return +(/app\.js\?v=(\d+)/.exec(t) || [])[1]; };
  const page = async (u) => { let p; const r = new Req("./" + u); r.mode = "navigate"; ex.fetch({ request: r, respondWith: (x) => { p = x; }, waitUntil() {} }); return (await p).text(); };
  return { page, coupe: () => { coupe = true; }, pendant: (f) => { avantApp = f; }, C, ouvre, place, http, navigue, cle, V, bonne, installe, garde, demande, appels, self, vieuxComplet: () => (C.get(vieux) || new Map()).size === 3 };
}
async function testsMaj() {
  let suivante = 0;
  let T = await essaiMaj("normal", () => undefined);
  assert.strictEqual(await T.installe(), true, "cas normal : installé du premier coup");
  assert.deepStrictEqual(T.appels.slice().sort(), ["app.js:default", "boot.js:default", "index.html:reload"], "cas normal : chaque fichier demandé une seule fois");
  const complet = (t) => { for (const f of ["index.html", "", "app.js?v=" + t.V, "boot.js?v=" + t.V]) assert(t.garde(f) && t.garde(f).includes(String(t.V)) && !t.garde(f).includes(String(t.V - 1)), "gardé dans la bonne version : " + (f || "./")); assert(t.self.saute); };
  complet(T);
  for (const f of ["index.html", "app.js", "boot.js"]) {
    /* ancien fichier une seule fois : le deuxième essai, sans la copie du navigateur, donne le bon */
    T = await essaiMaj(f, (g, n, V, b) => (g === f && n === 1 ? b(f, V - 1) : undefined));
    assert.strictEqual(await T.installe(), true, f + " ancien une fois : installé au deuxième essai"); complet(T); assert.strictEqual(T.appels.filter((a) => a.startsWith(f)).pop(), f + ":reload");
    /* ancien, illisible ou absent deux fois : rien ne change, puis l'ouverture suivante réussit */
    for (const mauvais of [(V, b) => b(f, V - 1), () => "", () => "code sans version"]) {
      let panne = true; T = await essaiMaj(f, (g, n, V, b) => (g === f && panne ? mauvais(V, b) : undefined));
      assert.strictEqual(await T.installe(), false, f + " : l'installation doit échouer"); assert(!T.self.saute, "la nouvelle version ne prend pas la main"); assert(T.vieuxComplet(), "l'ancienne version reste complète");
      assert.strictEqual(T.appels.filter((a) => a.startsWith(f)).length, 2, "deux essais seulement");
      panne = false; assert.strictEqual(await T.installe(), true, f + " : la prochaine ouverture réussit"); complet(T);
    }
  }
  /* page ouverte pendant la mise en ligne : l'ancien code reçu n'est jamais gardé */
  let panne = true; T = await essaiMaj("fetch", (g, n, V, b) => (panne ? b(g, V - 1) : undefined)); const a = "app.js?v=" + T.V;
  assert((await T.demande(a)).includes(String(T.V - 1)), "l'application s'ouvre quand même"); assert.strictEqual(T.garde(a), undefined, "l'ancien code n'est pas gardé");
  panne = false; assert((await T.demande(a)).includes("v" + T.V)); assert(T.garde(a).includes("v" + T.V), "le bon code est gardé");
  /* 160 · critique 58 C5 : téléphone presque plein, la place d'un seul app.js en plus de l'ancien */
  T = await essaiMaj("place", (g, n, V, b) => (g === "app.js" && suivante ? b(g, V + 1) : undefined)); const avant = "cap6-offline-v" + (T.V - 1), app = "./app.js?v=" + T.V, noms = (k) => [...T.C.get(k).keys()].filter((u) => /app\.js|boot\.js/.test(u)).length;
  T.place.n = 3; await T.ouvre(avant).put(app, new Response(T.bonne(app, T.V))); await T.ouvre(avant).put("./app.js?v=" + (T.V - 5), new Response("vieux")); T.C.set("cap6-offline-v" + (T.V - 3), new Map([["https://x.app/thumb.png", "reste"]])); T.place.n = 2;
  assert.strictEqual(await T.installe(), true, "place d'un seul app.js : installé"); complet(T); assert.strictEqual(noms(avant), 2, "l'ancienne version ne garde que son code"); assert(T.vieuxComplet(), "l'ancienne version reste complète");
  assert(!T.appels.some((x) => x.startsWith("app.js")), "app.js est repris, pas retéléchargé"); assert(!T.C.has("cap6-offline-v" + (T.V - 3)), "le reste d'une installation ratée est retiré");
  /* le code d'une version suivante s'ouvre mais n'est plus gardé ici */
  suivante = 1; assert((await T.demande("app.js?v=" + (T.V + 1))).includes("v" + (T.V + 1))); assert.strictEqual(T.garde("app.js?v=" + (T.V + 1)), undefined); assert(T.garde("app.js?v=" + T.V));
  /* l'ancienne version écrit sa copie pendant l'installation */
  suivante = 0; T = await essaiMaj("course", () => undefined); T.place.n = 2; const vu = T.ouvre(avant); let ecrit = 0; T.pendant(async () => { if (!ecrit++) await vu.put(app, new Response(T.bonne(app, T.V))); }); assert.strictEqual(await T.installe(), true, "copie écrite pendant l'installation : retirée, installé au deuxième essai"); complet(T);
  /* vraiment pas de place : rien ne change et rien ne reste ; dès qu'il y a de la place, la version s'installe */
  T = await essaiMaj("plein", () => undefined); T.place.n = 1; assert.strictEqual(await T.installe(), false); assert(!T.self.saute && T.vieuxComplet(), "l'ancienne version reste complète"); assert(!T.C.has("cap6-offline-v" + T.V), "aucun reste"); T.place.n = 2; assert.strictEqual(await T.installe(), true); complet(T);
}
test("145. Mise à jour : la version est écrite dans app.js et boot.js, et « Mettre à jour » suit la version du code reçu (v450)", () => {
  const V = sw.match(/cap6-offline-v(\d+)/)[1];
  for (const f of ["app.js", "boot.js"]) assert(fs.readFileSync(path.join(ROOT, "dist", f), "utf8").startsWith("/*cap6 v" + V + "*/"), "version absente en tête de dist/" + f);
  const i = js.indexOf("function cloudAppVersion("), l = js.slice(i, js.indexOf("\n", i));
  const v = new Function("document", l + ";return[cloudAppVersion(),cloudAppVersion(1)]")({ querySelector: () => ({ src: "https://x.app/app.js?v=999" }) });
  assert.deepStrictEqual(v, ["v999", "v" + V]);
});
test("147. Rédaction : un texte honnête avec des mots écrits au son, ou « à » pour « a », n'a plus 0 ; les mots mélangés et les listes restent à 0 (v451)", () => {
  const i = js.indexOf("function g3Words("), k = js.indexOf("{const _sr=submitRedac", i);
  const { junk, mel, lu } = new Function(js.slice(i, k) + ";return{junk:g3RedacJunk,mel:g3Melange,lu:g3Lu}")();
  const fete = "Le jour de la fête, je suis venu avec mais parents et mon frère. Il y avait de la musique et des ballons. Mon ami Ali dansait avec sont pagne rouge. Soudain il a glissé et il est tombé sur les dans. Il pleurait beaucoup. La maîtresse a lavé la bouche avec de l'eau. Après il a souri et on a mangé des gâteaux. Le directeur a donné des prix. Je suis rentré à la maison très content.";
  assert.strictEqual(mel(fete), true, "le texte montre bien le défaut"); assert.strictEqual(junk(fete), "", "trois mots écrits au son : pas de 0");
  for (const t of [
    "Le jour de la fête, la cour était pleine. Le directeur à parlé. La chorale à chanté. Un garçon à récité un poème. Mon ami Koffi à dansé avec sa soeur. Soudain le vent à soufflé et la bâche à volé. Une maman à crié. Le maître à couru. Tout le monde à aidé. Après la musique à repris. La fête à duré jusqu'au soir.",
    "Hier l'eau à manquer. Maman à ouvrir le robinet. Papa à chercher un bidon. Le voisin à prêter son puits. Ma soeur à porter le seau. Mon frère à renverser son eau. Maman à crier. Le soir, la pluie à tomber et l'eau à couler. Toute la famille à danser.",
    "Pour être propre il faut se laver les mains et les dans. Le matin je brosse les dans avec du savon. Après manger il faut laver les mains et les dans encore. Si tu ne laves pas les mains tu as mal au ventre. Si tu manges trop de bonbons tu as mal aux dans et les dans sont noires. Prends de l'eau propre et frotte bien. N'oublie pas les doigts.",
    "Hier l'au a manqué dans mon quartier. Le matin maman a ouvert le robinet mais l'au ne coulait pas. Papa a dit que l'au est coupé. J'ai pris le seau et je suis allé au puits avec ma soeur. Il y avait beaucoup de femmes. J'ai porté l'au sur ma tête. C'était lourd. Le soir l'au est revenu et maman était contente. Maintenant je ne gaspille pas l'au."
  ]) assert.strictEqual(junk(t), "", "0 injuste : " + t.slice(0, 50));
  /* toujours 0 : des objets avec « à », des verbes en liste, et de vrais mots mélangés (tirage fixe) */
  for (const t of ["Une machine à laver. Un fer à repasser. Une salle à manger. Une brosse à dents. Une chambre à coucher. Une planche à découper.", "La machine à laver. Le fer à repasser. La salle à manger. La planche à couper. Le verre à boire. Le moulin à café.", "manger boire courir sauter danser chanter parler crier dormir lire écrire jouer marcher porter laver"]) assert(/manque des verbes/.test(junk(t)), t);
  const juste = lu(fete); let g = 7, zero = 0; const rnd = () => (g = (g * 16807) % 2147483647) / 2147483647;
  for (let n = 0; n < 100; n++) { const w = fete.replace(/[.,]/g, "").split(" "); for (let a = w.length - 1; a > 0; a--) { const b = Math.floor(rnd() * (a + 1)); [w[a], w[b]] = [w[b], w[a]]; } if (junk(w.map((x, a) => (a % 9 === 8 ? x + "." : x)).join(" "))) zero++; }
  assert(zero >= 75, "mots mélangés à 0 : " + zero + " sur 100"); assert(/avec mes parents/.test(juste) && /avec son pagne/.test(juste) && /les dents/.test(juste)); assert.strictEqual(lu("Il court dans sont de la et mais les"), "Il court dans sont de la et mais les");
});
/* v452 · critique 58 C1 : réseau faible le jour d'une mise à jour */
async function testsGarde() {
  /* 165 · /avis et /admin (adresses courtes) ouvrent leur page, pas l'accueil gardé (v470) */
  const Q = await essaiMaj("adresses", () => undefined); await Q.installe();
  for (const u of ["avis", "admin", "avis/", "avis.html", "admin.html"]) assert.strictEqual(await Q.page(u), "media", "/" + u + " : la page demandée, pas l'accueil");
  for (const u of ["", "index.html", "revision"]) assert((await Q.page(u)).includes("app.js?v=" + Q.V), "/" + u + " : l'application");
  Q.coupe(); assert((await Q.page("avis")).includes("Cette page a besoin d’Internet"), "/avis sans Internet : un message simple"); assert((await Q.page("")).includes("app.js?v=" + Q.V), "sans Internet, l'application s'ouvre");
  let neuf = 0; const T = await essaiMaj("garde", (g, n, V, b) => (neuf ? b(g, V + 1) : undefined)); const N = T.V + 1;
  assert.strictEqual(await T.installe(), true); assert.strictEqual(await T.navigue(), T.V, "même version : ouverture normale");
  neuf = 1; assert.strictEqual(await T.navigue(), T.V, "page neuve sans son code : la version gardée s'ouvre");
  T.http.set(T.cle("./app.js?v=" + N), "/*cap6 v" + N + "*/code"); assert.strictEqual(await T.navigue(), T.V, "boot.js manque encore");
  T.http.set(T.cle("./boot.js?v=" + N), "/*cap6 v" + T.V + "*/code"); assert.strictEqual(await T.navigue(), T.V, "boot.js d'une autre version");
  T.http.set(T.cle("./boot.js?v=" + N), "/*cap6 v" + N + "*/code"); assert.strictEqual(await T.navigue(), N, "tout le code est dans le téléphone : la page neuve s'ouvre (stockage plein compris)");
  neuf = 0; const P = await essaiMaj("premiere", (g, n, V, b) => (g === "index.html" ? b(g, V) : undefined)); assert.strictEqual(await P.navigue(), P.V, "première visite : page du réseau");
  /* boot.js : la page neuve est là, son code non */
  const boot = fs.readFileSync(path.join(ROOT, "dist", "boot.js"), "utf8"), V = T.V;
  const joue = async (caches, booted) => { const o = { ecrit: "", va: "" }; let min; const w = { __capBooted: booted, caches };
    new Function("window", "caches", "document", "sessionStorage", "location", "setTimeout", boot)(w, caches, { open() {}, close() {}, write: (t) => { o.ecrit += t; } }, { getItem: () => null, setItem() {} }, { search: "", hash: "", replace: (u) => { o.va = u; } }, (f) => { min = f; });
    min(); await new Promise((r) => setTimeout(r, 15)); const un = { ...o }; o.ecrit = o.va = ""; if (!booted) { min(); await new Promise((r) => setTimeout(r, 15)); } return [un, o]; };
  const magasin = (vs) => ({ keys: async () => vs.map((x) => "cap6-offline-v" + x[0]).concat("cap6-img-v1"), open: async (n) => { const [v, manque] = vs.find((x) => n.endsWith("v" + x[0])); return { match: async (u) => (manque && u.includes(manque) ? undefined : new Response("page app.js?v=" + v + '"')) }; } });
  let [r, encore] = await joue(magasin([[V, "app.js"], [V - 1], [V - 2]])); assert(r.ecrit.includes("v=" + (V - 1) + '"') && !r.va, "la version gardée la plus récente est rouverte");
  assert(!encore.ecrit && encore.va.includes("cap-sixieme.html"), "une seule fois : pas de boucle");
  [r] = await joue(magasin([[V - 1, "boot.js"]])); assert(!r.ecrit && r.va.includes("cap-sixieme.html"), "version gardée incomplète : secours d'avant");
  [r] = await joue(undefined); assert(r.va.includes("cap-sixieme.html"), "sans cache : secours d'avant"); [r] = await joue(magasin([[V - 1]]), 1); assert(!r.ecrit && !r.va, "application ouverte : rien ne change");
}
test("152. Mots croisés du marché : mots des leçons de chaque classe, grilles justes et jouables sans clavier, réussite et transfert gardés (v454)", () => {
  const i = js.indexOf("const CRO_DECOR="), k = js.indexOf("function openCroises(ti){", i), fin = js.indexOf("/* ── fin croises ── */", k); assert(i > 0 && k > i && fin > k, "bloc introuvable");
  let g = 7; const f = () => (g = (g * 48271) % 2147483647) / 2147483647;
  const mele = (a, r) => { a = a.slice(); for (let n = a.length - 1; n > 0; n--) { const j = Math.floor(r() * (n + 1)); [a[n], a[j]] = [a[j], a[n]]; } return a; };
  const C = new Function("curClasse", "zdMele", js.slice(i, k) + ";return{CRO_D,CRO_REGLE,croEtals,croGrille,croLettres,croCite}")(() => "CM2", mele);
  const cles = new Set(); let total = 0;
  for (const cl of ["CE1", "CE2", "CM1", "CM2"]) {
    const E = C.croEtals(cl), R = C.CRO_REGLE[cl], vus = new Set(); assert(E.length >= 5, cl + " : cinq étals au moins");
    for (const e of E) {
      assert(e.mots.length >= 10, cl + " " + e.n + " : assez de mots");
      for (const o of e.mots) { total++; assert(/^[A-Z]{3,9}$/.test(o.w) && o.d.length > 8 && o.d.length <= 70, cl + " " + o.m); assert(!cles.has(o.k), "clé en double " + o.k); cles.add(o.k); assert(js.includes(o.l), "leçon inconnue " + o.l); assert(!o.dit.has(o.w), "la définition dit le mot : " + o.m); }
      for (let n = 0; n < 6; n++) for (const L of [8, 9]) {
        const G = C.croGrille(mele(e.mots, f), R.n, L, R.h, f), cases = new Map(); assert(G && G.mots.length >= R.n - 1 && G.W <= L && G.H <= R.h, cl + " " + e.n + " : grille trop petite ou trop grande");
        const lit = (x, y) => (cases.get(x + "," + y) || "");
        G.mots.forEach((o) => { vus.add(o.k); [...o.w].forEach((c, j) => { const q = o.x + (o.v ? 0 : j) + "," + (o.y + (o.v ? j : 0)); assert(!cases.has(q) || cases.get(q) === c, "croisement faux"); cases.set(q, c); }); });
        /* tout ce qui se lit dans la grille est un mot de la liste : pas de faux mot collé */
        const W = new Set(G.mots.map((o) => o.w)); for (let y = 0; y < G.H; y++) { let s = ""; for (let x = 0; x <= G.W; x++) { const c = lit(x, y); if (c) s += c; else { if (s.length > 1) assert(W.has(s), "faux mot " + s); s = ""; } } } for (let x = 0; x < G.W; x++) { let s = ""; for (let y = 0; y <= G.H; y++) { const c = lit(x, y); if (c) s += c; else { if (s.length > 1) assert(W.has(s), "faux mot " + s); s = ""; } } }
        G.mots.forEach((a) => G.mots.forEach((b) => assert(a === b || !C.croCite(a, b), "une définition donne un autre mot : " + a.m + " / " + b.m)));
        G.mots.forEach((o) => { const M = [...o.w], T = C.croLettres(M, o.w, R.pieges, f), P = T.slice(); assert(T.length <= 12 && M.every((c) => { const q = P.indexOf(c); if (q < 0) return false; P.splice(q, 1); return true; }), "lettres manquantes pour " + o.m); });
      }
    }
    assert(vus.size > 40, cl + " : les mots changent d'une grille à l'autre");
  }
  assert(total >= 380, "nombre de mots : " + total);
  const jeu = js.slice(k, fin); assert(!/<input|h\('input'/.test(jeu), "pas de clavier de téléphone"); assert(jeu.includes("gameSave('CROISES'"), "anciens résultats : même nom"); assert(!js.includes("function cwBuild("), "l'ancien jeu est parti");
  assert(js.includes("const CRO_VERT='Les lettres vertes sont déjà placées.'") && js.includes("if(croise&&!vertVu){message(CRO_VERT") && js.includes("if(croise)vertVu=true"), "les lettres déjà placées sont expliquées au premier mot croisé");
  { const m = /const CAT_OF=(\[\[.*?\]\]);/.exec(js), T = new Function("return " + m[1])(), cat = (x) => (T.find(([, re]) => re.test(x)) || ["action"])[0]; assert(cat("🧺 Mots croisés du marché Trouve les mots") === "mots" && cat("🧺 Le Marché de Zézé") === "calcul" && cat("💰 Marché d’Adjamé") === "calcul", "les mots croisés sont rangés en Français"); }
  assert(js.includes("mm:['croisesMots',400,x=>croConnu(x)]") && js.includes("mr:['croisesRevoir',60,x=>croConnu(x)]") && js.includes("'croisesGuide']"), "code de transfert");
  assert(sw.includes('"./images_croises/couverture.webp"') && fs.existsSync(path.join(ROOT, "images_croises/couverture.webp")), "image de la tuile hors ligne");
});
test("153. Critique 58 : ateliers à la bonne classe, plan de 7 jours, badges des métiers, retour du téléphone, petits textes (v459)", () => {
  const seg = (a, b) => { const i = js.indexOf(a), k = js.indexOf(b, i + 5); assert(i > 0 && k > i, "bloc introuvable : " + a); return js.slice(i, k); };
  /* calcul oral */
  let g = 11; const f = () => (g = (g * 48271) % 2147483647) / 2147483647, R = { int: (a, b) => a + Math.floor(f() * (b - a + 1)), pick: (a) => a[Math.floor(f() * a.length)], f, shuffle: (a) => a.slice().sort(() => f() - .5) };
  const co = (cl, sem, vus, cm2) => new Function("curClasse", "c1Sem", "zdLecons", "stripHtml", "num", "cm2", "const G={CMT:cm2};" + seg("G.CMT_CE=R=>", "\n/*").replace(/\nG\.(?!CMT_CE)[\s\S]*$/, "") + ";" + seg("function coCalcul(", "function openCalculOral(") + ";return coCalcul")(() => cl, () => sem, () => vus.map((id) => ({ id })), (x) => x, (p, a) => ({ p, a }), cm2);
  const dur = () => ({ p: "409 ÷ 0,5 = ?", a: 818 }), mixte = (R2) => (R2.f() < .5 ? dur() : { p: "7 × 8 = ?", a: 56 });
  for (const [cl, sem, vus] of [["CE1", 1, []], ["CE1", 12, ["CE1_M4"]], ["CE2", 3, []], ["CE2", 20, ["CE2_M2"]]]) { const c = co(cl, sem, vus, dur), T = new Set(); for (let k = 0; k < 1500; k++) { const q = c(R); assert(Number.isInteger(q.a) && q.a >= 0 && q.a <= 1000 && !/\d,\d|÷|%/.test(q.p), cl + " : " + q.p); if (!vus.length) assert(!/×/.test(q.p), "table pas encore vue"); if (cl === "CE1" && sem < 6) assert(!/1 000/.test(q.p)); T.add(q.p); } assert(T.size > 60, "assez de calculs différents"); }
  { const c = co("CM1", 9, [], mixte); for (let k = 0; k < 200; k++) assert.strictEqual(c(R).p, "7 × 8 = ?"); assert.strictEqual(co("CM2", 9, [], dur)(R).a, 818, "CM2 : comme avant"); }
  assert(js.includes("const q=coCalcul(R);if(!qs.some"), "l'atelier utilise ces calculs");
  /* tableau de conjugaison : les temps ouverts de la classe */
  { const T = (cl, O) => new Function("curClasse", "csOuverts", "csPersonnes", "cjForms", "CJ_T", "plan", "today", "seen", "FR", "CJ_V1", "CJ_V2", "CJ_IRR", "cjUnlocked", seg("function tcOuverts(", "function openTabConj(") + ";return tcOuverts()")(() => cl, () => O, () => [0], () => ["x"], { pr: 1, imp: 1, fut: 1, cond: 1 }, () => ({}), () => "", () => [], [], ["chanter"], ["finir"], { aller: 1 }, () => ["pr", "cond"]);
    assert.deepStrictEqual(T("CE1", {}), {}); assert.deepStrictEqual(T("CE1", { pr: ["chanter"] }), { pr: ["chanter"] }); assert.deepStrictEqual(Object.keys(T("CM2", {})), ["pr", "cond"]); }
  assert(js.includes("v=v||R.pick(O[t])") && js.includes("if(!tenses.length){toast('📋 Le tableau"), "un verbe ouvert à ce temps");
  /* graphique CE1 */
  { const S = new Function("curClasse", "grBar", "grLine", "grTable", "nf", seg("function grSet(R)", "function openGraphique(") + ";return grSet"); const max = (cl) => { const s = S(() => cl, () => "", () => "", () => "", String); let m = 0; for (let k = 0; k < 400; k++) s(R).forEach((x) => x.qs.forEach((q) => { if (typeof q.a === "number") m = Math.max(m, q.a); })); return m; }; assert.strictEqual(max("CE1"), 10000); assert.strictEqual(max("CM2"), 24000); }
  /* nombres en lettres */
  { const L = new Function("letMaxDig", seg("function letRuleFor(", "function openLettres(") + ";return(a,b)=>letIndice(a.split(' '),b.split(' '))")(() => 4), B = "huit mille quatre-vingt-dix-sept"; assert(/^Il manque un mot : lis d’abord les mille/.test(L("huit quatre-vingt-dix-sept", B))); assert(/ne prend jamais de s/.test(L("huit milles quatre-vingt-dix-sept", B))); assert(!/jamais de s/.test(L("mille huit", B))); assert(/« cent » prend un s/.test(L("deux cent", "deux cents"))); assert(/^Il manque un mot/.test(L("deux", "deux cents"))); }
  /* plan de 7 jours : coché à la fin, pas au lancement */
  { const M = { "cap6:cepe7": { a1: "M1", a2: "F1", j3: true } }, LS = { get: (k) => M[k], set: (k, v) => { M[k] = v; } }; const F = new Function("LS", "kidKey", seg("function plan7Fini(", "\n{const _p7") + ";return plan7Fini")(LS, (k) => k); F("S1"); assert(!M["cap6:cepe7"].j1); F("M1"); assert.deepStrictEqual(M["cap6:cepe7"], { a2: "F1", j3: true, j1: true });
    const c = seg("function cepePlan7Card(", "/* ===== Idée 5"); assert(!/\['j'\+item\.d\]:true/.test(c) && c.indexOf("startPractice(item.lid)") < c.indexOf("['a'+item.d]") && c.includes("if(r!==false)plan7Fini(d.lecon)")); }
  /* métiers, rédaction guidée, retour du téléphone, textes */
  assert(js.includes("if(!notee&&q.neuf&&!ok&&!essais){joker=true;parfait=false"), "l'essai gratuit ne donne pas le badge");
  { const O = new Function(seg("const REDAC_OUTILS=", "function openRedacGuidee(") + ";return rgOutil")(); for (const t of ["Je suis dans la maison depuis samedi.", "La jamais finie.", ""]) assert.strictEqual(O(t), false, t); for (const t of ["Mais il pleut.", "D'abord, je lis.", "Je ris parce qu’il danse.", "Je mange, puis je dors.", "Enfin !"]) assert.strictEqual(O(t), true, t); }
  assert(/if\(so\)\{const c=document\.getElementById\('capConfirmOv'\)/.test(js) && js.includes("querySelector('.gameOv,#soView')") && js.includes("ov._close=close;setTimeout(backGuard,0)"));
  assert(js.includes("(g1Parc()||(['CE1','CE2','CM1'].includes(curClasse())&&!marcheToday()))"), "film fini : la suite se montre");
  assert(js.includes("Dans la séance complète, il s’arrête.") && js.includes("'Ce choix change le programme '+deN(nm)") && js.includes("days<7?''") && js.includes("s.id==='cepe'&&today()>cepeDate()"));
});
test("154. Rédaction (critique 58) : le tiret du clavier, « ai-je dit », « s’étonna mon frère » et « Les Burkinabè » sont justes ; les vraies fautes comptent toujours (v460)", () => {
  const seg = (a, b) => { const i = js.indexOf(a), k = js.indexOf(b, i); assert(i > 0 && k > i, "bloc introuvable : " + a); return js.slice(i, k); };
  const VER = seg("const G3_VER=", "\n") + seg("function rdHasConn(", "\n") + "function rdDic(){throw 1}";
  const M = new Function("rdInfoOk", VER + ";" + seg("function redacGenreCheck(", "function redacInspect(") + seg("const RD_INCISE=", "/* un nom commun de la langue") + "function rdMotConnu(){return true}return{rdMinusc,rdPluFaux,rdTirets,dlg:t=>redacGenreCheck('récit avec dialogue',t).ok}")(() => false);
  /* 1 · le dialogue : deux répliques avec « - » ou « – », collé ou non */
  for (const t of ["- ", "-", "– ", "–"]) assert.strictEqual(M.dlg("Il pleut.\n" + t + "Maman, viens !\n" + t + "Où vas-tu ?\nFin."), true, "dialogue non vu : " + t);
  assert.strictEqual(M.dlg("— Maman, viens !"), true);
  for (const t of ["Il pleut. Je rentre.", "Il pleut.\n-Maman, viens !\nFin.", "Nous avons pris :\n- un seau\n- deux bidons\n- une bassine", "Mon grand-père est là. Le porte-clés aussi."]) assert.strictEqual(M.dlg(t), false, "pas un dialogue : " + t);
  assert(js.includes("\\s*-\\s/.test(txt)&&!rdTirets(txt);"), "le plafond « sans dialogue » lit la même règle");
  /* une liste à tirets n'est pas un dialogue : la vraie note du correcteur reste à 7 ; le vrai dialogue garde 10 */
  const note = new Function("prenom", "rdMotConnu", VER + ";" + seg("const RD_CONNECTORS=", "function redacCard(") + seg("const RD_INCISE=", "/* un nom commun de la langue") + "return t=>redacEvalLocal({id:'x',genre:'récit avec dialogue',texte:\"Raconte une journée où l'eau a manqué dans ton quartier. Fais parler les personnages dans un dialogue.\",crit:[]},t,null).note")(() => "Awa", () => true);
  const copie = (l) => "Un lundi matin, j'ai ouvert le robinet, mais il n'y avait plus d'eau dans le quartier.\n" + l + "\nChez tantie Mawa, il y avait déjà une longue queue. J'ai attendu deux heures sous le soleil. Ensuite, j'ai porté le bidon sur ma tête jusqu'à la maison. Le soir, l'eau est revenue et toute la cour a applaudi. Depuis ce jour, nous gardons toujours une réserve d'eau dans un grand fût.";
  for (const l of ["-du riz blanc.\n-des tomates rouges.\n-du poisson.", "-de la viande.\n-un seau.\n-une bassine.", "-le savon.\n-la serviette.\n-les bidons.", "-deux bidons.\n-trois seaux.\n-10 sachets.", "-de l'huile.\n-l’eau de pluie.", "-Du riz blanc.\n-Des tomates rouges.\n-Du poisson.", "-mon seau.\n-ma bassine.\n-Mes bidons.", "-Un seau vide.\n-Du poisson cuit.\n-Un pantalon court.", "-ma brosse à dents.\n-Leur savon.\n-notre serviette propre."]) { assert.strictEqual(M.dlg(l), false, "liste prise pour un dialogue : " + l); assert.strictEqual(note(copie("Maman a tout acheté au marché.\n" + l)), 7, "la liste ne rapporte rien : " + l); }
  for (const l of ["-Maman, viens !\n-Où vas-tu ?", "- Maman, viens !\n- Où vas-tu ?", "-Un homme arrive.\n-Je le vois.", "-la route est coupée !\n-les bus sont où ?", "-Bonjour maman.\n-Mon frère est malade.", "-Mon frère est malade.\n-Le car arrive.", "-le car arrive.\n-Bonjour maman.", "-Le maître les attend.\n-Ma sœur vide le seau."]) { assert.strictEqual(M.dlg(l), true, "dialogue non vu : " + l); assert.strictEqual(note(copie(l)), 10, "dialogue juste : " + l); }
  for (const l of ["-Du riz blanc.", "-mon seau.", "-Une chemise sale.", "-dix sachets d'eau."]) assert.strictEqual(M.dlg(l + "\n-Où vas-tu ?"), false, "une ligne de liste ne compte pas : " + l);
  for (const l of ["-Bonjour maman.", "-Mon frère est malade.", "-Le car arrive.", "-riz blanc."]) assert.strictEqual(M.dlg(l + "\n-Où vas-tu ?"), true, "une réplique compte : " + l);
  /* 2 · « ai-je dit » est juste, « je dit » reste une faute */
  const R = [...js.matchAll(/\/(\(\?<!\[a-zà-ÿœ\]-\)\\bje\\s\+[^/]+)\/g,'/g)].map((m) => new RegExp(m[1])); assert.strictEqual(R.length, 2);
  const faute = (t) => R.some((r) => r.test(" " + t + " "));
  for (const t of ["ai-je dit", "ai-je fait", "dis-je en riant", "ai-je écrit", "je dis"]) assert.strictEqual(faute(t), false, "fausse faute : " + t);
  for (const t of ["je dit bonjour", "je veut", "je ai faim", "-je veut de l'eau", "\n- je peut venir"]) assert.strictEqual(faute(t), true, "faute oubliée : " + t);
  /* 3 · les incises */
  for (const v of ["s'étonna mon frère", "s’inquiéta maman", "s'inquiète papa", "râla une dame", "bégaya la petite fille", "grogna papa", "s'énerva le voisin", "se fâcha une autre", "promit maman", "pleurnicha ma sœur", "voulut savoir une dame", "s'est étonné papa", "a promis maman"]) for (const t of ["- ", "-", "— "]) assert.deepStrictEqual(M.rdMinusc(t + "Oh non ! " + v + "."), [], t + v);
  for (const t of ["- Oh non ! il est parti.", "- Oh non ! promets-moi de venir.", "- Oh non. râla papa.", "Quelle fête ! râla la foule.", "- Viens ! étonnant garçon.", "Il pleut. ensuite, on rentre."]) assert.strictEqual(M.rdMinusc(t).length, 1, "oubli de majuscule : " + t);
  /* 4 · les peuples */
  const plu = (t) => M.rdPluFaux(t, /(les|des|ces) ([A-Za-zÀ-ÿ]+)/i.exec(t));
  for (const t of ["Les Burkinabè attendent", "Les Djimini dansent", "Les Baoulé"]) assert.strictEqual(plu(t), false, t);
  for (const t of ["Les Ivoirien", "les enfant", "Les Enfant", "Les Malien"]) assert.strictEqual(plu(t), true, "faute oubliée : " + t);
});
test("155. Jeu de l'oie : une bonne réponse ne fait jamais perdre de terrain, toutes les matières y sont, les pierres se touchent sans se chevaucher (v461)", () => {
  const i = js.indexOf("const OIE_N="), k = js.indexOf("function openOie(m0){", i), fin = js.indexOf("/* ── fin oie", k); assert(i > 0 && k > i && fin > k, "bloc introuvable");
  const O = new Function(js.slice(i, k) + ";return{OIE_N,OIE_PLUME,OIE_FLAQUE,OIE_MAT,oieMat,oieBoard,oieCases,oieTrajet}")();
  const P = O.oieBoard(O.OIE_N); assert.strictEqual(P.length, 30);
  P.forEach((a, n) => { assert(Math.abs(a.x) <= 1.5, "pierre hors du chemin"); P.slice(n + 1).forEach((b) => assert(Math.hypot(a.x - b.x, a.z - b.z) > 1, "deux pierres se chevauchent")); if (n) assert(a.z > P[n - 1].z, "le chemin monte toujours"); });
  for (let p = 0; p < 29; p++) for (let d = 1; d <= 6; d++) { const E = O.oieTrajet(p, d), but = E[E.length - 1].a; assert(E.length <= 3 && but >= p && but <= 29, "trajet " + p + " + " + d); if (p + d >= 29) assert.strictEqual(but, 29, "le village s'atteint sans compte juste"); }
  const M = Object.keys(O.OIE_MAT), C = O.oieCases(M); assert.strictEqual(C.length, 30); assert.strictEqual(C[29], "fin"); M.forEach((m) => assert(C.filter((c) => c === m).length >= 2, "matière absente : " + m));
  const seul = O.oieCases(["maths"]); assert(seul.every((c) => ["maths", "plume", "flaque", "fin"].includes(c)), "aucune pierre sans question");
  assert(["sciences", "histoire", "geo", "maths", "fr", "sci", "hg", "edhc"].every((m) => O.OIE_MAT[O.oieMat(m)]), "matières du CM2");
  const jeu = js.slice(k, fin); assert(jeu.includes("zdLecons()") && jeu.includes("gameSave('JEU_OIE'"), "leçons vues et anciens résultats");
  { const m = /const CAT_OF=(\[\[.*?\]\]);/.exec(js), T = new Function("return " + m[1])(), cat = (x) => (T.find(([, re]) => re.test(x)) || ["action"])[0]; assert.strictEqual(cat("🎲 Jeu de l’oie Aventure sur le plateau de révision"), cat("🎲 Jeu de l’oie : la course Seul ou à deux : arrive au village avant l’oie !"), "même onglet qu'avant"); }
  for (const f of ["images_oie/couverture.webp", "images_oie/oie.webp", "images_oie/village_entree.webp", "images_marche/bananier_plantain.webp"]) assert(sw.includes('"./' + f + '"') && fs.existsSync(path.join(ROOT, f)), "hors ligne : " + f);
});
test("156. Mot d'hier : la question est claire, le mot est bien celui de la veille, les réponses sont alignées à gauche et espacées (v462)", () => {
  const i = js.indexOf("const MOTS=[["), k = js.indexOf("/* ===== 4. Annales du CEPE", i); assert(i > 0 && k > i, "bloc introuvable");
  const h = (t, a, ...c) => { const n = { t, a: a || {}, c: [], append(...x) { this.c.push(...x.flat(9).filter((v) => v != null)); }, replaceChildren(...x) { this.c = []; this.append(...x); } }; n.append(...c); return n; };
  const tous = (n) => [n, ...n.c.filter((x) => x.c).flatMap(tous)], txt = (n) => n.c.map((x) => (x.c ? txt(x) : String(x))).join("");
  const M = (jour, jours, entr, rep) => { const D = (d) => new Date(d + "T00:00:00Z"); return new Function("h", "S", "KID", "localStorage", "today", "pYmd", "srAddDays", "makeRng", "hashStr", js.slice(i, k) + "return{c:motCard(),veille:MOTS[motIdx(srAddDays(today(),-1))],MOTS,motIdx}")(h, { jours, entr }, "k", { getItem: () => rep, setItem() {} }, () => jour, D, (d, n) => new Date(+D(d) + n * 864e5).toISOString().slice(0, 10), () => ({ shuffle: (a) => a }), () => 1); };
  const J = [{ date: "2026-12-20" }, { date: "2026-12-27" }];
  const a = M("2026-12-28", J, [], null); assert.strictEqual(a.veille[0], "juste");
  assert(txt(a.c).includes("Hier, tu as appris le mot « juste ». Que veut-il dire ?"), txt(a.c));
  const B = tous(a.c).filter((n) => n.t === "button" && /justify-content:flex-start/.test(n.a.style || "")); assert.strictEqual(B.length, 3, "trois réponses à gauche");
  assert(tous(a.c).some((n) => n.a.class === "list" && /gap:10px/.test(n.a.style)), "réponses espacées");
  assert(txt(M("2026-12-28", [{ date: "2026-12-20" }], [{ date: "2026-12-27" }], null).c).includes("Hier, tu as appris"), "un jeu fait hier compte");
  const abs = txt(M("2026-12-28", [{ date: "2026-12-20" }], [], null).c); assert(abs.includes("Le mot d’hier était « juste ». Que veut-il dire ?") && !abs.includes("tu as appris"), abs);
  assert(!txt(M("2026-12-28", J, [], "1").c).includes("Que veut-il dire"), "plus de question après la réponse");
  assert(!txt(M("2026-12-28", [], [], null).c).includes("hier"), "rien le premier jour");
  for (let d = 0; d < 60; d++) { const j = new Date(Date.UTC(2026, 11, 1 + d)).toISOString().slice(0, 10), v = new Date(Date.UTC(2026, 11, d)).toISOString().slice(0, 10), x = M(j, [{ date: v }], [], null); assert(txt(x.c).includes("Hier, tu as appris le mot « " + x.MOTS[x.motIdx(v)][0] + " »"), "veille du " + j); }
  assert(js.includes("|épithète=Fonction de l’adjectif « grande » dans « une grande école »."), "l'indice d'« épithète » dit quoi chercher (mots croisés, CM2)");
  assert(js.includes(";;F5>suffixe=Nom donné à « -eur » dans « chanteur »."), "l'indice de « suffixe » aussi (mots croisés, CM2)");
});
test("157. Jeu de l'oie : le dé posé se lit sur le dessus, les côtés n'ont aucun point, et c'est l'enfant qui compte (v463)", () => {
  const i = js.indexOf(" const PTS={1:[5]"), k = js.indexOf(" const roule=(c,n,cb)", i); assert(i > 0 && k > i, "bloc introuvable");
  const el = (t, a, ...c) => ({ t, a: a || {}, style: {}, c, children: c, className: (a || {}).class });
  const O = new Function("h", js.slice(i, k) + ";return{PTS,VUE,de,deCote}")(el), c = O.de(), pts = (f) => f.c.filter((x) => x.a.class === "p").length;
  for (let n = 1; n <= 6; n++) { c.pose(n, 2); assert(!/arret/.test(c.className), "le dé qui roule garde ses points"); c.pose(n); assert(/arret/.test(c.className), "dé posé");
    const H = c.children.filter((f) => /haut/.test(f.className)); assert(H.length === 1 && pts(H[0]) === n, `la face du dessus porte ${n} points`);
    const cotes = c.children.map((f) => f.className.split(" ")[2]).sort().join(" "); assert.strictEqual(cotes, "avant cache cache cache droite haut", "les faces du dé " + n);
    const A = c.style.transform.match(/-?\d+(?=deg)/g).map(Number); assert(A[0] === -62 && A[1] === -24 && A[2] % 90 === 0 && A[3] % 90 === 0, c.style.transform); }
  assert(html.includes(".oie-cube.arret .f:not(.haut) .p{visibility:hidden}"), "aucun point sur les côtés");
  const L = js.slice(js.indexOf(" const lancer=j=>", k), js.indexOf(" const avance=(j,d,ti)", k)), m = L.match(/ti\.textContent=`([^`]*)`/g) || [];
  assert(m.length === 1 && /Compte les points/.test(m[0]) && !/\$\{d\}/.test(m[0]), "la phrase sous les yeux de l'enfant ne donne pas le nombre"); assert(!html.includes("oie-nb"), "aucun chiffre à côté du dé");
  assert(L.includes("live(`Le dé montre ${d}.`)"), "le nombre reste dit aux lecteurs d'écran"); assert(/plusTard\(\(\)=>avance\(j,d,ti\),900\+350\*d\)/.test(L), "un temps pour compter avant que le pion parte");
});
test("158. Mots croisés : chaque indice nomme ce qu'on cherche, tient sur un petit téléphone, et la grille s'ouvre par sa question la plus facile (v464)", () => {
  const i = js.indexOf("const CRO_D={"), k = js.indexOf("function openCroises(ti){", i); assert(i > 0 && k > i, "bloc introuvable");
  const f0 = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647, mele = (L, f) => { L = L.slice(); for (let a = L.length - 1; a > 0; a--) { const b = Math.floor(f() * (a + 1)); [L[a], L[b]] = [L[b], L[a]]; } return L; };
  const O = new Function("zdMele", "curClasse", js.slice(i, k) + ";return{CRO_D,CRO_REGLE,croEtals,croGrille,croDebut}")(mele, () => "CM2"); let n = 0;
  for (const cl of ["CE1", "CE2", "CM1", "CM2"]) for (const e of O.croEtals(cl)) {
    const vus = new Set(); assert(e.mots.filter((o) => o.f).length >= 4 && O.CRO_D[cl][e.i][4].split(" ").every((m) => e.mots.some((o) => o.m === m)), "mots faciles : " + e.n);
    for (const o of e.mots) { n++; assert(o.d.length <= 70, "indice trop long : " + o.m); assert(!/ en est une?( |\.)/.test(o.d) && !/^(Il|Elle|On|Ils) /.test(o.d), `« ${o.m} » : l'indice ne dit pas ce qu'on cherche : ${o.d}`); assert(!vus.has(o.d), "deux fois le même indice : " + o.d); vus.add(o.d); assert(!o.dit.has(o.w), "l'indice donne le mot : " + o.m); }
    for (let s = 1; s < 26; s++) { const f = f0(s * 7919), R = O.CRO_REGLE[cl], G = O.croGrille(mele(e.mots, f), R.n, 9, R.h, f), d = O.croDebut(G.mots, [], []), o = G.mots[d];
      assert(o.f, `${cl} ${e.n} : la grille s'ouvre par « ${o.m} »`); assert(G.mots.every((x) => !x.f || x.w.length >= o.w.length), "le plus court des mots faciles");
      const q = (d + 1) % G.mots.length; assert.strictEqual(O.croDebut(G.mots, [G.mots[q].k], []), q, "un mot déjà trouvé passe devant"); assert.notStrictEqual(O.croDebut(G.mots, [], [o.k]), d, "un mot raté n'ouvre pas la grille"); } }
  assert.strictEqual(n, 384); assert(js.includes("const d=croDebut(G.mots,F,R);cur=d;choisit(d)"), "la grille s'ouvre par ce mot");
});
test("159. Transfert (critique 58) : un aller-retour ne compte pas deux fois les étoiles d'un code raccourci, et les jeux reçus comptent dans la limite de 60 (v465)", () => {
  const ligne = (a) => { const i = js.indexOf(a); assert(i >= 0, "introuvable : " + a); return js.slice(i, js.indexOf("\n", i)); };
  const entre = (a, b) => { const i = js.indexOf(a), k = js.indexOf(b, i); assert(i >= 0 && k > i, "introuvable : " + a); return js.slice(i, k); };
  const imp = entre("async function importTransferCode(raw){", "\nfunction transfertCard(").replace(/\basync /g, "").replace(/\bawait /g, "");
  const cap = (() => { const f = "return _sp.call(this,c,id,doc)}}", i = js.indexOf("{const GAME_L={DUEL_2J:1"); return js.slice(i, js.indexOf(f, i) + f.length); })();
  const JOUR = "2027-01-11";
  /* les vraies fonctions : préparation, code, report, lecture, import, limite de 60 */
  const tel = () => new Function("const window={__gStarsShown:Date.now()},toast=()=>{},setTimeout=()=>{},today=()=>'" + JOUR + "',render=()=>{},cleanImported=x=>({...x}),onbMaj=x=>x,LBY={},G4_ERR_L=/^$/,G4_DATE=/^\\d{4}-\\d{2}-\\d{2}$/,C49_NJ=2000,C49_NE=4000,c49ErrAll=()=>[],errList=()=>[],c49Agg=()=>[],g4Unagg=()=>[],c49Mon=d=>d,S={entr:[],jours:[],profil:{prenom:'Awa'}},K={entrainements:'entr',jours:'jours'},Store={put(c,id,doc){if(K[c])S[K[c]]=S[K[c]].filter(e=>e.id!==id).concat({...doc,id})}};let g4Expand;"
    + "const g3StatsRaw=(J,X)=>({xp:(J||S.jours).concat(X||S.entr).reduce((a,x)=>a+(+x.xp||0),0),cur:0,best:0}),stats=()=>{const r=g3StatsRaw();return{...r,xp:r.xp+trNet(S.profil.trReport)}};"
    + cap + "\n" + [ligne("function g4Num("), ligne("function encodeUtf8B64("), ligne("function decodeUtf8B64("), ligne("function trUnReps("), ligne("function gameStarsLeft("), entre("function c49Prep(erN){", "\nfunction c49Make(d)"), entre("\ng4Expand=function(d)", "\n/* trUnReps garde"), imp].join("\n")
    + "\nreturn{S,xp:()=>stats().xp,left:gameStarsLeft,put:(id,d)=>Store.put('entrainements',id,d),recoit:o=>importTransferCode('CAP6-'+encodeUtf8B64(o)),"
    + "code:drop=>{const P=c49Prep(0),b={v:1,p:{prenom:'Awa'},s:{xp:0,best:0,cur:0,from:''}};return JSON.parse(JSON.stringify(c49Build(b,P,{q:80,dropE:drop,s:c49Rep(b,P,[],drop)})))}}")();
  const seances = (T, nom, n, xp, h) => { for (let i = 0; i < n; i++) { const d = new Date(Date.UTC(2026, 8, 1 + i)).toISOString().slice(0, 10); T.put(d + "-" + nom, { date: d, lecon: "M" + (i % 5), score: 4, total: 5, xp, ts: Date.UTC(2026, 8, 1 + i, h), reponses: [] }); } };
  const A = tel(), B = tel(), C = tel(); seances(A, "a", 40, 10, 16); assert.strictEqual(A.xp(), 400);
  const ca = A.code(20); assert.strictEqual(ca.ex.length, 20); assert.strictEqual(ca.s.xp, 200, "les étoiles des séances retirées sont dans le report, comme avant"); assert(ca.s.o);
  B.recoit(ca); assert.strictEqual(B.xp(), 400, "nouveau téléphone : toutes les étoiles");
  const cb = B.code(0); assert.strictEqual(cb.s.o, ca.s.o, "la liste suit d'un téléphone à l'autre");
  for (const c of [cb, ca, cb]) { A.recoit(c); assert.strictEqual(A.xp(), 400, "aller-retour ou son propre code : rien n'est compté deux fois"); }
  C.recoit(A.code(30)); assert.strictEqual(C.xp(), 400);
  /* l'autre téléphone a ses propres vieilles séances, les mêmes jours : elles s'ajoutent toutes */
  const D = tel(); seances(D, "d", 15, 7, 9); D.recoit(ca); assert.strictEqual(D.xp(), 505); A.recoit(D.code(10)); assert.strictEqual(A.xp(), 505); D.recoit(A.code(35)); assert.strictEqual(D.xp(), 505);
  /* une séance de la liste arrive ensuite par un code complet : pas comptée deux fois */
  const E = tel(), A2 = tel(); seances(A2, "a", 40, 10, 16); E.recoit(ca); E.recoit(A2.code(0)); assert.strictEqual(E.S.entr.length, 40); assert.strictEqual(E.xp(), 400);
  /* codes d'avant la v465 : sans liste ni marque, lus comme avant ; le nouveau code reçu ensuite ne s'ajoute pas au premier */
  const vieux = JSON.parse(JSON.stringify(ca)); delete vieux.s.o; vieux.ex = vieux.ex.map((x) => x.slice(0, 8));
  const F = tel(); F.recoit(vieux); assert.deepStrictEqual([F.xp(), F.S.entr.length, F.S.profil.trReport.o], [400, 20, undefined]); F.recoit(ca); assert.strictEqual(F.xp(), 400); A2.recoit(F.code(0)); assert.strictEqual(A2.xp(), 400);
  const G = tel(); G.recoit({ v: 1, p: { prenom: "Awa" }, e: [{ date: "2026-09-01", lecon: "M1", score: 4, total: 5, xp: 10, ts: 5 }], s: { xp: 50, best: 3, cur: 0 } }); assert.strictEqual(G.xp(), 60, "très ancien code");
  for (const o of [12, {}, "<b>", "250101", "x".repeat(40000)]) { const T = tel(); T.recoit({ ...vieux, s: { ...vieux.s, o } }); assert.strictEqual(T.xp(), 400, "liste abîmée : ignorée"); }
  /* jeux du jour : la marque « jeu » et la marque « hors limite » passent */
  const J = tel(), R = tel(), jeu = (T, l, date, xp, plus) => T.put(date + "-" + l, { date, lecon: l, score: 5, total: 5, xp, ts: Date.parse(date) + l.length, game: 1, reponses: [], ...plus });
  for (const [l, x] of [["MEMO_X", 20], ["CHRONO_3", 20], ["QFT", 20]]) { jeu(J, l, JOUR, x); jeu(J, l, "2027-01-08", x); } jeu(J, "JEU_MARCHE", JOUR, 10, { hc: 1 }); assert.strictEqual(J.left(), 0);
  jeu(R, "ZEZE", "2027-01-08", 60); R.recoit(J.code(0)); assert.strictEqual(R.xp(), 60 + 130, "aucune étoile reçue ne disparaît"); assert.strictEqual(R.left(), 0, "les 60 étoiles du jour sont déjà gagnées"); jeu(R, "ENCORE", JOUR, 20); assert.strictEqual(R.xp(), 190);
  assert.strictEqual(R.S.entr.filter((e) => e.game).length, 9); assert.deepStrictEqual(R.S.entr.filter((e) => e.hc).map((e) => e.lecon), ["JEU_MARCHE"]);
  assert(A.code(0).ex.every((x) => x.length === 8), "une leçon n'a pas de marque : le code ne grossit pas");
});
test("162. Jeu de l'oie : pierres espacées, chaque pion au milieu de la sienne, celui qui arrive prend la place, et l'oie n'est jamais cachée derrière Zézé (v467)", () => {
  const i = js.indexOf("const OIE_N="), k = js.indexOf("function openOie(m0){", i), a = js.indexOf(" let saut=null,sensS=1,dernier=0;", k), b = js.indexOf(" const tourne=t=>{boucle=0;", a); assert(i > 0 && k > i && a > k && b > a, "bloc introuvable");
  const O = new Function(js.slice(i, k) + ";return{oieBoard,oieX,OIE_N}")(), P = O.oieBoard(O.OIE_N);
  P.forEach((p, n) => { assert(Math.abs(O.oieX(p.z) - p.x) < .001, "le sentier passe par la pierre " + (n + 1)); if (n) { const d = Math.hypot(p.x - P[n - 1].x, p.z - P[n - 1].z); assert(d > 1.25 && d < 1.75, "écart de la pierre " + (n + 1) + " : " + d.toFixed(2)); } });
  const el = () => ({ style: { setProperty() {} } });
  for (const H of [330, 430]) {
    const W = 360, hor = Math.max(62, H * .3), pied = H - Math.max(34, H * .115), s0 = Math.min(W / 4.4, (pied - hor) * .42, (pied - 58) / 2.05, 170), camH = (pied - hor) / s0, z0 = camH / .56, zz = el(), oo = el();
    const G = new Function("P", "W", "H", "s0", "camH", "z0", "zz", "oo", "let J=[{i:0},{i:5}],boucle=0,phase='jeu',suit=0,cam={x:0,z:0};const foc=s0*z0,hor=" + hor + ",proj=(x,z)=>{const d=z-cam.z+z0,s=foc/d;return{d,s,x:W/2+(x-cam.x)*s,y:hor+camH*s}};" + js.slice(a, b) + ";return{met:(z,o,q,d)=>{J=[{i:z},{i:o}];dernier=d;cam=vise(q);pions();return{o:J.map(j=>j.o||0),c:proj}}}")(P, W, H, s0, camH, z0, zz, oo);
    const place = (e) => e.style.transform.match(/-?[\d.]+/g).map(Number);
    for (let z = 0; z < 29; z++) for (let e = 1; e <= 6 && z + e < 30; e++) for (const q of [0, 1]) {
      const R = G.met(z, z + e, q, 1), [xz, , sz] = place(zz), [xo, , so] = place(oo), po = R.c(P[z + e].x, P[z + e].z); assert(R.o[0] === 0 && R.o[1] === 0 && Math.abs(xo - po.x) < .1, "l'oie est au milieu de sa pierre");
      /* la part de l'oie que le corps de Zézé peut cacher sur le côté reste sous les trois quarts, ou elle dépasse au-dessus de lui */
      const large = .5 * sz * s0, demi = .3 * so * s0, couvert = Math.max(0, Math.min(2 * demi, large + demi - Math.abs(xo - xz))) / (2 * demi), hz = R.c(P[z].x, P[z].z), dy = hz.y - po.y; assert(couvert < .75 || dy + 1.5 * po.s > 1.89 * hz.s + .4 * po.s, `oie cachée : Zézé ${z + 1}, oie ${z + e + 1}, vue ${q}`);
      assert(xo > -5 && xo < W + 5, "l'oie reste à l'écran"); /* vue 0 : le tour de Zézé ; vue 1, on suit l'oie, il peut être trop près de nous */ if (q === 0) assert(xz > 0 && xz < W, `Zézé reste à l'écran : ${z + 1}, ${z + e + 1}, vue ${q}, ${xz}`); }
    for (let n = 1; n < 29; n++) for (const d of [0, 1]) { const R = G.met(n, n, d, d); assert(R.o[d] === 0 && Math.abs(R.o[1 - d]) > 1, "celui qui arrive prend la pierre, l'autre est à côté"); const x = place(d ? zz : oo)[0]; assert(x > 0 && x < W, "l'autre reste à l'écran, pierre " + (n + 1)); } }
});
test("161. Zézé Dash : deux forêts traversées de côté, l'obstacle, le départ et l'arrivée barrent toute la route, le singe pose sa question (v488, v491)", () => {
  const a = js.indexOf("const ZD_LIEUX=["), b = js.indexOf("const ZD_PAR="), c = js.indexOf("\n", b), i = js.indexOf(" /* le monde se mesure en Zézé (ZH)"), k = js.indexOf(" /* ce qui est loin de l'écran n'est pas dessiné */", i); assert(a > 0 && c > a && i > c && k > i, "bloc introuvable");
  const css = {}, el = (t, at, ...ch) => { const e = { t, a: at || {}, c: ch.filter(Boolean), style: { setProperty: (x, v) => { css[x] = v; } }, append: (x) => e.c.push(x), replaceChildren: () => { e.c = []; }, querySelector: () => ({}) }; return e; };
  for (const w of [320, 360, 768, 1440]) {
    const S = [1, 2, 3, 4, 5, 6, 7].map(() => el("div"));
    const O = new Function("h", "SOL", "innerHeight", "ov", "cour", "loins", "milieux", "sols", "objets", "pres", "arbres", "devant", "va", js.slice(a, c) + js.slice(i, k) + ";construit();return{obs,choses,part,but,ZH,D,ZD_NB,ZD_LIEUX,ZD_OBST,ZD_IM}")(el, () => 206, 740, { clientWidth: w, style: el().style }, { offsetHeight: 185 }, ...S, () => {});
    const z = O.ZH(), zx = parseFloat(css["--zx"]); assert(O.ZD_NB === 10 && O.obs.length === 10 && O.obs.every((o) => o.dit), "dix questions, dix obstacles");
    assert.strictEqual(new Set(O.obs.map((o) => o.n)).size, 10, "dix obstacles différents"); assert.deepStrictEqual([...new Set(O.obs.map((o) => o.o.f))].sort(), ["baisse", "boue", "long", "passe", "saut"], "cinq façons de passer");
    const X = (e) => parseFloat(e.style.left), dans = (x, q) => { const s = zx + x - q * O.D(); return s > 0 && s < w; };
    O.obs.forEach((o, q) => { const x = X(o.e); assert(dans(x - o.o.l * z * .4, q) && x - q * O.D() > z * .78, `l'obstacle ${q + 1} est devant Zézé, dans l'écran de ${w} px`); assert(2 * o.o.x * z < O.D() * .6, "il reste de la place pour courir après l'obstacle"); assert(2 * o.o.x - o.o.x > o.o.l + .3, "il retombe après l'obstacle, pas dessus"); });
    /* tout ce qui n'est pas un morceau de chemin descend jusqu'au bas de l'écran (sol = 206, Zézé = 185) et monte jusqu'à l'herbe : on ne passe pas à côté */
    const im = (e) => e.c.flatMap((x) => (x && x.t === "img" ? [x.a] : [])), st = (a, k) => parseFloat(new RegExp("(?:^|;)" + k + ":(-?[\\d.]+)px").exec(a.style)[1]), barre = (a) => st(a, "bottom") <= -206 && st(a, "bottom") + st(a, "height") >= z * .29;
    for (const o of O.obs) if (!o.o.sol) assert(im(o.e).some(barre), "l'obstacle ne barre pas toute la route : " + o.n);
    for (const [p, n] of [[O.part, "depart"], [O.but, "arrivee"]]) { assert(p.length === 2 && im(p[0]).filter(barre).map((a) => a.src).join("|") === `./images_dash/trait_${n}.webp|./images_dash/porte_${n}.webp`, "le portique et sa ligne traversent la route : " + n); assert(/clip-path/.test(im(p[1])[0].style), "le poteau de devant passe devant Zézé"); }
    const bord = (p) => X(p[0]) + O.ZD_IM.porte[0] * z + z * .15; assert(dans(bord(O.part), 0) || w < 400, "le départ se voit à la première question"); assert(dans(bord(O.but), 9) && !dans(bord(O.but), 0), "l'arrivée se voit à la dernière question"); assert(X(O.but[0]) - 9 * O.D() > (O.obs[9].o.x + O.obs[9].o.l) * z, "l'arrivée est après le dernier obstacle");
    const L = O.obs[1], S7 = O.obs[6]; assert(L.n === "lianes" && L.av && im(L.av).length === 2, "des lianes passent devant Zézé"); assert(S7.n === "singe" && im(S7.e).some((a) => /barriere/.test(a.src)) && im(S7.e).some((a) => /singe/.test(a.src)), "le singe garde la barrière de la question 7");
    const T = O.choses.filter((o) => /zd-terre/.test(o.e.a.class || "")); let x = -w; for (const o of T) { assert(Math.abs(X(o.e) - x) < 1, "le sol n'a pas de trou"); x = X(o.e) + parseFloat(/width:([\d.]+)px/.exec(o.e.a.style)[1]) - 80; } assert(T.length === 2 && x >= 10 * O.D(), "le sol va jusqu'au bout"); }
  const d = js.slice(js.indexOf("function openDashCourse(){"), js.indexOf("if(DASH_COURSE)openZezeDash=openDashCourse"));
  for (const x of ["if(calme())await new Promise(r=>setTimeout(r,650));else await franchit(o)", "const av=await heurte(o)", "if(calme()||!cour.animate)return;", "if(o.o.sol&&!calme())return tombe(o)", "await ressort(o,av)", "Le singe te demande", "tire=zdTirage()"]) assert(d.includes(x), "absent : " + x);
  /* les vues de Zézé : 10 de course, 6 baissé, et la tête suivie à chacune */
  const F = new Function(js.slice(js.indexOf("const ZD_TETE="), js.indexOf("function zdCote(")) + ";return{ZD_SUIT,ZD_FILMS}")(); assert(F.ZD_SUIT.length === 16 && ["zdCourt", "zdBas", "zdSuitC", "zdSuitB"].every((n) => F.ZD_FILMS.includes("@keyframes " + n + "{0%{")), "les vues de Zézé");
  /* poids : tout le jeu, et la part gardée d'office */
  const ko = (f) => fs.statSync(path.join(ROOT, f)).size / 1024, D = fs.readdirSync(path.join(ROOT, "images_dash")).map((f) => "images_dash/" + f); assert(D.reduce((n, f) => n + ko(f), ko("images_quiz/zeze_foret.webp")) < 1024, "les images de la course restent sous 1 Mo");
  /* v492 : un dessin refait prend un nom neuf, sinon les téléphones gardent l'ancien */
  for (const n of ["tronc", "rochers", "racines", "termitiere", "fourmis", "lianes", "ligne_arrivee"]) assert(!fs.existsSync(path.join(ROOT, `images_dash/${n}.webp`)), "ancien nom déjà gardé dans les téléphones : " + n);
  assert(!js.includes("zeze_cote") && !fs.existsSync(path.join(ROOT, "images_quiz/zeze_cote.webp")), "l'ancienne course n'est plus livrée");
});
test("163. Gbaka : les passagers marchent, posent le pied sur la marche et se hissent, sans ralentir l'heure de pointe (v469)", () => {
  const i = js.indexOf("const GB_PAS="), k = js.indexOf("function openGbaka(){", i); assert(i > 0 && k > i, "les jambes du gbaka sont introuvables");
  /* une fausse toile qui note où chaque morceau est posé (matrice complète) */
  const Toile = () => { let m = [1, 0, 0, 1, 0, 0]; const pile = [], c = { width: 0, height: 0, poses: [], style: {} }, x = { canvas: c };
    const mul = (n) => { const [a, b, d, e, f, g] = m, [A, B, D, E, F, G] = n; m = [a * A + d * B, b * A + e * B, a * D + d * E, b * D + e * E, a * F + d * G + f, b * F + e * G + g]; };
    Object.assign(x, { setTransform: (...n) => { m = n; }, transform: (...n) => mul(n), translate: (X, Y) => mul([1, 0, 0, 1, X, Y]), rotate: (t) => mul([Math.cos(t), Math.sin(t), -Math.sin(t), Math.cos(t), 0, 0]), save: () => pile.push(m), restore: () => { m = pile.pop(); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, clip() {}, rect() {}, fillRect() {}, clearRect() {},
      drawImage: (im, X, Y, W, H) => { assert([X, Y, ...m].every(Number.isFinite), "une position manque"); c.poses.push({ im, X, Y, W, H, m }); } });
    c.getContext = () => x; return c; };
  const G = new Function("document", js.slice(i, k) + ";return GB_PAS")({ createElement: Toile }), noms = [...new Set([...js.matchAll(/\['(\w+)','[^']+',\.\d+,\.\d+\]/g)].map((x) => x[1]))].filter((n) => fs.existsSync(path.join(ROOT, `images_gbaka/${n}.webp`)));
  assert.strictEqual(noms.length, 8, "huit passagers"); const im = { naturalWidth: 331, naturalHeight: 620 };
  for (const n of noms) { assert(G.corps(n), n + " a des jambes"); const c = Toile(); c.width = 571; c.height = 740;
    for (const P of [...Array.from({ length: 8 }, (_, q) => G.marche(n, q / 8)), G.pose(n, "pieds"), G.pose(n, "leve"), G.pose(n, "sur"), G.pose(n, "pousse")]) { c.poses.length = 0; G.dessine(c, n, im, P, 115, false, 0); assert(c.poses.length >= 5, "deux jambes en deux morceaux, et le corps"); G.dessine(c, n, im, P, 115, true, 0); }
    /* les deux pieds alternent, et le pied avant monte à la hauteur de la marche */
    const a = G.marche(n, 0), b = G.marche(n, .5), d = G.corps(n).court; assert(d ? a[0] > 0 && a[2] < 0 && b[0] < 0 && b[2] > 0 : a[0] > a[4] + 40 && b[4] > b[0] + 20, n + " : les jambes alternent");
    const s = G.pose(n, "sur"), rad = Math.PI / 180, monte = d ? 100 * (1 - Math.cos(s[0] * rad)) + 174 * (1 - Math.cos((s[0] - s[1]) * rad)) + 58 : -s[1]; assert(monte > 150 && monte < 185, `${n} : le pied monte de ${monte.toFixed(0)}, la marche est à 165`); }
  const g = js.slice(k, js.indexOf("\nfunction ", k + 30)); assert(!g.includes("gb-monte"), "l'ancienne image qui glissait n'est plus là");
  assert(g.includes("plusTard(()=>i===3?part():suivant(),(i===3?1800:1000)*v)") && g.includes("v=mode==='pointe'?.55:1"), "le passager suivant n'attend pas la fin de la montée"); assert(g.includes("phase=i===3?'part':'va'"), "le chrono s'arrête pendant que le dernier monte");
  assert(/if\(C\)\{entre\(\);met\(o,x2,y2,s2\)/.test(g), "sans animation, le passager est posé directement dans l'ouverture"); assert(html.includes(".gb-dedans .gb-gens img{position:static}") && html.includes("max-width:none"), "le dessin garde sa largeur, dehors et dedans");
});
test("164. Micro de l'enfant : éteint tant qu'un parent n'a pas dit oui avec son code, et l'exercice se fait sans micro (v470)", () => {
  const i = js.indexOf("const MIC_DEMANDE="), k = js.indexOf("/* Espace Parent : la carte du micro", i); assert(i > 0 && k > i, "bloc du micro introuvable");
  const tel = (S) => { const m = new Map(); const O = new Function("localStorage", "S", "parentGate", "toast", "go", "h", "document", js.slice(i, k) + ";var O={rep:false,choix:false};micFenetre=async(...a)=>{S.dit=a;return O.rep};codeFenetre=async()=>{S.choix=1;if(O.choix)S.profil.pin='n';return O.choix};return{micOk,micSet,micAccord,micClasse,O}")(
    { getItem: (x) => (m.has(x) ? m.get(x) : null), setItem: (x, v) => m.set(x, String(v)), removeItem: (x) => m.delete(x) }, S, async (...a) => { S.porte = a; return S.code; }, () => {}, (r) => { S.route = r; }, () => ({}), { querySelectorAll: () => [] }); return { ...O, m, S }; };
  const A = tel({ profil: { pin: "x" }, code: false }), B = tel({ profil: {} });
  assert(!A.micOk() && !B.micOk() && !A.micOk("classe"), "éteint au départ");
  promesses.push((async () => {
    A.S.code = true; assert.strictEqual(await A.micAccord(), false); assert(!A.micOk() && !A.S.porte, "non au premier écran : le code n'est même pas demandé"); assert(/Google/.test(A.S.dit[1].join()) && /Internet/.test(A.S.dit[1].join()) && A.S.dit[2] === "J’accepte", "le parent sait où va la voix avant de dire oui");
    A.O.rep = true; A.S.code = false; assert.strictEqual(await A.micAccord(), false); assert(!A.micOk() && A.S.porte, "mauvais code : toujours éteint");
    A.S.code = true; assert.strictEqual(await A.micAccord(), true); assert(A.micOk() && !A.micOk("classe"), "accord du parent, sans toucher à l'espace enseignant");
    B.S.code = true; assert.strictEqual(await B.micAccord(), false); assert(!B.S.choix && !B.S.porte, "sans code : l'explication d'abord"); B.O.rep = true; B.O.choix = true; B.S.code = false; assert.strictEqual(await B.micAccord(), false); assert(B.S.porte && !B.S.choix && !B.micOk(), "calcul raté : on ne choisit pas de code");
    B.S.code = true; B.O.choix = false; assert.strictEqual(await B.micAccord(), false); assert(B.S.choix && !B.micOk() && !B.S.route, "sans code choisi, le micro reste éteint, et l'enfant ne quitte pas son exercice");
    B.O.choix = true; assert.strictEqual(await B.micAccord(), true); assert(B.micOk() && B.S.profil.pin, "calcul, code choisi, puis le micro s'allume"); B.micSet(false); /* v473 */
    B.O.rep = false; assert.strictEqual(await B.micClasse(), false); assert(!B.micOk("classe")); B.O.rep = true; await B.micClasse(); assert(B.micOk("classe") && !B.micOk(), "l'accord de la classe ne vaut pas pour l'enfant");
    for (const x of [...A.m.keys(), ...B.m.keys()]) assert(x.startsWith("cap6mic:"), "le choix ne part pas dans une sauvegarde : " + x); })());
  /* chaque micro d'enfant passe par l'accord avant toute écoute */
  const avant = (f, garde, ecoute) => { const d = js.indexOf(f), g = js.indexOf(garde, d), e = js.indexOf(ecoute, d); assert(d > 0 && g > d && e > g, f + " : l'accord vient avant l'écoute"); };
  avant("const startAserMic=async()=>{", "if(!micOk('classe')){if(await micClasse())draw();return}", "await openMicStream()"); avant("function micFor(ta){", "b.onclick=async()=>{if(!micOk()){", "sr=new SR()"); avant("const startReading=async(useMic)=>{", "if(useMic&&!micOk()){", "await openMicStream()");
  assert.strictEqual((js.match(/new SR\(\)/g) || []).length, 3, "un nouvel endroit écoute l'enfant : il lui faut l'accord du parent, et une ligne ici"); assert.strictEqual((js.match(/await openMicStream\(\)/g) || []).length, 3, "deux micros d'enfant et le message vocal du parent");
  assert(js.includes("'▶ Commencer à lire'"), "sans accord, la lecture se fait sans micro"); const p = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8"); for (const x of ["Micro de l’enfant, éteint au départ", "Sans cet accord, l’enfant fait les mêmes exercices sans micro", "l’accord des parents"]) assert(p.includes(x), "privacy.html : " + x);
});
test("166. Code parent : seulement pour le micro et l'Espace Parent, l'appli s'ouvre sans code et rien n'est perdu (v473)", () => {
  const i = js.indexOf("function aCode(){"), k = js.indexOf("/* un parent choisit son code sans quitter", i); assert(i > 0 && k > i, "bloc du code parent introuvable");
  const tel = (profil, plein) => { const base = { ...profil }, S = { profil: { ...profil } }; return { S, base, ...new Function("S", "KID", "genSalt", "hashPin", "Store", js.slice(i, k) + ";return{aCode,codeSave}")(S, "", () => "sel", async (x, v) => "p2:" + v.length, { mode: "local", patch: async (c, id, d) => { if (plein) return false; assert(c === "config" && id === "profil"); Object.assign(base, d); return true; } }) }; };
  promesses.push((async () => { const avant = { prenom: "Awa", classe: "CM2", genre: "F", rentree: "2026-09-14", trReport: { xp: 90 } }, A = tel(avant); assert(!A.aCode()); assert.strictEqual(await A.codeSave("4821"), true); assert(A.aCode());
    for (const x of Object.keys(avant)) { assert.deepStrictEqual(A.base[x], avant[x], "gardé : " + x); assert.deepStrictEqual(A.S.profil[x], avant[x], "affiché : " + x); } assert(A.base.pin && !JSON.stringify(A.base).includes("4821"), "le code n'est jamais écrit en clair");
    const B = tel({ prenom: "Yao" }, true); assert.strictEqual(await B.codeSave("4821"), false); B.S.profil = { prenom: "Yao" }; assert(B.aCode() && B.S.profil.prenom === "Yao", "téléphone plein : le code vaut jusqu'à la fermeture"); })());
  const r = js.slice(js.indexOf("function render(){setTimeout(backGuard,0)"), js.indexOf("/* ----- Vue : Aujourd'hui ----- */")); assert(r.length > 200 && !/pin|aCode/.test(r), "aucun écran de l'enfant n'attend le code (l'annulation de la v471)"); assert(js.includes("const N=3;try{$('#hello').textContent='Bienvenue dans Cap Sixième !'}"), "première ouverture en trois étapes");
  const p = js.slice(js.indexOf("function viewParent(){"), js.indexOf("/* v138 · critique F42")); assert(p.includes("if(!aCode()||(S.pReset&&pinResetOk('cap6:pin')))return S.adultOk?setupView(wrap):adultGate(wrap);"), "sans code, l'Espace Parent demande le calcul, puis fait choisir un code");
});
test("167. L'application s'ouvre sur un navigateur ancien (Chrome 67 à 85), et l'écran dit pourquoi quand elle ne peut pas (v474)", () => {
  const app = fs.readFileSync(path.join(ROOT, "dist", "app.js"), "utf8"), boot = fs.readFileSync(path.join(ROOT, "dist", "boot.js"), "utf8"), idx = fs.readFileSync(path.join(ROOT, "dist", "index.html"), "utf8"), sec = fs.readFileSync(path.join(ROOT, "dist", "cap-sixieme.html"), "utf8");
  for (const [n, t] of [["cap-sixieme.html", js], ["dist/app.js", app]]) { const m = /[)\]}\w$]\?\.[A-Za-z_$([]|[)\]}\w$"'`]\s*\?\?=?\s*[\w$("'`[{-]/.exec(t); assert(!m, `${n} : « ?. » ou « ?? » empêche l'ouverture avant Chrome 80 : ${m && t.slice(Math.max(0, m.index - 40), m.index + 40)}`); }
  assert(!/(?:querySelector(?:All)?|closest|matches)\([^)]*:(?:has|is|where)\(/.test(js), "un sélecteur :has / :is / :where dans le code arrête la page sur un navigateur ancien");
  /* les fonctions ajoutées donnent le même résultat que celles du navigateur */
  const i = js.indexOf("{const P=(o,k,f)=>"), k = js.indexOf("\n", js.indexOf("P(Blob.prototype,'text'", i)); assert(i > 0 && k > i, "bloc des navigateurs anciens introuvable"); assert(js.indexOf("replaceChildren") > i - 1, "ajoutées avant leur premier usage");
  class O {} class A {} class S {} const neuf = { Obj: {}, Element: O, Document: class {}, DocumentFragment: class {} };
  new Function("Element", "Document", "DocumentFragment", "Object", "Array", "String", "window", js.slice(i, k))(neuf.Element, neuf.Document, neuf.DocumentFragment, Object.assign(neuf.Obj, { defineProperty: Object.defineProperty }), { prototype: A.prototype, isArray: Array.isArray }, { prototype: S.prototype }, {});
  assert.deepStrictEqual(neuf.Obj.fromEntries(new Map([["a", 1], ["b", 2]])), { a: 1, b: 2 }); const l = [1, [2, [3]], []];
  const av = Array.prototype.flat; try { assert.deepStrictEqual(A.prototype.flat.call(l), [1, 2, [3]]); assert.deepStrictEqual(A.prototype.flatMap.call([1, 2], (x) => [x, x * 2]), [1, 2, 2, 4]); } finally { assert.strictEqual(Array.prototype.flat, av); }
  for (const [t, r] of [["a1b22", /\d+/g], ["abc", /x*/g], ["été 3 ", /(\p{L}+) (\d)/gu]]) assert.deepStrictEqual([...S.prototype.matchAll.call(t, r)].map((x) => [...x, x.index]), [...t.matchAll(r)].map((x) => [...x, x.index]));
  const noeud = { enfants: [1, 2], get lastChild() { return this.enfants[this.enfants.length - 1]; }, removeChild() { this.enfants.pop(); }, append(...n) { this.enfants.push(...n); } }; O.prototype.replaceChildren.call(noeud, "x", "y"); assert.deepStrictEqual(noeud.enfants, ["x", "y"]);
  assert(!/[{;"'`\s]inset:0[;}"'`]/.test(app) && !/[{;"'`\s]inset:0[;}"'`]/.test(idx) && idx.includes("top:0;right:0;bottom:0;left:0"), "inset écrit en top/right/bottom/left dans les fichiers servis");
  /* boot.js passe avant le code, dans les deux pages, et reste lisible par un très vieux navigateur */
  assert(idx.indexOf("./boot.js?v=") < idx.lastIndexOf('<script src="./app.js?v='), "boot.js d'abord dans index.html"); assert(/<script src="\.\/boot\.js\?v=\d+"><\/script><script>/.test(sec), "boot.js dans la page de secours"); assert(!/=>|`|\b(?:let|const)\b/.test(boot.replace(/'[^'\n]*'/g, "''")), "boot.js en ancien JavaScript"); assert(html.includes('id="capAttente"'));
  const joue = (o) => { const vu = [], ev = {}, sess = new Map(o.sess || []), D = { readyState: "complete", createElement: (n) => ({ n, style: {}, appendChild(e) { vu.push(e); } }), getElementById: () => null, body: { appendChild() {} } }, L = { search: "", hash: "", pathname: o.page || "/", replace: (u) => { L.va = u; } }; const files = [];
    new Function("window", "document", "sessionStorage", "location", "setTimeout", "navigator", "BigInt", "RegExp", boot + ";window.capFb=capFb")(Object.assign(ev, { addEventListener: (n, f) => { ev.erreur = f; } }), D, { getItem: (x) => sess.get(x) || null, setItem: (x, v) => sess.set(x, v), removeItem: (x) => sess.delete(x) }, L, (f) => files.push(f), { userAgent: "Mozilla/5.0 (Linux; Android 8.0.0; BRAVIA) Chrome/65.0 Safari" }, o.vieux ? undefined : BigInt, RegExp);
    if (o.err) ev.erreur(o.err); ev.capFb(); return { texte: vu.map((e) => e.textContent).join(" | "), va: L.va }; };
  let r = joue({ vieux: 1 }); assert(/trop ancien/.test(r.texte) && /Mets à jour Chrome/.test(r.texte) && /Chrome 65/.test(r.texte) && /Android 8\.0\.0/.test(r.texte) && !r.va, "trop ancien : dit tout de suite, sans télécharger la page de secours");
  r = joue({}); assert(!r.texte && /cap-sixieme\.html/.test(r.va), "premier échec : page de secours"); r = joue({ page: "/cap-sixieme.html", err: { target: { tagName: "SCRIPT" } } }); assert(/Reconnecte-toi/.test(r.texte) && !r.va, "code non reçu : pas de boucle, message sur la connexion");
  r = joue({ page: "/cap-sixieme.html", err: { message: "Uncaught TypeError: x" } }); assert(/n’a pas pu s’ouvrir/.test(r.texte) && /TypeError: x/.test(r.texte), "autre erreur : montrée à l'écran");
});
test("169. Le cadeau de Zézé : un seul toucher, les étoiles enregistrées avant la fête, une vraie carte de l'album, et rien ne se perd (v476)", () => {
  const i = js.indexOf("/* ── v476-cadeau ── */"), k = js.indexOf("/* les paillettes : elles jaillissent", i); assert(i > 0 && k > i, "bloc du cadeau introuvable"); const b = js.slice(i, k);
  /* la carte montrée : celle du jour, sinon une ancienne qui change chaque jour, jamais une carte pas encore gagnée */
  const A = Array.from({ length: 32 }, (_, n) => ({ n: "c" + n, f: "Culture" })), f = b.slice(b.indexOf("function cadeauCarte(){"), b.indexOf("function cadeauOuvre("));
  const carte = (n, S, ds = "2027-01-04") => new Function("ALBUM", "S", "today", "albumBrut", "stats", "albumOrder", "albumExam", "pYmd", f + ";return cadeauCarte()")(A, Object.assign({ jours: [], entr: [] }, S), () => ds, () => n, () => ({ sessions: n }), () => A.map((_, q) => 31 - q), (e) => e.lecon === "EXAM", (d) => Date.parse(d));
  const jour = { jours: [{ date: "2027-01-04", fini: true }] };
  assert.strictEqual(carte(0, jour), null, "aucune carte gagnée : les étoiles seules"); let c = carte(7, jour); assert(c.neuve && c.a.n === "c25" && c.n === 7, "la carte gagnée aujourd'hui");
  assert(carte(7, { entr: [{ date: "2027-01-04", lecon: "EXAM" }] }).neuve, "un sujet CEPE réussi donne aussi sa carte"); c = carte(40, jour); assert(!c.neuve && c.n === 32, "album complet : une ancienne carte");
  for (const n of [1, 2, 5, 31]) for (let d = 4; d < 29; d++) { const x = carte(n, {}, "2027-01-" + String(d).padStart(2, "0")); assert(!x.neuve && +x.a.n.slice(1) > 31 - n, "une carte pas encore gagnée est montrée"); }
  assert(new Set([4, 5, 6, 7, 8].map((d) => carte(32, {}, "2027-01-0" + d).a.n)).size === 5, "une carte différente chaque jour");
  /* un toucher, un seul gain ; d'abord l'enregistrement, ensuite l'éclatement */
  assert(b.includes("boite.onclick=()=>{if(etat==='ferme')ouvre()}") && b.includes("async function ouvre(){etat='attend'"), "les touchers suivants ne donnent rien de plus");
  const o = b.slice(b.indexOf("async function ouvre(){"), b.indexOf("function eclate(C){")); assert(o.indexOf("await Store.put(") > 0 && o.indexOf("await Store.put(") < o.indexOf("eclate(C)") && o.includes("questsState().chest||"), "étoiles enregistrées d'abord"); assert(o.includes("if(!ok){etat='ferme'"), "pas d'étoiles enregistrées : le cadeau reste fermé, et le dit");
  assert.strictEqual(js.split("lecon:'COFFRE_JOUR'").length, 2, "un seul endroit donne le cadeau du jour"); assert(!/Math\.random/.test(b), "pas de tirage au sort dans ce que l'enfant gagne");
  assert(b.includes("if(!calme){const r=boite") && b.includes("calme?0:1750"), "animations réduites : tout est là tout de suite, sans paillettes");
  /* le cadeau s'ouvre sans Internet */
  const H = sw.slice(sw.indexOf("const HOME_IMG"), sw.indexOf("]", sw.indexOf("const HOME_IMG"))); for (const x of ["ouvert", "couvercle"]) assert(H.includes(`"./images_cadeau/cadeau_${x}.webp"`) && b.includes(`./images_cadeau/cadeau_${x}.webp`) && fs.existsSync(path.join(ROOT, `images_cadeau/cadeau_${x}.webp`)), "image du cadeau absente de l'installation : " + x);
});
test("171. Cadre de mise à jour : sur l'accueil seulement, jamais pendant une activité, et seulement si la nouvelle version est entière (v478)", () => {
  const i = js.indexOf("/* ── v478-maj ── */"), k = js.indexOf("try{document.head.append(h('style',{id:'v478maj'}", i); assert(i > 0 && k > i, "bloc du cadre introuvable"); const b = js.slice(i, k);
  /* quand peut-il venir ? */
  const libre = (o = {}) => { const S = Object.assign({ route: "aujourdhui", todayTab: "jour", _rendered: true }, o.S); return new Function("S", "document", "ecranBusy", "needOnboard", "ecranLast", b + ";return majLibre()")(S, { visibilityState: o.vue || "visible", querySelector: () => o.fenetre || null, activeElement: { tagName: o.champ || "BODY" } }, () => !!o.film, () => !!o.accueil, Date.now() - (o.doigt || 5000)); };
  assert.strictEqual(libre(), true, "sur l'accueil, au calme");
  for (const [n, o] of Object.entries({ quiz: { S: { quiz: {} } }, resultat: { S: { result: {} } }, redaction: { S: { redacOpen: true } }, parent: { S: { route: "parent" } }, maitre: { S: { route: "maitre" } }, cine: { S: { todayTab: "cine" } }, demarrage: { S: { booting: true } }, chargement: { S: { _rendered: false } }, film: { film: 1 }, "premier écran": { accueil: 1 }, "jeu ou fenêtre": { fenetre: {} }, "champ en cours": { champ: "INPUT" }, "écran caché": { vue: "hidden" }, "doigt sur l'écran": { doigt: 200 } })) assert.strictEqual(libre(o), false, "le cadre couperait : " + n);
  /* les mêmes boutons que demandé, et « Plus tard » tient jusqu'au lendemain */
  assert(b.includes("'Plus tard'") && b.includes("'Mettre à jour'") && b.includes("S.majTard=today()") && b.includes("S.majTard===today()"), "Plus tard");
  assert(b.includes("if(await majEntiere()&&majLibre())majCadre()"), "copie entière vérifiée, puis l'écran relu");
  assert(js.includes("S.updateReady=true;majGuette();") && js.includes("h('button',{class:'btn',onclick:majLance},'Mettre à jour')"), "le cadre guette ; la carte de l'accueil reste");
  assert(/G5_MODAL_IDS=\[[^\]]*'majOv'\]/.test(js) && js.includes("||!!document.getElementById('majOv')||") && js.includes("document.querySelector('#majOv [data-close]')"), "focus, Échap et retour du téléphone");
  /* page, app.js ou boot.js absent : pas de cadre */
  promesses.push((async () => { const essai = (absent) => new Function("caches", "navigator", "g45VerNum", "MessageChannel", "setTimeout", b + ";return majEntiere()")({ open: async (n) => { assert.strictEqual(n, "cap6-offline-v999"); return { match: async (u) => (absent && u.includes(absent) ? undefined : {}) }; } }, { serviceWorker: { controller: { postMessage: (m, [p]) => p.f({ data: { v: "cap6-offline-v999" } }) } } }, (s) => +/v(\d+)/.exec(s)[1], function () { const q = this; this.port1 = {}; this.port2 = { f: (e) => q.port1.onmessage(e) }; }, () => 0);
    assert.strictEqual(await essai(), true, "version entière"); for (const f of ["index.html", "app.js?v=999", "boot.js?v=999"]) assert.strictEqual(await essai(f), false, "cadre montré sans " + f); })());
});
test("178. Temps par jour : 45 minutes au départ, la fenêtre passe devant les jeux, l'enfant ne s'ajoute plus de temps seul (v483)", () => {
  const i = js.indexOf("const ECRAN_DEF="), k = js.indexOf("function ecranOverlay(kind){", i), f = js.indexOf("function ecranCard(){", k); assert(i > 0 && k > i && f > k, "bloc du temps par jour introuvable");
  const b = js.slice(i, k), ov = js.slice(k, f), carte = js.slice(f, js.indexOf("/* ===== Rappels doux", f));
  assert(b.startsWith("const ECRAN_DEF={max:45,"), "45 minutes au départ");
  const z = (c) => +(new RegExp("\\" + c + "\\{[^}]*z-index:(\\d+)").exec(html) || [])[1]; assert(z(".ecran-ov") > z(".gameOv") && z(".ecran-ov") < 10050, "devant les jeux, derrière la demande du code parent");
  assert(!/aucun code parent configuré/.test(js) && ov.includes("aCode()?parentGate(") && ov.includes("await parentGate('Ensuite, vous choisirez votre code parent.'") && ov.includes("&&await codeFenetre("), "jamais de temps en plus sans un adulte");
  assert.strictEqual((ov.match(/if\(!await parent\(/g) || []).length, 2, "les deux boutons du parent passent par la même porte");
  assert(js.includes("'ecranOv','majOv'];") && carte.includes("ecran-carte") && js.includes("w.querySelector(':scope>section.card');if(ref)ref.after(c)"), "clavier tenu dans la fenêtre ; carte en haut de l'Espace Parent");
  /* le déroulé : limite, exercice fini, jeu, cadeau, lendemain */
  const monde = (S0, o = {}) => { const S = Object.assign({ loaded: { size: 1 }, route: "aujourdhui", todayTab: "jour" }, S0), W = { S, jeu: null, min: 0, t: 1e12, cb: null, vues: [], dits: [] }, LS = { get: (x) => (x === "cap6:ecranCfg" ? o.cfg : x === "cap6:ecran" ? { J: W.min * 60 } : null), set() {} };
    const D = { visibilityState: "visible", addEventListener() {}, getElementById: () => null, querySelectorAll: (q) => (q === ".gameOv" && W.jeu ? [W.jeu] : []), querySelector: () => null };
    W.voir = new Function("S", "W", "LS", "document", "Date", "KID", "COLS", "today", "needOnboard", "isCineVideoActive", "cbSeqGet", "toast", "ecranOverlay", b + ";return ()=>{ecranOvOn=false;const n=W.vues.length;ecranCheck();return W.vues.length>n?W.vues[n]:''}")(S, W, LS, D, Object.assign(function () { return { getHours: () => 12, getMinutes: () => 0 }; }, { now: () => W.t }), "", [1], () => "J", () => false, () => false, () => W.cb, (x) => W.dits.push(x), (x) => W.vues.push(x)); return W; };
  const M = 60000; let w = monde({}); w.min = 44; assert.strictEqual(w.voir(), ""); w.min = 45; assert.strictEqual(w.voir(), "max", "accueil : la fenêtre vient");
  w = monde({}, { cfg: { max: 60 } }); w.min = 50; assert.strictEqual(w.voir(), "", "le choix déjà fait par un parent est gardé"); w = monde({}, { cfg: { max: 0 } }); w.min = 500; assert.strictEqual(w.voir(), "", "pas de limite");
  w = monde({ quiz: { mode: "jour" } }); w.min = 45; assert.strictEqual(w.voir(), ""); assert.strictEqual(w.dits.length, 1, "prévenu une fois"); w.t += 60 * M; assert.strictEqual(w.voir(), "", "l'exercice ouvert se finit"); w.S.result = {}; assert.strictEqual(w.voir(), "", "le résultat se lit"); w.S.result = null; w.S.quiz = { mode: "entr" }; assert.strictEqual(w.voir(), "max", "pas de nouvel exercice"); assert.strictEqual(w.dits.length, 1);
  w = monde({}); w.jeu = { id: "marcheOv" }; w.min = 45; assert.strictEqual(w.voir(), ""); w.t += 4 * M; assert.strictEqual(w.voir(), ""); w.t += 2 * M; assert.strictEqual(w.voir(), "max", "un jeu : 5 minutes au plus");
  w = monde({}); w.jeu = { id: "marcheOv" }; w.min = 45; w.voir(); w.jeu = { id: "oieView" }; assert.strictEqual(w.voir(), "max", "pas d'autre jeu"); w = monde({ quiz: {} }); w.min = 45; w.voir(); w.S.result = {}; w.voir(); w.jeu = { id: "cadeauOv" }; assert.strictEqual(w.voir(), "", "le cadeau de la journée finie s'ouvre");
  w = monde({ route: "parent", parentOk: true }); w.min = 90; assert.strictEqual(w.voir(), "", "jamais devant le parent"); w.S.parentOk = false; assert.strictEqual(w.voir(), "max");
  w = monde({ quiz: { cbSeq: 1 } }); w.cb = { i: 0, ids: [1, 2] }; w.min = 45; w.voir(); w.S.quiz = null; w.cb = { i: 1, ids: [1, 2], pauseEnd: w.t + 10 * M }; assert.strictEqual(w.voir(), "", "repos du CEPE blanc"); w.S.quiz = { cbSeq: 1 }; assert.strictEqual(w.voir(), "", "épreuve suivante"); w.S.quiz = null; w.t += 21 * M; assert.strictEqual(w.voir(), "max");
});
test("172. Effacer les données d'un enfant : tout ce qui est à lui, rien de ce qui est aux autres (v480)", () => {
  const i = js.indexOf("/* ── v480-efface ── */"), k = js.indexOf("function effFige(){", i); assert(i > 0 && k > i, "bloc de l'effacement introuvable");
  const Y = "emp1abcd2", F = "emq9zzz01", O = "emn5orph7";
  const tel = (ids, kid = "", coquille) => { const m = new Map(), st = { get length() { return m.size; }, key: (n) => [...m.keys()][n], getItem: (x) => (m.has(x) ? m.get(x) : null), setItem: (x, v) => { m.set(x, String(v)); }, removeItem: (x) => { m.delete(x); } };
    const LS = { get: (x) => JSON.parse(st.getItem(x)), set: (x, v) => st.setItem(x, JSON.stringify(v)), del: (x) => st.removeItem(x) };
    const pour = (id, n) => { const a = id ? "@" + id : "", t = id ? "-" + id : ""; for (const x of ["cap6:jours" + t, "cap6:redactions" + t, "cap6:parentVoice" + t, "cap6:saison:noel:2026" + t, "cap6:badgesWon" + a, "cap6:fcfaBest" + a + "|CM2", "cap6:draft:2026-12-31" + a, "cap6:ran:" + id + ":M1", "cap6:pbnr:" + id, "cap6:mot:" + id + ":2026-12-31", "cap6cnt:j" + a]) LS.set(x, n); m.set("cap6cnt:id" + a, "p" + n.toLowerCase() + "0000000"); };
    const cfg = { profil: coquille ? { efface: 1, de: "Maman", pin: "c", salt: "s" } : { prenom: "Awa", classe: "CM2", de: "Maman", rentree: "2026-09-14", pin: "c", salt: "s" }, famille: { date: "x", scores: [{ nom: "Awa" }, { nom: "Yao" }, { nom: "Papa" }] }, enfants: { list: ids.map((id) => ({ id, prenom: id === Y ? "Yao" : "Fatou" })) } };
    if (!coquille) { pour("", "Awa"); cfg.recompenses = { q: "Awa" }; cfg.carnet = { q: "Awa" }; } for (const id of ids) { pour(id, id === Y ? "Yao" : "Fatou"); cfg["profil-" + id] = { prenom: id === Y ? "Yao" : "Fatou" }; cfg["avatar-" + id] = { q: id }; } pour(O, "Kone"); cfg["journal-" + O] = { q: "Kone" };
    LS.set("cap6:config", cfg); LS.set("cap6:tournoiScores", [{ nom: "awa " }, { nom: "Papa" }]); for (const x of ["cap6:aserClasse", "cap6:mpin:v1", "cap6:pin:fail", "cap6:theme", "cap6:onb:v1", "cap6content:v1", "cap6cnt:off", "cap6mic:ok"]) LS.set(x, 1); if (kid) m.set("cap6:enfant", kid);
    const B = new Function("localStorage", "sessionStorage", "LS", "effPut", "KID", "TOUR_KEY", "ONB_KEY", "navigator", "cloudReq", js.slice(i, k) + ";return{effEnfant,effTout,effCles,effRestes,effNumero,effToutesCles}")(st, { length: 0, key() {}, removeItem() {} }, LS, (x, v) => { if (tel.plein) return false; st.setItem(x, v); return true; }, kid, "cap6:tournoiScores", "cap6:onb:v1", {}, null);
    return { m, LS, B, tout: () => JSON.stringify([...m]) }; };
  const reste = (T, avant, id) => { for (const [x, v] of avant) if (x.includes(id)) assert.strictEqual(T.m.get(x), v, "touché à tort : " + x); };
  /* un frère : ses clés sous les trois formes, sa fiche, et rien d'autre */
  let T = tel([Y, F], Y), av = new Map(T.m), r = T.B.effEnfant(Y); assert(!T.tout().replace(/cap6cnt:oubli.*/, "").includes(Y) && !/Yao/.test(T.tout()), "il reste des traces de Yao"); reste(T, av, F); reste(T, av, O); for (const [x, v] of av) if (!x.includes(Y) && !/config|tournoi|cap6:enfant/.test(x)) assert.strictEqual(T.m.get(x), v, x);
  assert(!r.vide && !T.m.has("cap6:enfant") && T.LS.get("cap6:config").profil.prenom === "Awa", "retour à l'enfant principal"); assert.deepStrictEqual(T.LS.get("cap6cnt:oubli"), ["pyao0000000"], "numéro du comptage à effacer en ligne");
  /* l'enfant principal, qui n'a pas de numéro : les frères gardent leurs progrès, le code parent et les réglages de la famille */
  T = tel([Y, F]); av = new Map(T.m); r = T.B.effEnfant(""); assert(!/Awa|awa /.test(T.tout()), "il reste des traces d'Awa"); for (const id of [Y, F, O]) reste(T, av, id);
  const c = T.LS.get("cap6:config"); assert.deepStrictEqual(c.profil, { efface: 1, de: "Maman", rentree: "2026-09-14", pin: "c", salt: "s" }); assert.strictEqual(T.m.get("cap6:enfant"), Y); assert.strictEqual(c.famille.scores.length, 2); assert(!r.vide);
  for (const x of ["cap6:aserClasse", "cap6:mpin:v1", "cap6:theme", "cap6:onb:v1", "cap6content:v1", "cap6cnt:off", "cap6mic:ok"]) assert(T.m.has(x), "réglage perdu : " + x);
  /* le dernier enfant : l'appli redevient neuve, l'enseignant garde son espace */
  for (const [ids, id, coq] of [[[], "", false], [[Y], Y, true]]) { T = tel(ids, id, coq); r = T.B.effEnfant(id); assert(r.vide && !T.LS.get("cap6:config").profil, "première ouverture"); for (const x of ["cap6:onb:v1", "cap6mic:ok", "cap6:enfant", "cap6:pin:fail"]) assert(!T.m.has(x), "resté : " + x); assert(T.m.has("cap6:aserClasse") && !/Awa|Yao|Maman/.test(T.tout())); }
  /* traces d'un enfant « retiré » autrefois ; un mot ordinaire n'est pas un numéro d'enfant */
  T = tel([Y]); assert.deepStrictEqual(T.B.effRestes(T.B.effToutesCles({ length: 1, key: () => "cap6:jours-" + O }), ["journal-" + O, "profil-" + Y], [Y]), [O]); assert.strictEqual(T.B.effNumero("cap6:x:encourage"), ""); assert.strictEqual(T.B.effNumero("cap6:jours-e" + Date.now().toString(36)), "e" + Date.now().toString(36));
  /* téléphone qui refuse d'écrire : rien n'est effacé */
  T = tel([Y]); av = T.tout(); tel.plein = true; assert.throws(() => T.B.effEnfant(Y)); tel.plein = false; assert.strictEqual(T.tout(), av, "effacement à moitié");
  T = tel([Y, F]); T.B.effTout(); assert.deepStrictEqual([...T.m.keys()], ["cap6cnt:oubli"], "tout effacer");
});
test("173. Effacement : code parent avant, sauvegarde en ligne d'abord, fonctions de la base fermées aux autres (v480)", () => {
  const b = js.slice(js.indexOf("/* ── v480-efface ── */"), js.indexOf("/* ===== v332 · Compteur")); for (const f of ["effDemandeEnfant(k)", "effDemandeTout()", "effDemandeCompte()"]) { const x = b.slice(b.indexOf("function " + f)), g = x.indexOf("parentGate("), e = Math.min(...["effEnLigne(", "effCompte()", "effEnfant(", "effTout("].map((n) => x.indexOf(n)).filter((n) => n > 0)); assert(g > 0 && g < e, f + " : le code parent vient avant"); }
  const d = b.slice(b.indexOf("function effDemandeEnfant(")); assert(d.indexOf("await effEnLigne(") < d.indexOf("effEnfant(k.id)"), "en ligne d'abord, pour pouvoir le dire si cela échoue"); assert(!html.includes("'Retirer '+k.prenom"), "l'ancien « Retirer » laissait tout sur le téléphone");
  assert(js.includes("const KID=(()=>{") && js.includes("c.profil.efface&&!c.profil.prenom"), "enfant principal effacé : un autre s'ouvre"); assert(js.includes("#effOv [data-close]"), "le retour du téléphone ferme la fenêtre");
  const sql = fs.readFileSync(path.join(ROOT, "supabase/migrations/20270101100000_cap6_effacement.sql"), "utf8"); for (const x of ["delete from public.cap6_presence where appareil = p_appareil", "v_id uuid := auth.uid()", "delete from auth.users where id = v_id", "revoke execute on function public.cap6_supprimer_compte() from public, anon", "grant execute on function public.cap6_supprimer_compte() to authenticated", "from public.cap6_admins"]) assert(sql.includes(x), "migration : " + x); assert.strictEqual((sql.match(/set search_path = ''/g) || []).length, 2);
  const p = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8"); for (const x of ['id="effacer"', 'id="contact"', "Tout effacer", "Supprimer mon compte en ligne", "la classe de l’élève"]) assert(p.includes(x), "privacy.html : " + x);
});
test("174. Mentions légales : responsable, destinataires, durées, droits, et jamais de champ vide en ligne", () => {
  const p = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8"); for (const x of ['id="mentions"', "responsable des données", "ARTCI", "2013-450", "serveurs en Irlande", "Union européenne", "aux États-Unis", "Compte facultatif", 'id="droits"']) assert(p.includes(x), "privacy.html : " + x); assert(!/sans(<[^>]+>| )*compte\b/i.test(p) && !p.includes("aucune donnée n’est partagée avec des tiers"), "privacy.html : le compte parent existe, ne pas écrire « sans compte »");
  const b = fs.readFileSync(path.join(ROOT, "scripts/build.js"), "utf8"); assert(b.includes('process.env.VERCEL_ENV === "production"') && b.includes('includes("[À COMPLÉTER")'), "la mise en ligne doit refuser un champ vide");
});
test("179. Page légale : le temps par jour est annoncé, avec la durée que le code applique", () => {
  const p = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8"); assert(p.includes('id="temps-par-jour"') && p.includes('href="#temps-par-jour"') && (p.match(/temps par jour/gi) || []).length >= 5, "privacy.html : temps par jour");
  const n = /while\(keys\.length>(\d+)\)delete L\[keys\.shift\(\)\];LS\.set\(ecranK\('ecran'\),L\)/.exec(js); assert(n && (p.match(new RegExp(n[1] + " derniers jours d’utilisation", "g")) || []).length === 2, "la durée écrite doit être celle du code");
  const e = /const EFF_APPAREIL=(\/.+?\/);/.exec(js); assert(e && !new Function("return " + e[1])().test("cap6:ecran"), "« Effacer » un enfant doit effacer aussi son temps par jour");
});
test("175. Voix de Zézé : l'empreinte de l'adresse IP s'efface seule, et la limite par heure marche toujours", () => {
  const p = fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8"); assert((p.match(/effacée automatiquement, au plus tard environ 3 jours après/g) || []).length === 2 && !p.includes("sa durée de conservation n’est pas fixée"), "privacy.html : durée de l'empreinte");
  const fichier = path.join(ROOT, "api", "voix.js"), code = fs.readFileSync(fichier, "utf8");
  const H = (d) => new Date(Date.now() - d * 36e5).toISOString().slice(0, 13);
  /* faux Blob de Vercel : écriture conditionnelle, liste, suppression ; faux ElevenLabs */
  const neuf = (env, o = {}) => {
    const M = new Map(), puts = [], dels = []; let e = 0, sons = 0;
    const blob = {
      get: async (c) => { const x = M.get(c); return x ? { statusCode: 200, stream: new Response(x.b).body, blob: { etag: x.e } } : null; },
      put: async (c, b, opt) => { const x = M.get(c); if (x && opt.allowOverwrite === false) throw new Error("already exists"); if (opt.ifMatch && (!x || x.e !== opt.ifMatch)) throw new Error("precondition failed"); M.set(c, { b, e: "e" + ++e }); puts.push([c, opt]); },
      list: async (q) => { if (o.panne) throw new Error("panne"); const L = [...M.keys()].filter((c) => c.startsWith(q.prefix)).sort(), i = +q.cursor || 0, n = o.page || q.limit; return { blobs: L.slice(i, i + n).map((pathname) => ({ pathname })), hasMore: i + n < L.length, cursor: String(i + n) }; },
      del: async (L) => { for (const c of L) { M.delete(c); dels.push(c); } }
    };
    for (const c of o.avant || []) M.set(c, { b: "{}", e: "e" + ++e });
    const m = { exports: {} };
    new Function("module", "exports", "require", "process", "fetch", "console", code)(m, m.exports, (n) => (n === "@vercel/blob" ? blob : require(n)), { env: Object.assign({ ELEVENLABS_API_KEY: "x", ELEVENLABS_VOICE_ZEZE: "v", BLOB_READ_WRITE_TOKEN: "b" }, env) }, async () => { sons++; return o.tts ? new Response("", { status: o.tts }) : new Response(Buffer.alloc(900)); }, { log() {}, warn() {} });
    const dire = async (t, ip) => { const r = { setHeader() {}, end(x) { this.corps = x; } }; await m.exports({ method: "GET", url: "/api/voix?t=" + encodeURIComponent(t), headers: { "x-cap6-voix": "1", "x-real-ip": ip } }, r); return r.statusCode; };
    return { M, puts, dels, dire, sons: () => sons };
  };
  const vieux = [`voix/_ip/${H(200)}/${"a".repeat(24)}.json`, `voix/_ip/${H(30)}/${"b".repeat(24)}.json`, `voix/_ip/${H(3)}.json`], gardes = [`voix/_ip/${H(1)}.json`, "voix/_usage/2026-12.json", "voix/ab/ab.mp3", "voix/_ip/autre.txt"];
  promesses.push((async () => {
    const A = neuf({ VERCEL_ENV: "production", VOIX_IP_HOUR: "2" }, { avant: vieux.concat(gardes), page: 2 });
    assert.deepStrictEqual([await A.dire("Le chat dort.", "1.1.1.1"), await A.dire("Le chien mange.", "1.1.1.1"), await A.dire("Le singe saute.", "1.1.1.1"), await A.dire("Le singe saute.", "2.2.2.2"), await A.dire("Le chat dort.", "1.1.1.1")], [200, 200, 429, 200, 200], "limite par adresse, autre adresse servie, phrase déjà créée servie");
    assert.strictEqual(A.sons(), 3); for (const c of gardes) assert(A.M.has(c), "à garder : " + c);
    for (const c of vieux) assert(!A.M.has(c), "à effacer : " + c);
    const ip = A.puts.filter(([c]) => c.startsWith("voix/_ip/")), reste = A.puts.filter(([c]) => !c.startsWith("voix/_ip/"));
    assert(ip.length === 3 && ip.every(([c, q]) => q.ttlDays === 1 && /^voix\/_ip\/[\dT-]{13}\.json$/.test(c)), "chaque écriture d'empreinte part seule, sans empreinte dans le nom"); assert(reste.length === 6 && reste.every(([, q]) => q.ttlDays === undefined), "sons et compteur du mois gardés");
    /* deux instances : la limite tient aussi par Blob */
    const B = neuf({ VERCEL_ENV: "production", VOIX_IP_HOUR: "1" }); await B.dire("Le chat dort.", "1.1.1.1"); const C = neuf({ VERCEL_ENV: "production", VOIX_IP_HOUR: "1" }); for (const [k, x] of B.M) if (k.includes("_ip")) C.M.set(k, x);
    assert.strictEqual(await C.dire("Le chien mange.", "1.1.1.1"), 429, "limite partagée entre instances");
    /* un aperçu n'efface rien ; une panne du ménage ne coupe pas la voix ; un échec d'ElevenLabs rend la place */
    const D = neuf({ VERCEL_ENV: "preview" }, { avant: vieux }); assert.strictEqual(await D.dire("Le chat dort.", "1.1.1.1"), 200); assert(D.dels.length === 0 && vieux.every((c) => D.M.has(c)), "aperçu : rien effacé");
    const E = neuf({ VERCEL_ENV: "production" }, { avant: vieux, panne: 1 }); assert.strictEqual(await E.dire("Le chat dort.", "1.1.1.1"), 200);
    const F = neuf({ VERCEL_ENV: "production" }, { tts: 500 }); assert.strictEqual(await F.dire("Le chat dort.", "1.1.1.1"), 503); const fi = F.puts.filter(([c]) => c.startsWith("voix/_ip/")); assert(fi.length === 2 && fi.every(([, q]) => q.ttlDays === 1) && Object.values(JSON.parse(fi[1][0] && F.M.get(fi[1][0]).b).h).join() === "0", "place rendue, suppression automatique gardée");
  })());
});
test("176. Tableau d'aide du Marché : calculs justes, méthode de la classe, jamais la réponse de l'exercice (v490)", () => {
  const i = js.indexOf("const TB_R=["), k = js.indexOf("/* le dessin d'une ligne", i), a = js.indexOf("const MZ_CLIENTS=["), b = js.indexOf("function mzOuvert()", a); assert(i > 0 && k > i && b > a, "bloc du tableau introuvable");
  const nf = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, " "), net = (t) => t.replace(/[\u00a0 ](?=\d{3}(?!\d))/g, "").replace(/\u00a0/g, " ");
  const M = new Function("nf", js.slice(i, k) + js.slice(a, b) + "return{mzNiveau,mzTirage,mzAide,mzBloc,tbAdd,tbSub,tbMul,tbDiv}")(nf);
  const lu = (r) => +r.slice().reverse().join(""), fin = (L) => L[L.length - 1].f;
  const juste = (t, ou) => { for (const m of net(t).matchAll(/((?:\d+ [+−×÷] )+)(\d+)(?: de retenue)? = (\d+)/g)) assert.strictEqual(new Function("return " + (m[1] + m[2]).replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/"))(), +m[3], "calcul faux : " + m[0] + " · " + ou); };
  for (let x = 25; x <= 5000; x += x < 1000 ? 25 : 175) for (let y = 25; y < x; y += y < 500 ? 25 : 325) {
    assert.strictEqual(lu(fin(M.tbAdd(x, y)).r), x + y); for (const c of [true, false]) { const L = M.tbSub(x, y, c); assert.strictEqual(lu(fin(L).r), x - y, `${x} − ${y}`); L.forEach((l) => juste(l.t, `${x} − ${y}`)); }
  }
  for (let p = 25; p <= 1500; p += 25) for (const q of [2, 3, 4, 5, 6]) { assert.strictEqual(lu(fin(M.tbMul(p, q)).r), p * q); assert.strictEqual(+fin(M.tbDiv(p * q, q)).q, p); }
  let g = 7; const alea = () => (g = (g * 48271) % 2147483647) / 2147483647;
  for (const cl of ["CE1", "CE2", "CM1", "CM2"]) for (let sem = 1; sem <= 34; sem += 3) for (const o of [{}, { pro: true, rem: true }]) {
    const N = M.mzNiveau(cl, sem, o), ce = cl[1] === "E"; for (let t = M.mzTirage(N, alea), n = 0; n < 5; n++) {
      const x = t(n), ou = `${cl} semaine ${sem} : ${x.cle}`, E = M.mzAide(x, N, cl), res = { mul: x.L[0].q * x.L[0].prix, add: x.total, rend: x.but, part: x.L[0].prix, reste: x.total, pose: x.but };
      assert(E.length && E[E.length - 1].k === "pose" && (!x.don || E.some((e) => e.k === "rend")) && (x.L[0].q < 2 || E.some((e) => e.k === "mul")), "étape oubliée " + ou);
      for (const e of E) { const T = [e.ex, ...e.lignes.map((l) => l.t), e.fin, e.toi]; T.forEach((s) => { juste(s, ou); assert(!/undefined|NaN|null/.test(s), s + ou); });
        assert(+(net(e.fin).match(/(\d+) F/) || [])[1] !== res[e.k], "l'exemple donne la réponse " + e.k + " " + ou); const m = [...net(e.ex + " " + e.fin).matchAll(/(\d+) F/g)].map((v) => +v[1]); assert(!m.includes(x.but), "l'exemple montre la somme à donner " + e.k + " " + ou); if (e.k === "rend") assert(!x.L.some((l) => l.prix === m[0]), "l'exemple de monnaie reprend un prix de l'étal " + ou); assert(e.lignes.length < 6, "trop long " + ou);
        assert(!e.lignes.some((l) => (ce ? /10 en haut/ : /casse/).test(l.t)), "méthode d'une autre classe " + ou); if (N.sansRet && e.k === "add") assert(!e.lignes.some((l) => /retien/.test(l.t)), "retenue avant la leçon " + ou); if (N.sansEmp && e.k === "rend") assert(!e.lignes.some((l) => /casse/.test(l.t)), "emprunt avant la leçon " + ou); }
      if (x.don) assert.strictEqual(M.mzBloc(x, x.total), "rend", "prix posé au lieu de la monnaie " + ou); else if (x.L[0].q > 1 && !x.extra && x.L[0].prix !== x.total) assert(["mul", "add"].includes(M.mzBloc(x, x.L[0].prix)), "un seul article payé " + ou);
    }
  }
  const z = js.slice(js.indexOf("function tbOuvre("), a); assert(!/MZ_|mzAide|\bach\b/.test(z.slice(0, z.indexOf("const TB_CSS="))), "le tableau ne dépend pas du Marché : il resservira"); assert(z.includes("ov.addEventListener('click',garde,true)"), "Retour et Échap ferment le tableau, pas le jeu");
});
Promise.all(promesses).then(testsMaj).then(testsGarde).then(() => {
  passed += 4;
  if (process.env.VERBOSE) console.log("146. Mise à jour vérifiée\n160. Téléphone presque plein\n148. Réseau faible : la version gardée s'ouvre");
console.log(`CONTROLE COMPLET OK — ${passed}/${passed} vérifications réussies.`);
}).catch((e) => { console.error("ECHEC — 146 / 148 / 160 / 164 / 165 / 166. Mise à jour : une version mélangée n'est jamais gardée (v450), et la version gardée s'ouvre avec un réseau faible (v452) :", e.message); process.exit(1); });
