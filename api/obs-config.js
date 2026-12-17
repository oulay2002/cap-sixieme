"use strict";

/* v288 · Suivi des plantages (PostHog). Renvoie seulement la clé PUBLIQUE de projet (phc_…),
   faite pour être lue par le navigateur. Une clé personnelle (phx_…) ou toute autre valeur est refusée. */
const HOST_RE = /^https:\/\/(eu|us)\.i\.posthog\.com$/;
const KEY_RE = /^phc_[A-Za-z0-9]{20,80}$/;

function readObsConfig(env = process.env) {
  const key = String(env.POSTHOG_KEY || env.NEXT_PUBLIC_POSTHOG_KEY || "").trim();
  const host = String(env.POSTHOG_HOST || env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com")
    .trim()
    .replace(/\/+$/, "");
  if (!KEY_RE.test(key) || !HOST_RE.test(host)) return { enabled: false, key: "", host: "" };
  return { enabled: true, key, host };
}

function handler(req, res) {
  const method = String((req && req.method) || "GET").toUpperCase();
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  if (method !== "GET" && method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.statusCode = 405;
    res.end(JSON.stringify({ error: "Method Not Allowed" }));
    return;
  }
  res.statusCode = 200;
  if (method === "HEAD") { res.end(); return; }
  res.end(JSON.stringify(readObsConfig(process.env)));
}

module.exports = handler;
module.exports.readObsConfig = readObsConfig;
