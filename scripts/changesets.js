import fs from "node:fs";
import path from "node:path";

export function readPreState(changesetDir) {
  try {
    return JSON.parse(fs.readFileSync(path.join(changesetDir, "pre.json"), "utf8"));
  } catch {
    return null;
  }
}

export function pendingChangesets(dir) {
  return fs
    .readdirSync(dir)
    .filter((file) => file.endsWith(".md") && file !== "README.md")
    .map((file) => file.slice(0, -3));
}

// A stable release also ships what the beta line already versioned, which changesets v3 moves into .changeset/pre/.
export function releasableChangesets(changesetDir) {
  const preDir = path.join(changesetDir, "pre");
  const versioned = fs.existsSync(preDir) ? pendingChangesets(preDir) : [];

  return [...pendingChangesets(changesetDir), ...versioned];
}
