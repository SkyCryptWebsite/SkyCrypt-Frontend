import { execSync } from "node:child_process";
import path from "node:path";
import { pendingChangesets, readPreState } from "./changesets.js";
import { output, publishRelease, run, runOptional, setGitIdentity } from "./release-utils.js";

const changesetDir = path.join(process.cwd(), ".changeset");

run("git fetch origin dev");
setGitIdentity();
run("git checkout -B dev origin/dev");

if (pendingChangesets(changesetDir).length === 0) {
  console.info("No unreleased changesets, skipping beta release");
  process.exit(0);
}

const preState = readPreState(changesetDir);
const isInBetaPreMode = preState?.mode === "pre" && preState.tag === "beta";

if (!isInBetaPreMode) {
  runOptional("pnpm changeset pre exit");
  run("pnpm changeset pre enter beta");
}

run("pnpm changeset version");

try {
  execSync("git diff --quiet");
  console.info("No beta version changes detected");
} catch {
  // There are changes to commit.
  run("git add -A");
  run('git commit -m "chore: version packages (beta) [skip ci]"');
  run("git push origin HEAD:dev");
}

const version = output("node -p \"require('./package.json').version\"");

if (!version.includes("beta")) {
  console.info(`Current version (${version}) is not a beta, skipping prerelease`);
  process.exit(0);
}

publishRelease(version, { prerelease: true });
