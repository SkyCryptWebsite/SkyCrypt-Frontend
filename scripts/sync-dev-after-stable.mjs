import { execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { readPreState } from "./changesets.js";
import { output, outputOptional, run, setGitIdentity } from "./release-utils.js";
import { mergeChangelog, mergePackageJson } from "./sync-conflicts.js";

const changesetDir = path.join(process.cwd(), ".changeset");

run("git fetch origin prod dev");
setGitIdentity();
run("git checkout -B dev-sync origin/dev");

/** A file from one side of the conflicted merge (2 = dev, 3 = prod), or null if that side deleted it. */
function stage(number, file) {
  try {
    return execSync(`git show :${number}:${file}`, { encoding: "utf8" });
  } catch {
    return null;
  }
}

function resolveReleaseConflict(file) {
  if (file === "package.json") {
    fs.writeFileSync(file, mergePackageJson(stage(2, file), stage(3, file)));
    run(`git add ${file}`);
  } else if (file === "CHANGELOG.md") {
    fs.writeFileSync(file, mergeChangelog(stage(2, file), stage(3, file)));
    run(`git add ${file}`);
  } else if (stage(3, file) === null) {
    // prod's stable release consumed this changeset.
    run(`git rm -q ${file}`);
  } else {
    run(`git checkout --theirs -- ${file}`);
    run(`git add ${file}`);
  }
}

try {
  run('git merge --no-ff -m "chore: sync prod into dev [skip ci]" origin/prod');
} catch {
  const conflicts = outputOptional("git diff --name-only --diff-filter=U").split("\n").filter(Boolean);
  const unexpected = conflicts.filter(
    (file) => file !== "package.json" && file !== "CHANGELOG.md" && !file.startsWith(".changeset/")
  );

  if (unexpected.length) {
    throw new Error(`Syncing prod into dev has merge conflicts outside release files:\n${unexpected.join("\n")}`);
  }

  // dev's beta version commit raced the stable release; prod's release state wins.
  conflicts.forEach(resolveReleaseConflict);
  run("git commit --no-edit");
}

const preState = readPreState(changesetDir);
const isInBetaPreMode = preState?.mode === "pre" && preState.tag === "beta";

if (!isInBetaPreMode) {
  run("pnpm changeset pre enter beta");
}

try {
  execSync("git diff --quiet");
} catch {
  run("git add -A");
  run('git commit -m "chore: re-enter beta pre mode [skip ci]"');
}

const commitsAhead = Number(output("git rev-list --count origin/dev..HEAD"));

if (commitsAhead === 0) {
  console.info("No prod changes to sync back into dev");
  process.exit(0);
}

run("git push origin HEAD:dev");
