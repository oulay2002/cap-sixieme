#!/usr/bin/env node
/**
 * Cap Sixième — Notification instantanée IndexNow (Bing, ChatGPT Search, DuckDuckGo, Yandex)
 * Usage :
 *   node scripts/ping_indexnow.js --dry-run   # Affiche la requête sans l'envoyer
 *   node scripts/ping_indexnow.js             # Notifie https://api.indexnow.org/indexnow
 */
"use strict";

const KEY = "c6a9f4e2b81d4a7093e5c1f6d28b04a7";
const HOST = "www.capsixieme.app";
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const URL_LIST = [
  `https://${HOST}/`,
  `https://${HOST}/a-propos.html`,
  `https://${HOST}/privacy.html`
];

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: URL_LIST
  };

  if (dryRun) {
    console.log("IndexNow --dry-run payload :");
    console.log(JSON.stringify(payload, null, 2));
    return;
  }

  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify(payload)
  });

  const text = await res.text().catch(() => "");
  if (res.status === 200 || res.status === 202) {
    console.log(`INDEXNOW OK — HTTP ${res.status} (${URL_LIST.length} URLs soumises pour ${HOST})`);
    return;
  }

  console.error(`INDEXNOW FAIL — HTTP ${res.status}: ${text}`);
  process.exit(1);
}

main().catch((err) => {
  console.error("INDEXNOW ERROR:", err && err.message ? err.message : err);
  process.exit(1);
});
