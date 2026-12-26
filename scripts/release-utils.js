import { execFileSync, execSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { buildReleaseBody, extractReleaseSection, selectPreviousRelease } from "./release-notes.js";

export function run(command) {
  execSync(command, { stdio: "inherit" });
}

export function runOptional(command) {
  try {
    run(command);
  } catch {
    // Optional command failed (e.g., not in pre mode).
  }
}

export function output(command) {
  return execSync(command, { encoding: "utf8" }).trim();
}

export function outputOptional(command) {
  try {
    return output(command);
  } catch {
    return "";
  }
}

export function setGitIdentity() {
  run('git config user.name "github-actions[bot]"');
  run('git config user.email "github-actions[bot]@users.noreply.github.com"');
}

export function publishRelease(version, { prerelease }) {
  const tag = `v${version}`;
  // Before tagging, so a missing changelog section stops the release.
  const changelog = fs.readFileSync(path.join(process.cwd(), "CHANGELOG.md"), "utf8");
  const releases = JSON.parse(output("gh release list --limit 100 --json tagName,isDraft,isPrerelease,publishedAt"));
  const body = buildReleaseBody({
    changelogSection: extractReleaseSection(changelog, version),
    currentTag: tag,
    previousRelease: selectPreviousRelease(releases, { prerelease, currentTag: tag })
  });

  if (output(`git ls-remote --tags origin ${tag}`)) {
    console.info(`Tag ${tag} already exists, skipping`);
  } else {
    run(`git tag ${tag}`);
    run(`git push origin ${tag}`);
  }

  if (outputOptional(`gh release view ${tag} --json tagName --jq '.tagName'`)) {
    console.info(`Release ${tag} already exists, skipping`);
    return;
  }
  const args = ["release", "create", tag, "--title", tag, "--notes-file", "-"];
  // Without this flag GitHub shows a beta as the latest release.
  if (prerelease) args.push("--prerelease");
  execFileSync("gh", args, { input: body, stdio: ["pipe", "inherit", "inherit"] });
}
