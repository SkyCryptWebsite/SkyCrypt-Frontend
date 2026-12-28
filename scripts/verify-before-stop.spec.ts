import { execFileSync, spawnSync } from "node:child_process";
import { chmodSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

const hook = fileURLToPath(new URL("../.claude/hooks/verify-before-stop.sh", import.meta.url));

describe("verify-before-stop hook", () => {
  let dir: string;
  let repo: string;

  function write(path: string, content: string) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), content);
  }

  /** `lint` is what a failing `pnpm lint` prints. */
  function stop(transcript: string, lint = "") {
    write("session.jsonl", transcript);
    write("bin/pnpm", `#!/bin/sh\n${lint ? `echo "${lint}"; exit 1` : "exit 0"}\n`);
    chmodSync(join(dir, "bin/pnpm"), 0o755);
    const { status, stdout } = spawnSync(hook, {
      input: JSON.stringify({ session_id: "test", transcript_path: join(dir, "session.jsonl") }),
      env: { ...process.env, CLAUDE_PROJECT_DIR: repo, PATH: `${join(dir, "bin")}:${process.env.PATH}` },
      encoding: "utf8"
    });
    expect(status).toBe(0);
    if (!stdout) return "";
    const { decision, reason } = JSON.parse(stdout);
    expect(decision).toBe("block");
    return reason as string;
  }

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), "stop-hook-"));
    repo = join(dir, "repo");
    mkdirSync(repo);
    // Without the user's own config, which may ask 1Password to sign the commit.
    const env = { ...process.env, GIT_CONFIG_GLOBAL: "/dev/null" };
    const git = (...args: string[]) => execFileSync("git", ["-C", repo, ...args], { env });
    git("init", "-q");
    git("-c", "user.name=t", "-c", "user.email=t@example.invalid", "commit", "-q", "--allow-empty", "-m", "start");
  });
  afterEach(() => rmSync(dir, { recursive: true }));

  it('sends its review as JSON, because Claude Code drops an exit 2 message that says "can\'t open"', () => {
    write("repo/src/lib/links.ts", "// The AI can't open links\nexport const links = 1;\n");
    expect(stop('{"file_path":"src/lib/links.ts"}')).toContain("The AI can't open links");
  });

  it("only looks at files the session or its subagents mentioned", () => {
    write("repo/src/lib/mine.ts", "// from this session\nexport const a = 1;\n");
    write("repo/src/lib/(sub)/[agent].ts", "// from its subagent\nexport const b = 1;\n");
    write("repo/src/lib/other.ts", "// from someone else\nexport const c = 1;\n");
    write("session/subagents/one.jsonl", '{"file_path":"src/lib/(sub)/[agent].ts"}');
    const reason = stop('{"file_path":"src/lib/mine.ts"}');
    expect(reason).toContain("from this session");
    expect(reason).toContain("from its subagent");
    expect(reason).not.toContain("from someone else");
  });

  it("stays quiet when the session changed nothing", () => {
    write("repo/src/lib/other.ts", "export const c = 1;\n");
    expect(stop("{}")).toBe("");
  });

  it("passes on what lint said", () => {
    write("repo/src/lib/mine.ts", "export const a = 1;\n");
    expect(stop("mine.ts", "src/lib/mine.ts: can't open")).toContain("src/lib/mine.ts: can't open");
  });

  it("names the skills a UI change was made without", () => {
    write("repo/src/lib/Card.svelte", "<p>Hi</p>\n");
    const loaded = (name: string) => `{"text":"Base directory for this skill: /plugins/skills/${name}\\n\\n# Skill"}`;
    const missing = stop(`Card.svelte ${loaded("antislop-ui")}`);
    expect(missing).toContain("svelte:svelte-core-bestpractices");
    expect(missing).toContain("antislop:antislop");

    write("repo/src/lib/Card.svelte", "<p>Hello</p>\n");
    const none = stop(`Card.svelte ${loaded("svelte-core-bestpractices")} ${loaded("antislop")}`);
    expect(none).toContain("Before you finish");
    expect(none).not.toContain("skill");
  });
});
