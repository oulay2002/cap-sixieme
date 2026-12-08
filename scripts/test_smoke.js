#!/usr/bin/env node
/**
 * Cap Sixième — Suite de tests automatisés anti-régression (Smoke Tests)
 * Usage : node scripts/test_smoke.js
 */
const fs = require("fs");
const path = require("path");
const assert = require("assert");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");

let passed = 0;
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

test("Syntaxe JS & SW", () => {
  new Function(js);
  new Function(sw);
});

test("Aucun confirm() natif", () => {
  const n = (js.match(/\bconfirm\s*\(/g) || []).length;
  assert.strictEqual(n, 0, `${n} appel(s) confirm() natif restant(s)`);
});

test("Parité sujets CEPE (20 Maths & 20 Français)", () => {
  const sm = (js.match(/\{id:'SM\d+'/g) || []).length;
  const sf = (js.match(/\{id:'SF\d+'/g) || []).length;
  assert(sm >= 20, `SUJETS_MATHS insuffisant (${sm})`);
  assert(sf >= 20, `SUJETS_FR insuffisant (${sf})`);
});

test("Intégrité QCM (0 doublon, 0 choix vide)", () => {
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

test("Diction TTS mathématique (cleanForTTS & fracToFrench)", () => {
  const m = js.match(/function fracToFrench[\s\S]*?\n\}\r?\nfunction dictAudioUrl/);
  assert(m, "cleanForTTS introuvable");
  const cleanForTTS = new Function(m[0].replace(/function dictAudioUrl$/, "") + "; return cleanForTTS;")();
  assert(cleanForTTS("3/4 + 1/2").includes("3 quarts plus un demi"), "Fractions mal lues");
  assert(cleanForTTS("2 340 F").includes("2340 francs"), "Francs mal lus");
  assert(cleanForTTS("1 500 FCFA").includes("1500 francs CFA"), "FCFA mal lus");
  assert(cleanForTTS("2,5 L = ___ cL").includes("centilitres"), "Unités après blanc mal lues");
  assert(cleanForTTS("note 15/20").includes("15 sur 20"), "Notes mal lues");
});

test("Présence des 115 MP3 ivoiriens", () => {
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

test("Cohérence Service Worker (0 média manquant)", () => {
  const imgBlock = sw.match(/const IMAGE_ASSETS\s*=\s*\[([\s\S]*?)\];/);
  assert(imgBlock, "IMAGE_ASSETS introuvable");
  for (const m of imgBlock[1].matchAll(/["'](\.\/[^"']+)["']/g)) {
    const rel = m[1].replace(/^\.\//, "");
    assert(fs.existsSync(path.join(ROOT, rel)), `Média manquant : ${rel}`);
  }
});

test("Présence des nouvelles fonctions UI (Ardoise, Bilan PDF, uiConfirm)", () => {
  assert(js.includes("function scratchPadBox("), "scratchPadBox manquant");
  assert(js.includes("function openParentPrintReport("), "openParentPrintReport manquant");
  assert(js.includes("function uiConfirm("), "uiConfirm manquant");
});

console.log(`SMOKE TESTS OK — ${passed}/${passed} vérifications réussies.`);
