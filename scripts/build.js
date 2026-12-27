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
const zlib = require("zlib");
let esbuild = null;
try { esbuild = require("esbuild"); } catch (e) {}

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
// v450 · le numéro de version est écrit en tête de app.js et de boot.js : le service worker le relit avant de garder un fichier
const marque = `/*cap6 v${ver}*/`;
const appJs = marque + (esbuild
  ? esbuild.transformSync(js, { loader: "js", minify: true, target: "es2020", legalComments: "none", charset: "utf8" }).code
  : js);
if (esbuild) new Function(appJs);
new Function(sw);

// 3. Garde-fous qualité
const nativeDialogs = (js.match(/(?<![.\w])(?:confirm|alert|prompt)\s*\(/g) || []).length;
if (nativeDialogs > 0) throw new Error(`Alerte qualité : ${nativeDialogs} appel(s) confirm()/alert()/prompt() natif détecté(s).`);

// 3b. Validation de manifest.webmanifest
const mfPath = path.join(ROOT, "manifest.webmanifest");
if (!fs.existsSync(mfPath)) throw new Error("manifest.webmanifest introuvable à la racine.");
const mf = JSON.parse(fs.readFileSync(mfPath, "utf8"));
if (!mf.name || !Array.isArray(mf.icons) || !mf.icons.length) {
  throw new Error("manifest.webmanifest invalide (name ou icons manquant).");
}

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
// 4 bis (v350) · toute affiche du Ciné doit être préchargée pour le hors ligne (les scènes se gardent avec le film)
{
  const listed = new Set(imgBlock ? [...imgBlock[1].matchAll(/["']\.\/(images_cine\/[^"']+)["']/g)].map((m) => m[1]) : []);
  const dir = path.join(ROOT, "images_cine");
  const oublis = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.(jpe?g|png|webp)$/i.test(f) && !/_s\d+\./i.test(f) && !listed.has("images_cine/" + f)) : [];
  if (oublis.length) throw new Error(`Images du Ciné absentes de IMAGE_ASSETS dans sw.js (${oublis.length}) : ${oublis.slice(0, 5).join(", ")}`);
}

// 5. Génération et synchronisation de dist/
function syncTree(srcDir, dstDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.mkdirSync(dstDir, { recursive: true });
  for (const ent of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const s = path.join(srcDir, ent.name);
    const d = path.join(dstDir, ent.name);
    if (ent.isDirectory()) syncTree(s, d);
    else {
      const ss = fs.statSync(s);
      const ds = fs.existsSync(d) ? fs.statSync(d) : null;
      if (!ds || ds.size !== ss.size || ss.mtimeMs > ds.mtimeMs + 500) {
        fs.copyFileSync(s, d);
      }
    }
  }
}

fs.mkdirSync(distDir, { recursive: true });
fs.writeFileSync(path.join(distDir, "app.js"), appJs, "utf8");
// v284/v285 · page de secours : le script intégré n'est autorisé que par son empreinte SHA-256
// (plus de 'unsafe-inline'). Les navigateurs ramènent CRLF/CR à LF avant de calculer l'empreinte.
const inlineHash = require("crypto").createHash("sha256").update(js.replace(/\r\n?/g, "\n"), "utf8").digest("base64");
const fallbackHtml = html.replace(/script-src 'self' 'unsafe-inline'/, `script-src 'self' 'sha256-${inlineHash}'`);
if (fallbackHtml === html) throw new Error("CSP de cap-sixieme.html : script-src 'self' 'unsafe-inline' introuvable");
fs.writeFileSync(path.join(distDir, "cap-sixieme.html"), fallbackHtml, "utf8");
fs.writeFileSync(path.join(distDir, "sw.js"), sw, "utf8");
for (const f of ["manifest.webmanifest", "privacy.html", "thumb.png", "robots.txt", "sitemap.xml", "llms.txt", "llms-full.txt", "a-propos.html", "cepe-blanc.html", "programme-ce1.html", "programme-ce2.html", "programme-cm1.html", "programme-cm2.html", "avis.html", "avis.js", "admin.html", "admin.js", "c6a9f4e2b81d4a7093e5c1f6d28b04a7.txt", "google0b1d40b99c1de48e.html"]) {
  if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(distDir, f));
}
const imgDirs = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter((e) => e.isDirectory() && e.name.startsWith("images_"))
  .map((e) => e.name);
for (const dir of [".well-known", "fonts", "icons", "logos", "worlds", "croquis", "audio", "videos", ...imgDirs]) {
  syncTree(path.join(ROOT, dir), path.join(distDir, dir));
}

function minifyCss(css) {
  const strings = [];
  let s = css.replace(/\/\*[\s\S]*?\*\//g, "").replace(/(["'])(?:\\[\s\S]|(?!\1).)*\1/g, (m) => {
    strings.push(m);
    return `__CSSSTR_${strings.length - 1}__`;
  });
  s = s.replace(/\s+/g, " ").replace(/\s*([{}:;,>~])\s*/g, "$1").replace(/;}/g, "}").trim();
  return s.replace(/__CSSSTR_(\d+)__/g, (_, i) => strings[Number(i)]);
}

/* v452 · critique 58 C1 · capGarde : le code de cette page n'est pas arrivé. Si une autre version complète est dans le téléphone, on la rouvre
   (une seule fois par page). Sert aussi quand l'ancien service worker, encore actif, a donné la page neuve sans son code. */
const bootJs = marque + `function capGarde(){if(window.__capGarde||!window.caches)return Promise.resolve(false);window.__capGarde=1;return caches.keys().then(function(ks){var vs=ks.map(function(k){return(/^cap6-offline-v(\\d+)$/.exec(k)||[])[1]}).filter(function(v){return v&&v!=='${ver}'}).sort(function(a,b){return b-a});function essai(i){if(i>=vs.length)return false;return caches.open('cap6-offline-v'+vs[i]).then(function(c){return Promise.all(['./index.html','./app.js?v='+vs[i],'./boot.js?v='+vs[i]].map(function(u){return c.match(u)}))}).then(function(r){if(!r[0]||!r[1]||!r[2])return essai(i+1);return r[0].text().then(function(t){if(window.__capBooted)return true;if(t.indexOf('app.js?v='+vs[i]+'"')<0)return essai(i+1);document.open();document.write(t);document.close();return true})})}return essai(0)}).catch(function(){return false})}function capFb(){var k='cap6fb';try{var t=+sessionStorage.getItem(k)||0;if(Date.now()-t<60000){var d=document.createElement('div');d.style.cssText='font:17px sans-serif;padding:28px;text-align:center;max-width:420px;margin:40px auto';var h2=document.createElement('h2');h2.textContent='Mise à jour incomplète';var p=document.createElement('p');p.textContent='Reconnecte-toi à Internet, puis rouvre Cap Sixième. Tes progrès sont bien gardés.';var b=document.createElement('button');b.textContent='Réessayer';b.style.cssText='font:inherit;padding:10px 18px;border-radius:12px';b.onclick=function(){sessionStorage.removeItem(k);location.reload()};d.append(h2,p,b);document.body.textContent='';document.body.appendChild(d);return}sessionStorage.setItem(k,String(Date.now()))}catch(e){}location.replace('./cap-sixieme.html'+location.search+location.hash)}setTimeout(function(){if(!window.__capBooted)capGarde().then(function(ok){if(!ok)capFb()})},150);`;
new Function(bootJs);
fs.writeFileSync(path.join(distDir, "boot.js"), bootJs, "utf8");

const idxPath = path.join(distDir, "index.html");
const loaderTag = `<script src="./app.js?v=${ver}"></script><script src="./boot.js?v=${ver}"></script>`;
let idxHtml = html
  .replace(/script-src 'self' 'unsafe-inline'/, "script-src 'self'")
  .replace(/<script>[\s\S]*?<\/script>/, loaderTag)
  .replace(/<style>([\s\S]*?)<\/style>/g, (_, css) => `<style>${minifyCss(css)}</style>`)
  .replace("</head>", `<link rel="preload" href="./app.js?v=${ver}" as="script">\n<link rel="preload" href="./boot.js?v=${ver}" as="script">\n</head>`);
fs.writeFileSync(idxPath, idxHtml, "utf8");

const gzKB = (zlib.gzipSync(appJs).length / 1024).toFixed(1);
console.log(`BUILD OK — Cap Sixième v${ver} | HTML: ${(Buffer.byteLength(idxHtml) / 1024).toFixed(1)} Ko | JS: ${(Buffer.byteLength(appJs) / 1024).toFixed(1)} Ko (src ${(Buffer.byteLength(js) / 1024).toFixed(1)} Ko, gzip ${gzKB} Ko) | confirm(): 0 | médias manquants: 0`);
