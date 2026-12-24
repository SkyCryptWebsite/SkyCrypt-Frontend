import { afterEach, describe, expect, it, vi } from "vitest";
import { getGitHubLinkIssue } from "./github-link";

const answer = (status: number) => {
  const fetch = vi.fn(async (_url: string) => new Response(null, { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
};

describe("getGitHubLinkIssue", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("refuses a repository or profile GitHub can't find", async () => {
    const fetch = answer(404);
    expect(await getGitHubLinkIssue("https://github.com/someone/private/tree/main")).toMatch(/repository/);
    expect(fetch.mock.calls[0]?.[0]).toBe("https://github.com/someone/private");
    expect(await getGitHubLinkIssue("https://github.com/typo")).toMatch(/profile/);
  });

  it("lets the request through when GitHub answers anything else or not at all", async () => {
    for (const status of [200, 429, 503]) {
      answer(status);
      expect(await getGitHubLinkIssue("https://github.com/someone/project")).toBeNull();
    }
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
    expect(await getGitHubLinkIssue("https://github.com/someone/project")).toBeNull();
  });

  it("never requests other sites", async () => {
    const fetch = answer(404);
    for (const link of [
      "http://127.0.0.1/a/b",
      "https://github.com.evil.example/a/b",
      "https://github.com@evil.example/a"
    ]) {
      expect(await getGitHubLinkIssue(link)).toBeNull();
    }
    expect(fetch).not.toHaveBeenCalled();
  });
});
