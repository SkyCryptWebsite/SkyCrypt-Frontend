import { execSync } from "node:child_process";
import path from "node:path";
import { readPreState, releasableChangesets } from "./changesets.js";
import { output, outputOptional, publishRelease, run, setGitIdentity } from "./release-utils.js";

const changesetDir = path.join(process.cwd(), ".changeset");

run("git fetch origin prod dev");
setGitIdentity();
run("git checkout -B changeset-release/prod origin/prod");

if (releasableChangesets(changesetDir).length === 0) {
  console.info("No changesets to release, skipping stable release");
  process.exit(0);
}

if (readPreState(changesetDir)?.mode === "pre") run("pnpm changeset pre exit");

run("pnpm changeset version");

try {
  execSync("git diff --quiet");
  console.info("No stable version changes detected");
} catch {
  // There are changes to commit.
  run("git add -A");
  run('git commit -m "chore: version packages (stable) [skip ci]"');
  run("git push origin HEAD:changeset-release/prod --force");

  if (
    !outputOptional(
      "gh pr list --state open --head changeset-release/prod --base prod --json number --jq '.[0].number'"
    )
  ) {
    run(
      'gh pr create --title "Version Packages (Stable)" --body "Automatically promotes the current beta release line on prod to a stable release." --base prod --head changeset-release/prod'
    );
  }
  run("gh pr merge changeset-release/prod --merge --delete-branch");

  run("git fetch origin prod");
  run("git checkout -B prod origin/prod");
}

const version = output("node -p \"require('./package.json').version\"");

if (version.includes("beta")) {
  console.info(`Current version (${version}) is still a beta, skipping stable release`);
  process.exit(0);
}

publishRelease(version, { prerelease: false });
