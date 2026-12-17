# 🔍 Référencement Google, Bing & IA (GEO) — Cap Sixième (`www.capsixieme.app`)

Tout l’aspect technique est déjà en place dans le dépôt :
- [`robots.txt`](./robots.txt) : autorise Googlebot, Bingbot et les robots de recherche IA (`OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Google-Extended`), bloque `/api/`.
- [`sitemap.xml`](./sitemap.xml) : indexe `/`, `/a-propos.html` et `/privacy.html`.
- [`a-propos.html`](./a-propos.html) : page statique 100 % lisible sans JavaScript, avec JSON-LD `EducationalApplication` + `FAQPage` (7 questions/réponses).
- [`llms.txt`](./llms.txt) et [`llms-full.txt`](./llms-full.txt) : fiches structurées en Markdown pour les assistants IA.
- Balises `<meta name="description">`, `canonical`, Open Graph (`thumb.png` 512×512) et JSON-LD sur [`cap-sixieme.html`](./cap-sixieme.html).

---

## Étapes à faire en ligne (15 minutes)

### 1. Google Search Console (Google)
1. Ouvrez [https://search.google.com/search-console](https://search.google.com/search-console).
2. Ajoutez la propriété de type **Préfixe de l’URL** : `https://www.capsixieme.app/` *(ou **Domaine** `capsixieme.app` si vous préférez valider via DNS dans Vercel → Domains)*.
3. Si vous choisissez la méthode **Enregistrement DNS TXT**, ajoutez le TXT dans **Vercel → Domains → `capsixieme.app` → DNS Records**.
4. Une fois vérifié :
   - Allez dans **Sitemaps** et soumettez : `https://www.capsixieme.app/sitemap.xml`.
   - Utilisez **Inspection de l’URL** sur `https://www.capsixieme.app/` et `https://www.capsixieme.app/a-propos.html` puis cliquez sur **Demander une indexation**.

### 2. Bing Webmaster Tools (Bing + ChatGPT Search + Copilot + DuckDuckGo)
> **Important :** ChatGPT Search, Microsoft Copilot, Yahoo et DuckDuckGo s’appuient directement sur l’index de **Bing**.
1. Ouvrez [https://www.bing.com/webmasters](https://www.bing.com/webmasters).
2. Choisissez **Importer depuis Google Search Console** (validation immédiate en 1 clic si votre propriété Google est déjà validée).
3. Vérifiez que le sitemap `https://www.capsixieme.app/sitemap.xml` est bien listé, puis utilisez **URL Submission** pour soumettre :
   - `https://www.capsixieme.app/`
   - `https://www.capsixieme.app/a-propos.html`
   - `https://www.capsixieme.app/privacy.html`

### 3. Vérifier l’affichage et les données structurées
- **Google Rich Results Test :** [https://search.google.com/test/rich-results](https://search.google.com/test/rich-results) → testez `https://www.capsixieme.app/a-propos.html` pour vérifier `FAQPage` et `EducationalApplication`.
- **Aperçu WhatsApp / Facebook :** partagez `https://www.capsixieme.app/` dans un message test pour vérifier le titre, la description et la vignette `thumb.png`.
- **Vérification directe des fichiers après déploiement :**
  - `https://www.capsixieme.app/robots.txt`
  - `https://www.capsixieme.app/sitemap.xml`
  - `https://www.capsixieme.app/llms.txt`
  - `https://www.capsixieme.app/a-propos.html`

### 4. Gagner en autorité dans les réponses IA et Google
- Ajoutez le lien `https://www.capsixieme.app/` sur vos pages publiques (dépôt GitHub `oulay2002/cap-sixieme` — champ *Website* du repo, TikTok, page Facebook, fiche Google Play Store quand elle sera publiée).
- Les moteurs IA citent prioritairement les sites présents à la fois dans **Google/Bing**, reliés par des liens externes réels, et offrant une page claire sans JavaScript comme [`a-propos.html`](./a-propos.html) et [`llms.txt`](./llms.txt).

### 5. Ping instantané IndexNow (Bing / ChatGPT Search / DuckDuckGo)
Après toute mise à jour de contenu sur `www.capsixieme.app`, exécutez simplement :
```powershell
npm run seo:ping
```
Le fichier clé [`c6a9f4e2b81d4a7093e5c1f6d28b04a7.txt`](./c6a9f4e2b81d4a7093e5c1f6d28b04a7.txt) est déjà servi à la racine et copié dans `dist/`.
