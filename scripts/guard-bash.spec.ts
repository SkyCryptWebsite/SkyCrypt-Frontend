import { describe, expect, it } from "vitest";
import { blockReason } from "../.claude/hooks/guard-bash.mjs";

describe("guard-bash hook", () => {
  it.for([
    "pkill -f 'vite dev'",
    "pkill -9 -f vite",
    "killall node",
    "kill $(lsof -ti:5173)",
    "lsof -ti :5173 | xargs kill -9",
    "pid=$(lsof -ti:5173); kill $pid",
    "cd src && git stash -u",
    "git reset --hard HEAD",
    "git checkout .",
    "git checkout HEAD -- .",
    "git checkout -f",
    "git restore --source=HEAD .",
    "git restore --staged --worktree .",
    "git reset -q --hard",
    "git clean -d -f",
    "git clean --force -d",
    "git --no-pager stash",
    "sudo pkill vite",
    "timeout 5 pkill vite",
    "fuser -k 5173/tcp",
    "pnpm dev & sleep 10; curl localhost"
  ])("blocks %s", (command) => {
    expect(blockReason(command)).toBeTruthy();
  });

  it.for([
    "pnpm dev & server=$!; kill $server",
    "pkill -P $server; kill $server",
    "lsof -nP -iTCP:5173",
    'pid=$(lsof -ti:5173); [ "$(lsof -a -p $pid -d cwd -Fn)" = "$PWD" ] && kill $pid',
    "git stash list",
    "git checkout -- src/lib/shared/holiday.ts",
    "git restore --staged src/env.ts",
    "git restore --staged .",
    "git checkout -b fix/reset--hard",
    "git clean -n -d",
    "git --no-pager log -1",
    "timeout 5 pkill -P $server",
    "until curl -sf localhost; do sleep 5; done",
    'git commit -m "docs: stop using pkill -f"',
    "cat > notes.md <<'E'\nNever run git stash\nE"
  ])("allows %s", (command) => {
    expect(blockReason(command)).toBeNull();
  });
});
