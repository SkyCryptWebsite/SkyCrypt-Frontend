import { log } from "evlog";
import { parseGitHubLink } from "#lib/shared/api-key-request";

/** Why a GitHub link can't be opened, or `null`. Other sites are never requested, since users choose the link. */
export async function getGitHubLinkIssue(link: string): Promise<string | null> {
  const github = parseGitHubLink(link);
  if (!github?.owner) return null;
  try {
    const response = await fetch(`https://github.com/${[github.owner, github.repo].filter(Boolean).join("/")}`, {
      method: "HEAD",
      signal: AbortSignal.timeout(5000)
    });
    // Private repositories are a 404 too. A rate limit or an outage must not block the request.
    if (response.status !== 404) return null;
  } catch (error) {
    log.warn({ action: "github_link.check_failed", error });
    return null;
  }
  return github.repo
    ? "We can’t open this repository. Make it public, or link your profile if it’s private."
    : "We can’t find this GitHub profile. Check the link for typos.";
}
