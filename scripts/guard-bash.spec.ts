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
    "until curl -sf localhost; do sleep 5; done",
    'git commit -m "docs: stop using pkill -f"',
    "cat > notes.md <<'E'\nNever run git stash\nE"
  ])("allows %s", (command) => {
    expect(blockReason(command)).toBeNull();
  });
});
