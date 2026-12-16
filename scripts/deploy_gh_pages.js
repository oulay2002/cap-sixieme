#!/usr/bin/env node
/**
 * Cap Sixième — Préparation sécurisée de la branche gh-pages depuis main:dist + main:videos
 * Garantit que les vidéos Ciné Zézé (gitignorées dans dist/) ne soient jamais oubliées sur gh-pages.
 *
 * Usage :
 *   node scripts/deploy_gh_pages.js --dry-run   # Vérifie et prévisualise sans modifier Git
 *   node scripts/deploy_gh_pages.js --apply     # Construit l'arbre et met à jour refs/heads/gh-pages
 */
const fs = require("fs");
const path = require("path");
const { execFileSync, spawnSync } = require("child_process");

const ROOT = path.resolve(__dirname, "..");
const args = process.argv.slice(2);
const APPLY = args.includes("--apply");

function git(gitArgs, input) {
  return execFileSync("git", gitArgs, {
    cwd: ROOT,
    encoding: "utf8",
    input,
  }).trim();
}

function runNode(scriptRel) {
  const res = spawnSync(process.execPath, [path.join(ROOT, scriptRel)], {
    cwd: ROOT,
    stdio: "inherit",
  });
  if (res.status !== 0) {
    throw new Error(`Échec de ${scriptRel} (code ${res.status})`);
  }
}

function main() {
  runNode("scripts/build.js");
  runNode("scripts/test_smoke.js");

  const html = fs.readFileSync(path.join(ROOT, "cap-sixieme.html"), "utf8");
  const sw = fs.readFileSync(path.join(ROOT, "sw.js"), "utf8");
  const verMatch = sw.match(/const CACHE_NAME\s*=\s*['"]cap6-offline-v(\d+)['"]/);
  const ver = verMatch ? verMatch[1] : "?";

  const cm = html.match(/const CINE_EPISODES=(\[[\s\S]*?\n\]);/);
  const eps = cm ? Function("return " + cm[1])() : [];
  const expectedVideos = eps.filter((e) => e.hasVideo).map((e) => e.videoUrl.replace(/^\.\//, ""));

  const distTreeLines = git(["ls-tree", "main:dist"]).split(/\r?\n/).filter(Boolean);
  const videosTreeSha = git(["rev-parse", "main:videos"]);
  const mainVideos = git(["ls-tree", "-r", "--name-only", "main:videos"]).split(/\r?\n/).filter(Boolean);

  for (const rel of expectedVideos) {
    const insideVideos = rel.replace(/^videos\//, "");
    if (!mainVideos.includes(insideVideos)) {
      throw new Error(`Vidéo manquante dans main:videos (${rel}). Commitez les vidéos sur main d'abord.`);
    }
  }

  const hasVideosEntry = distTreeLines.some((l) => /\tvideos$/.test(l));
  const mergedLines = hasVideosEntry
    ? distTreeLines
    : [...distTreeLines, `040000 tree ${videosTreeSha}\tvideos`];
  const treeInput = mergedLines.join("\n") + "\n";

  const curGh = git(["rev-parse", "gh-pages"]);
  console.log(`\nVersion: v${ver} | Vidéos vérifiées dans main:videos: ${expectedVideos.length}`);
  console.log(`gh-pages actuel: ${curGh}`);
  console.log(`Entrées arbre gh-pages prévues: ${mergedLines.length} (inclut main:videos = ${videosTreeSha.slice(0, 10)})`);

  if (!APPLY) {
    console.log("\nMode --dry-run : aucune modification Git effectuée. Relancez avec --apply pour préparer le commit gh-pages.");
    return;
  }

  const newTreeSha = git(["mktree"], treeInput);
  const newCommitSha = git([
    "commit-tree",
    newTreeSha,
    "-p",
    curGh,
    "-m",
    `Deploy Cap Sixième v${ver}`,
  ]);
  git(["update-ref", "refs/heads/gh-pages", newCommitSha]);

  const diffOut = git(["diff", "--name-status", curGh, "gh-pages"]);
  console.log(`\nCommit gh-pages créé : ${newCommitSha}`);
  console.log("Diff par rapport à l'ancien gh-pages :");
  console.log(diffOut || "(aucun changement)");
  console.log("\nVous pouvez maintenant publier : git -c http.version=HTTP/1.1 push origin gh-pages");
}

main();
