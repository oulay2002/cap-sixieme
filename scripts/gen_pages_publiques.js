#!/usr/bin/env node
/* v297 · Pages publiques lisibles sans compte (pour Google) : CEPE blanc + leçons par classe.
   Les listes de leçons sont lues dans cap-sixieme.html : relancer ce script après un changement de programme.
   Usage : node scripts/gen_pages_publiques.js */
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const SRC = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
const SITE = "https://www.capsixieme.app";
const TODAY = new Date().toISOString().slice(0, 10);

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const MAT = {
  maths: "Mathématiques", fr: "Français", sci: "Sciences et technologie", sciences: "Sciences et technologie",
  hg: "Histoire-Géographie", histoire: "Histoire", geo: "Géographie", edhc: "EDHC (éducation aux droits de l’homme et à la citoyenneté)"
};
const ORDER = ["maths", "fr", "sci", "sciences", "hg", "histoire", "geo", "edhc"];

/* --- Lecture des leçons --- */
function lessonsCE(cl) {
  const re = new RegExp(`\\{id:'(${cl}_[A-Z]\\d+)',m:'(\\w+)'(?:,th:'([^']*)')?,t:'([^']*)'`, "g");
  const out = []; let r;
  while ((r = re.exec(SRC))) out.push({ id: r[1], m: r[2], th: r[3] || "", t: r[4].replace(new RegExp(`^${cl} · `), "") });
  return out;
}
function lessonsCM2() {
  const re = /\{id:'([A-Z]\d+)',m:'(\w+)',th:'([^']*)',t:'([^']*)'/g;
  const out = []; const seen = new Set(); let r;
  while ((r = re.exec(SRC))) { if (seen.has(r[1])) continue; seen.add(r[1]); out.push({ id: r[1], m: r[2], th: r[3], t: r[4] }); }
  return out;
}

/* --- Gabarit commun (même style que a-propos.html) --- */
const STYLE = `<style>
  :root{--bg:#F4F7F2;--surface:#FFFFFF;--soft:#EAF1E8;--ink:#13251B;--muted:#56685C;--line:#D9E3D6;--green:#0D7A4D;--orange:#E8800F}
  *{box-sizing:border-box}
  body{font-family:system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--bg);color:var(--ink);margin:0;line-height:1.6}
  .pagne{height:8px;background:repeating-linear-gradient(135deg,#0D7A4D 0 12px,#E8800F 12px 24px,#FFFFFF 24px 30px)}
  header{background:var(--surface);border-bottom:1px solid var(--line);padding:18px 16px}
  .wrap{max-width:860px;margin:0 auto}
  .brand{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .brand-id{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--ink);font-weight:800;font-size:1.2rem}
  .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;background:var(--green);color:#fff;text-decoration:none;font-weight:700;padding:11px 18px;border-radius:12px;border:1px solid var(--green)}
  .btn.orange{background:var(--orange);border-color:var(--orange)}
  .btn.ghost{background:transparent;color:var(--green)}
  main{max-width:860px;margin:0 auto;padding:24px 16px 40px}
  .hero{background:linear-gradient(135deg,#0D7A4D,#095938);color:#fff;border-radius:18px;padding:26px 24px;margin-bottom:20px}
  .hero h1{margin:0 0 10px;font-size:clamp(1.45rem,3vw,2rem);line-height:1.25}
  .hero p{margin:0 0 16px;max-width:68ch;opacity:.95}
  .card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:22px;margin-bottom:16px;overflow-wrap:anywhere}
  .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
  .box{background:var(--soft);border:1px solid var(--line);border-radius:12px;padding:14px 16px}
  h2{color:var(--green);margin:0 0 10px;font-size:1.25rem}
  h3{margin:14px 0 6px;font-size:1.02rem;color:var(--ink)}
  ul{padding-left:1.2em;margin:6px 0}
  li{margin:3px 0}
  table{width:100%;border-collapse:collapse;font-size:.97rem}
  th,td{border-bottom:1px solid var(--line);padding:8px 6px;text-align:left;vertical-align:top}
  th{color:var(--muted);font-weight:700}
  table th,table td{overflow-wrap:normal}
  table th:nth-child(n+2),table td:nth-child(n+2){white-space:nowrap;width:1%}
  .muted{color:var(--muted)}
  nav.classes{display:flex;gap:8px;flex-wrap:wrap;margin:0 0 16px}
  nav.classes a{background:var(--surface);border:1px solid var(--line);border-radius:999px;padding:6px 14px;color:var(--green);text-decoration:none;font-weight:700}
  nav.classes a[aria-current]{background:var(--green);color:#fff;border-color:var(--green)}
  footer{max-width:860px;margin:0 auto;padding:0 16px 32px;color:var(--muted);font-size:.9rem;display:flex;gap:14px;flex-wrap:wrap}
  footer a{color:var(--green)}
</style>`;

function page({ file, title, desc, h1, intro, crumb, body, faq }) {
  const url = `${SITE}/${file}`;
  const graph = [
    { "@type": "WebPage", "@id": `${url}#page`, url, name: title, description: desc, inLanguage: "fr-CI", isPartOf: { "@id": `${SITE}/#website` } },
    { "@type": "BreadcrumbList", "@id": `${url}#breadcrumb`, itemListElement: [
      { "@type": "ListItem", position: 1, name: "Accueil", item: `${SITE}/` },
      { "@type": "ListItem", position: 2, name: crumb, item: url }
    ] }
  ];
  if (faq && faq.length) graph.push({ "@type": "FAQPage", "@id": `${url}#faq`, mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) });
  const faqHtml = faq && faq.length ? `\n  <section class="card" id="faq">\n    <h2>Questions fréquentes</h2>\n${faq.map(([q, a]) => `    <h3>${esc(q)}</h3>\n    <p>${esc(a)}</p>`).join("\n")}\n  </section>` : "";
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="canonical" href="${url}">
<link rel="icon" type="image/svg+xml" href="icons/icon.svg">
<meta property="og:type" content="article">
<meta property="og:locale" content="fr_CI">
<meta property="og:site_name" content="Cap Sixième">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/thumb.png">
<meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">
${JSON.stringify({ "@context": "https://schema.org", "@graph": graph }, null, 2)}
</script>
${STYLE}
</head>
<body>
<div class="pagne" aria-hidden="true"></div>
<header>
  <div class="wrap brand">
    <a class="brand-id" href="./">
      <img src="icons/icon-192.png" alt="Logo Cap Sixième" width="40" height="40" style="border-radius:10px">
      <span>Cap Sixième</span>
    </a>
    <div style="display:flex;gap:8px;flex-wrap:wrap">
      <a class="btn ghost" href="./a-propos.html">Présentation</a>
      <a class="btn orange" href="./">Ouvrir l’application</a>
    </div>
  </div>
</header>

<main>
  <section class="hero">
    <h1>${esc(h1)}</h1>
    <p>${intro}</p>
    <a class="btn orange" href="./">Réviser avec Cap Sixième</a>
  </section>
${body}${faqHtml}
</main>

<footer>
  <span>Cap Sixième · Outil indépendant d’entraînement scolaire (Côte d’Ivoire)</span>
  <a href="./">Application</a>
  <a href="./a-propos.html">Présentation</a>
  <a href="./cepe-blanc.html">CEPE blanc</a>
  <a href="./programme-ce1.html">CE1</a>
  <a href="./programme-ce2.html">CE2</a>
  <a href="./programme-cm1.html">CM1</a>
  <a href="./programme-cm2.html">CM2</a>
  <a href="./privacy.html">Confidentialité</a>
</footer>
</body>
</html>
`;
}

/* --- Pages « leçons par classe » --- */
const CLASSES = ["CE1", "CE2", "CM1", "CM2"];
const navClasses = (cur) => `  <nav class="classes" aria-label="Classes">\n${CLASSES.map((c) => `    <a href="./programme-${c.toLowerCase()}.html"${c === cur ? ' aria-current="page"' : ""}>${c}</a>`).join("\n")}\n  </nav>`;

function classPage(cl) {
  const ls = cl === "CM2" ? lessonsCM2() : lessonsCE(cl);
  if (ls.length < 10) throw new Error(`Trop peu de leçons trouvées pour ${cl} (${ls.length})`);
  const byM = {};
  for (const l of ls) (byM[l.m] = byM[l.m] || []).push(l);
  const keys = Object.keys(byM).sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));
  const sections = keys.map((m) => {
    const list = byM[m];
    const themes = [...new Set(list.map((l) => l.th).filter(Boolean))];
    let inner;
    if (themes.length) {
      inner = themes.map((th) => `    <h3>${esc(th)}</h3>\n    <ul>\n${list.filter((l) => l.th === th).map((l) => `      <li>${esc(l.t)}</li>`).join("\n")}\n    </ul>`).join("\n");
      const rest = list.filter((l) => !l.th);
      if (rest.length) inner += `\n    <ul>\n${rest.map((l) => `      <li>${esc(l.t)}</li>`).join("\n")}\n    </ul>`;
    } else inner = `    <ul>\n${list.map((l) => `      <li>${esc(l.t)}</li>`).join("\n")}\n    </ul>`;
    return `  <section class="card">\n    <h2>${esc(MAT[m] || m)}</h2>\n${inner}\n  </section>`;
  }).join("\n");
  const n = ls.length;
  const matNames = [...new Set(keys.map((m) => (MAT[m] || m).replace(/ \(.*\)$/, "")))];
  const cm2 = cl === "CM2";
  const intro = cm2
    ? `Voici les ${n} leçons de CM2 que Cap Sixième fait réviser, rangées par matière et par thème, selon la progression du programme de Côte d’Ivoire. Chaque leçon a son résumé de cours, des exercices corrigés pas à pas et des indices. Elles préparent directement au CEPE.`
    : `Voici les ${n} leçons de ${cl} que Cap Sixième fait réviser, rangées par matière, selon la progression du programme de Côte d’Ivoire. Chaque leçon a son résumé de cours, des exercices corrigés et des indices.`;
  const extra = cm2
    ? `\n  <section class="card">\n    <h2>Préparer le CEPE en CM2</h2>\n    <p>En plus de ces leçons, l’élève de CM2 trouve dans l’application des mini-CEPE par matière notés sur 20, des sujets type et des annales, et un <a href="./cepe-blanc.html">CEPE blanc chronométré</a> avec les quatre épreuves de l’examen.</p>\n  </section>`
    : "";
  const faq = [
    [`Quelles matières sont révisées en ${cl} dans Cap Sixième ?`, `${matNames.join(", ")}, soit ${n} leçons au total, selon la progression du programme de Côte d’Ivoire.`],
    [`Faut-il créer un compte pour réviser le ${cl} ?`, `Non. L’enfant choisit sa classe et son prénom, et sa progression reste enregistrée sur l’appareil. Après la première ouverture, les leçons fonctionnent aussi sans connexion Internet.`]
  ];
  return page({
    file: `programme-${cl.toLowerCase()}.html`,
    title: `Leçons de ${cl} (Côte d’Ivoire) : ${cm2 ? "maths, français, éveil et EDHC pour le CEPE" : "maths, français, éveil et EDHC"} · Cap Sixième`,
    desc: `Les ${n} leçons de ${cl} révisées dans Cap Sixième, par matière : ${matNames.slice(0, 4).join(", ")}… Programme de Côte d’Ivoire, cours résumés et exercices corrigés${cm2 ? ", préparation au CEPE" : ""}.`,
    h1: `Les leçons de ${cl} à réviser avec Cap Sixième`,
    intro,
    crumb: `Leçons de ${cl}`,
    body: `${navClasses(cl)}\n${sections}${extra}\n`,
    faq
  });
}

/* --- Page CEPE blanc (chiffres lus dans le code de l’appli) --- */
function cepePage() {
  const m = SRC.match(/const CB=(\[[^\]]*\]);/);
  if (!m) throw new Error("Tableau CB (CEPE blanc) introuvable");
  const CB = Function(`return ${m[1]}`)();
  const tot = CB.reduce((a, c) => a + c.max, 0);
  const dur = CB.reduce((a, c) => a + c.min, 0);
  const adm = tot / 2;
  const hm = (min) => (min >= 60 ? `${Math.floor(min / 60)} h${min % 60 ? " " + String(min % 60).padStart(2, "0") : ""}` : `${min} min`);
  const label = (c) => (/^AEM/.test(c.t) ? "Activités d’éveil au milieu (AEM) : histoire-géographie, EDHC, sciences" : c.t);
  const rows = CB.map((c) => `      <tr><td>${esc(label(c))}</td><td>${hm(c.min)}</td><td>${c.max}</td></tr>`).join("\n");
  const body = `  <section class="card">
    <h2>Les 4 épreuves, avec leur durée et leur barème</h2>
    <table>
      <thead><tr><th>Épreuve</th><th>Durée</th><th>Points</th></tr></thead>
      <tbody>
${rows}
      <tr><td><strong>Total</strong></td><td><strong>${hm(dur)}</strong></td><td><strong>${tot}</strong></td></tr>
      </tbody>
    </table>
    <p class="muted">Dans Cap Sixième, le CEPE blanc est réussi à partir de ${adm} points sur ${tot}, soit la moitié des points. Le barème reprend celui des sujets officiels du CEPE.</p>
  </section>

  <section class="card">
    <h2>Comment se passe un CEPE blanc dans l’application</h2>
    <ul>
      <li><strong>En une séance ou épreuve par épreuve :</strong> l’élève enchaîne les 4 épreuves avec une pause entre chacune, ou les passe une à une. Une séance interrompue peut être reprise.</li>
      <li><strong>Chronométré :</strong> chaque épreuve a sa vraie durée, pour s’habituer au temps de l’examen.</li>
      <li><strong>Le texte reste sous les yeux :</strong> en exploitation de texte, le texte reste ouvert au-dessus des questions, comme sur la feuille d’examen.</li>
      <li><strong>Une copie d’entraînement :</strong> l’en-tête « CEPE blanc · Cap Sixième · Copie d’entraînement » rappelle qu’il s’agit d’un entraînement, pas d’un examen officiel.</li>
      <li><strong>Note et mention :</strong> à la fin, l’élève voit sa note sur ${tot}, sa moyenne sur 20 et une mention (Passable, Assez Bien, Bien, Très Bien).</li>
      <li><strong>Image score :</strong> l’élève peut enregistrer une image de son résultat et la partager avec sa famille.</li>
    </ul>
  </section>

  <section class="card">
    <h2>Les autres outils pour préparer le CEPE</h2>
    <div class="grid">
      <div class="box"><h3>Mini-CEPE</h3><p class="muted" style="margin:0">Un petit examen par matière, noté sur 20. Zézé indique ensuite les leçons à revoir en premier.</p></div>
      <div class="box"><h3>Sujets type et annales</h3><p class="muted" style="margin:0">Des sujets complets au format de l’examen, pour s’entraîner sur de vrais énoncés.</p></div>
      <div class="box"><h3>Leçons de CM2</h3><p class="muted" style="margin:0">Toutes les <a href="./programme-cm2.html">leçons de CM2</a>, avec cours résumé et exercices corrigés.</p></div>
    </div>
  </section>
`;
  const faq = [
    ["Combien d’épreuves compte le CEPE blanc de Cap Sixième ?", `Quatre : exploitation de texte, activités d’éveil au milieu (histoire-géographie, EDHC, sciences), orthographe avec la dictée, et mathématiques. Le total est sur ${tot} points.`],
    ["Combien de temps dure un CEPE blanc complet ?", `${hm(dur)} de composition en tout, sans compter les pauses entre les épreuves.`],
    ["Le CEPE blanc remplace-t-il l’examen officiel ?", "Non. C’est une copie d’entraînement : elle aide l’élève à connaître le format, le barème et le temps de l’examen."]
  ];
  return page({
    file: "cepe-blanc.html",
    title: "CEPE blanc en ligne chronométré (Côte d’Ivoire) : 4 épreuves, barème sur 170 · Cap Sixième",
    desc: `Un CEPE blanc pour le CM2 en Côte d’Ivoire : exploitation de texte, éveil au milieu, dictée et mathématiques, avec la vraie durée de chaque épreuve et une note sur ${tot}.`,
    h1: "CEPE blanc chronométré pour les élèves de CM2",
    intro: `Cap Sixième propose un CEPE blanc avec les 4 épreuves de l’examen de fin de primaire en Côte d’Ivoire, leur vraie durée et leur barème. L’élève sait où il en est avant le jour J, et Zézé lui montre quoi revoir.`,
    crumb: "CEPE blanc",
    body,
    faq
  });
}

const files = { "cepe-blanc.html": cepePage() };
for (const c of CLASSES) files[`programme-${c.toLowerCase()}.html`] = classPage(c);
for (const [f, html] of Object.entries(files)) fs.writeFileSync(path.join(ROOT, f), html, "utf8");

/* --- Plan du site : uniquement des pages publiques, lisibles sans compte --- */
const PUB = [
  ["", "weekly", "1.0"], ["a-propos.html", "weekly", "0.9"], ["cepe-blanc.html", "weekly", "0.9"],
  ["programme-cm2.html", "monthly", "0.8"], ["programme-cm1.html", "monthly", "0.8"],
  ["programme-ce2.html", "monthly", "0.8"], ["programme-ce1.html", "monthly", "0.8"], ["privacy.html", "monthly", "0.5"]
];
const sm = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PUB.map(([u, f, p]) => `  <url>\n    <loc>${SITE}/${u}</loc>\n    <lastmod>${TODAY}</lastmod>\n    <changefreq>${f}</changefreq>\n    <priority>${p}</priority>\n  </url>`).join("\n")}\n</urlset>\n`;
fs.writeFileSync(path.join(ROOT, "sitemap.xml"), sm, "utf8");
console.log("Pages publiques :", Object.keys(files).join(", "), "· sitemap.xml :", PUB.length, "adresses");
