function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function extractReleaseSection(changelog, version) {
  const heading = new RegExp(`^## ${escapeRegExp(version)}\\s*$`, "m");
  const match = heading.exec(changelog);

  if (!match) {
    throw new Error(`Could not find a CHANGELOG.md section for version ${version}`);
  }

  const afterHeading = changelog.slice(match.index + match[0].length);
  const nextHeading = afterHeading.search(/^##\s+/m);
  const section = afterHeading.slice(0, nextHeading === -1 ? undefined : nextHeading).trim();

  if (!section) {
    throw new Error(`CHANGELOG.md section for version ${version} is empty`);
  }

  return section;
}

export function selectPreviousRelease(releases, { prerelease, currentTag }) {
  return releases
    .filter((release) => !release.isDraft && release.tagName !== currentTag && (prerelease || !release.isPrerelease))
    .sort((left, right) => new Date(right.publishedAt).getTime() - new Date(left.publishedAt).getTime())[0];
}

export function buildReleaseBody({ changelogSection, currentTag, previousRelease }) {
  if (!previousRelease) return changelogSection;
  return `${changelogSection}\n\n**Full Changelog**: https://github.com/SkyCryptWebsite/SkyCrypt-Frontend/compare/${previousRelease.tagName}...${currentTag}`;
}
