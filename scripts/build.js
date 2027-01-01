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

/* v474 · navigateurs anciens : « inset » n'existe pas avant Chrome 87 (fenêtres et jeux mal placés) ; écrit en top/right/bottom/left dans les fichiers servis */
const sansInset = (t) => t.replace(/(^|[{;"'`\s])inset:([^;}"'`]+)(?=[;}"'`])/g, (tout, avant, val) => {
  const v = val.trim().match(/(?:[^\s(]|\((?:[^()]|\([^()]*\))*\))+/g);
  if (!v || v.length > 4 || /\$\{/.test(val)) return tout;
  const [h, d = h, b = h, g = d] = v;
  return `${avant}top:${h};right:${d};bottom:${b};left:${g}`;
});
const html = sansInset(fs.readFileSync(htmlPath, "utf8"));
const sw = fs.readFileSync(swPath, "utf8");

// 1. Version dans sw.js
const verMatch = sw.match(/const CACHE_NAME\s*=\s*['"]cap6-offline-v(\d+)['"]/);
if (!verMatch) throw new Error("Impossible de lire CACHE_NAME dans sw.js");
const ver = verMatch[1];

// v480 · mentions légales : jamais en ligne avec un champ vide
if (process.env.VERCEL_ENV === "production" && fs.readFileSync(path.join(ROOT, "privacy.html"), "utf8").includes("[À COMPLÉTER")) throw new Error("privacy.html : mentions légales incomplètes ([À COMPLÉTER …])");

// 2. Validation syntaxique JS
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
if (!scriptMatch) throw new Error("Bloc <script> introuvable dans cap-sixieme.html");
const js = scriptMatch[1];
new Function(js);
// v450 · le numéro de version est écrit en tête de app.js et de boot.js : le service worker le relit avant de garder un fichier
// v474 · es2020 sans « ?. » ni « ?? » : le reste s'ouvre dès Chrome 67, et esbuild les ajoutait lui-même en raccourcissant le code
const marque = `/*cap6 v${ver}*/`;
const appJs = marque + (esbuild
  ? esbuild.transformSync(js, { loader: "js", minify: true, target: "es2020", supported: { "optional-chain": false, "nullish-coalescing": false }, legalComments: "none", charset: "utf8" }).code
  : js);
if (esbuild) new Function(appJs);
/* v474 · refuse de publier un code que Chrome 67 à 79 ne sait pas lire : l'enfant resterait sur « Chargement… » */
const tropNeuf = /[)\]}\w$]\?\.[A-Za-z_$([]|[)\]}\w$"'`]\s*\?\?=?\s*[\w$("'`[{-]/.exec(appJs);
if (tropNeuf) throw new Error("« ?. » ou « ?? » dans app.js : " + appJs.slice(Math.max(0, tropNeuf.index - 60), tropNeuf.index + 60));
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
let fallbackHtml = html.replace(/script-src 'self' 'unsafe-inline'/, `script-src 'self' 'sha256-${inlineHash}'`);
if (fallbackHtml === html) throw new Error("CSP de cap-sixieme.html : script-src 'self' 'unsafe-inline' introuvable");
fallbackHtml = fallbackHtml.replace("<script>", () => `<script src="./boot.js?v=${ver}"></script><script>`); // v474 · la page de secours dit aussi pourquoi elle ne s'ouvre pas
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

/* v474 · si l'application ne s'ouvre pas, l'écran dit pourquoi, au lieu de rester sur « Chargement… » (télé et tablettes de M. Niangoran, 28/12).
   Chargé AVANT app.js, donc écrit pour les très vieux navigateurs (pas de const, de =>, ni de `). Ne touche à aucun progrès. */
const capSecours = `
function capVieux(){try{new RegExp('(?<=a)b')}catch(e){return true}return typeof BigInt==='undefined'}
function capAppareil(){var u=navigator.userAgent||'',n=/(?:Chrome|CriOS|Firefox|Version)\\/(\\d+)/.exec(u),a=/(?:Android|OS|Tizen|Web0S)[ \\/]?([\\d._]+)?/.exec(u);return 'Cap ${ver} · '+(n?n[0].replace('/',' '):'navigateur inconnu')+(a?' · '+a[0].replace(/_/g,'.'):'')+(window.__capErr?' · '+String(window.__capErr).slice(0,140):'')}
function capMot(titre,texte){var d=document.createElement('div');d.style.cssText='font:17px/1.5 sans-serif;padding:28px;text-align:center;max-width:460px;margin:40px auto';
function t(n,x,s){var e=document.createElement(n);e.textContent=x;if(s)e.style.cssText=s;d.appendChild(e);return e}
t('h2',titre);t('p',texte);t('button','Réessayer','font:inherit;padding:10px 18px;border-radius:12px').onclick=function(){try{sessionStorage.removeItem('cap6fb')}catch(e){}location.replace('./')};
t('p','Si ça continue, montre une photo de cet écran à la personne qui t’a donné l’application : '+capAppareil(),'font-size:13px;opacity:.75;margin-top:22px;word-break:break-word');document.body.textContent='';document.body.appendChild(d)}
function capFb(){if(capVieux())return capMot('Navigateur trop ancien','Cap Sixième ne peut pas s’ouvrir dans ce navigateur. Mets à jour Chrome dans le Play Store (ou le système de l’appareil), puis rouvre Cap Sixième. Tes progrès sont bien gardés.');
var k='cap6fb',secours=/cap-sixieme\\.html$/.test(location.pathname||'');try{var t=+sessionStorage.getItem(k)||0;if(secours||Date.now()-t<60000)return window.__capErr&&!window.__capCoupe?capMot('Cap Sixième n’a pas pu s’ouvrir','Ferme puis rouvre la page. Tes progrès sont bien gardés.'):capMot('Mise à jour incomplète','Reconnecte-toi à Internet, puis rouvre Cap Sixième. Tes progrès sont bien gardés.');sessionStorage.setItem(k,String(Date.now()))}catch(e){if(secours)return}location.replace('./cap-sixieme.html'+location.search+location.hash)}
function capVerif(){setTimeout(function(){if(!window.__capBooted)capGarde().then(function(ok){if(!ok)capFb()});
else setTimeout(function(){if(window.__capErr&&document.getElementById('capAttente'))capMot('Cap Sixième n’a pas pu s’ouvrir','Mets à jour Chrome dans le Play Store, puis rouvre Cap Sixième. Tes progrès sont bien gardés.')},6000)},150)}
if(window.addEventListener)window.addEventListener('error',function(e){var c=e.target;if(c&&c.tagName==='SCRIPT'){window.__capCoupe=1;window.__capErr=window.__capErr||'code non reçu'}else if(e.message)window.__capErr=window.__capErr||e.message},true);
if(document.readyState==='loading'){setTimeout(function(){var p=document.getElementById('capAttente');if(!p||window.__capBooted||document.getElementById('capLent'))return;var s=document.createElement('p');s.id='capLent';s.style.cssText='margin:0 4px 14px';s.textContent='La connexion est très lente : il y a environ 2 Mo à recevoir, une seule fois. Laisse cette page ouverte. Si rien ne change après 5 minutes, ferme-la et essaie avec une autre connexion.';p.parentNode.insertBefore(s,p.nextSibling)},40000);
document.addEventListener('DOMContentLoaded',capVerif)}else capVerif();`;

/* v452 · critique 58 C1 · capGarde : le code de cette page n'est pas arrivé. Si une autre version complète est dans le téléphone, on la rouvre
   (une seule fois par page). Sert aussi quand l'ancien service worker, encore actif, a donné la page neuve sans son code. */
const bootJs = marque + `function capGarde(){if(window.__capGarde||!window.caches)return Promise.resolve(false);window.__capGarde=1;return caches.keys().then(function(ks){var vs=ks.map(function(k){return(/^cap6-offline-v(\\d+)$/.exec(k)||[])[1]}).filter(function(v){return v&&v!=='${ver}'}).sort(function(a,b){return b-a});function essai(i){if(i>=vs.length)return false;return caches.open('cap6-offline-v'+vs[i]).then(function(c){return Promise.all(['./index.html','./app.js?v='+vs[i],'./boot.js?v='+vs[i]].map(function(u){return c.match(u)}))}).then(function(r){if(!r[0]||!r[1]||!r[2])return essai(i+1);return r[0].text().then(function(t){if(window.__capBooted)return true;if(t.indexOf('app.js?v='+vs[i]+'"')<0)return essai(i+1);document.open();document.write(t);document.close();return true})})}return essai(0)}).catch(function(){return false})}${capSecours}`;
new Function(bootJs);
fs.writeFileSync(path.join(distDir, "boot.js"), bootJs, "utf8");

const idxPath = path.join(distDir, "index.html");
// v474 · boot.js d'abord : il voit les erreurs de app.js, et peut parler pendant un chargement trop long
const loaderTag = `<script src="./boot.js?v=${ver}"></script><script src="./app.js?v=${ver}"></script>`;
let idxHtml = html
  .replace(/script-src 'self' 'unsafe-inline'/, "script-src 'self'")
  .replace(/<script>[\s\S]*?<\/script>/, loaderTag)
  .replace(/<style>([\s\S]*?)<\/style>/g, (_, css) => `<style>${minifyCss(css)}</style>`)
  .replace("</head>", `<link rel="preload" href="./app.js?v=${ver}" as="script">\n<link rel="preload" href="./boot.js?v=${ver}" as="script">\n</head>`);
fs.writeFileSync(idxPath, idxHtml, "utf8");

const gzKB = (zlib.gzipSync(appJs).length / 1024).toFixed(1);
console.log(`BUILD OK — Cap Sixième v${ver} | navigateurs dès Chrome 67 | HTML: ${(Buffer.byteLength(idxHtml) / 1024).toFixed(1)} Ko | JS: ${(Buffer.byteLength(appJs) / 1024).toFixed(1)} Ko (src ${(Buffer.byteLength(js) / 1024).toFixed(1)} Ko, gzip ${gzKB} Ko) | confirm(): 0 | médias manquants: 0`);
