#!/usr/bin/env node
/**
 * Cap Sixième — Script de build & vérification automatisé
 * Usage : node scripts/build.js
 * - Valide la syntaxe JS de cap-sixieme.html et sw.js
 * - Vérifie l'absence de confirm() natif et de médias manquants dans sw.js
 * - Génère dist/app.js, dist/index.html (?v=NNN synchronisé), dist/cap-sixieme.html et dist/sw.js
 */
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const htmlPath = path.join(ROOT, "cap-sixieme.html");
const swPath = path.join(ROOT, "sw.js");
const distDir = path.join(ROOT, "dist");

const html = fs.readFileSync(htmlPath, "utf8");
const sw = fs.readFileSync(swPath, "utf8");

// 1. Version dans sw.js
const verMatch = sw.match(/const CACHE_NAME\s*=\s*['"]cap6-offline-v(\d+)['"]/);
if (!verMatch) throw new Error("Impossible de lire CACHE_NAME dans sw.js");
const ver = verMatch[1];

// 2. Validation syntaxique JS
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) throw new Error("Bloc <script> introuvable dans cap-sixieme.html");
const js = scriptMatch[1];
new Function(js);
new Function(sw);

// 3. Garde-fous qualité
const confirms = (js.match(/\bconfirm\s*\(/g) || []).length;
if (confirms > 0) throw new Error(`Alerte qualité : ${confirms} appel(s) confirm() natif détecté(s).`);

// 4. Vérification que tous les médias listés dans IMAGE_ASSETS existent sur disque
const imgBlock = sw.match(/const IMAGE_ASSETS\s*=\s*\[([\s\S]*?)\];/);
const missing = [];
if (imgBlock) {
  for (const m of imgBlock[1].matchAll(/["'](\.\/[^"']+)["']/g)) {
    const rel = m[1].replace(/^\.\//, "");
    if (!fs.existsSync(path.join(ROOT, rel))) missing.push(rel);
  }
}
if (missing.length) {
  throw new Error(`Médias manquants sur disque (${missing.length}) : ${missing.slice(0, 5).join(", ")}`);
}

// 5. Génération de dist/
fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(path.join(distDir, "app.js"), js, "utf8");
fs.writeFileSync(path.join(distDir, "cap-sixieme.html"), html, "utf8");
fs.writeFileSync(path.join(distDir, "sw.js"), sw, "utf8");

const idxPath = path.join(distDir, "index.html");
if (fs.existsSync(idxPath)) {
  const idx = fs.readFileSync(idxPath, "utf8").replace(/app\.js\?v=\d+/g, `app.js?v=${ver}`);
  fs.writeFileSync(idxPath, idx, "utf8");
}

console.log(`BUILD OK — Cap Sixième v${ver} | JS: ${(js.length / 1024).toFixed(1)} Ko | confirm(): 0 | médias manquants: 0`);
