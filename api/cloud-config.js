"use strict";

const SUPABASE_URL_RE = /^https:\/\/[a-z0-9-]+\.supabase\.co$/i;

function isSecretSupabaseKey(key) {
  const k = String(key || "").trim();
  if (!k) return false;
  if (/^sb_secret_/i.test(k)) return true;
  const parts = k.split(".");
  if (parts.length === 3) {
    try {
      const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
      const pad = b64.length % 4 ? "=".repeat(4 - (b64.length % 4)) : "";
      const json = Buffer.from(b64 + pad, "base64").toString("utf8");
      const payload = JSON.parse(json);
      if (payload && String(payload.role || "").toLowerCase() === "service_role") {
        return true;
      }
    } catch (e) {
      // Non-JWT or malformed payload: fall back to string check below
    }
    if (/service_role/i.test(parts[1])) return true;
  }
  return false;
}

function readCloudConfig(env = process.env) {
  const rawUrl = String(env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || "")
    .trim()
    .replace(/\/+$/, "");
  const rawKey = String(
    env.SUPABASE_ANON_KEY ||
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
      env.SUPABASE_PUBLISHABLE_KEY ||
      env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      ""
  ).trim();

  const valid =
    SUPABASE_URL_RE.test(rawUrl) &&
    rawKey.length >= 20 &&
    !isSecretSupabaseKey(rawKey);

  if (!valid) {
    return { enabled: false, url: "", anonKey: "" };
  }
  return { enabled: true, url: rawUrl, anonKey: rawKey };
}

function handler(req, res) {
  const method = String((req && req.method) || "GET").toUpperCase();
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (method !== "GET" && method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.statusCode = 405;
    res.end(JSON.stringify({ error: "Method Not Allowed" }));
    return;
  }

  const cfg = readCloudConfig(process.env);
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.statusCode = 200;
  if (method === "HEAD") {
    res.end();
    return;
  }
  res.end(JSON.stringify(cfg));
}

module.exports = handler;
module.exports.readCloudConfig = readCloudConfig;
module.exports.isSecretSupabaseKey = isSecretSupabaseKey;
