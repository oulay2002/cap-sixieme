"use strict";

const { readCloudConfig } = require("./cloud-config");

module.exports = (req, res) => {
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
  res.end(
    JSON.stringify({
      ok: true,
      service: "cap-sixieme",
      supabaseConfigured: Boolean(cfg.enabled),
      timestamp: new Date().toISOString()
    })
  );
};
