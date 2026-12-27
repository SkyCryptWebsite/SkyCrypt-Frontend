#!/usr/bin/env node
// PreToolUse: blocks commands that have hit the user's servers or uncommitted work, and says what to run instead.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const KILL =
  "This can stop the user's server or another agent's. Stop only what you started. Start servers without pnpm in between, so the PID is the server's own: `node_modules/.bin/vite dev --port <port> --strictPort & server=$!`, then `kill $server`. For a server without a recorded PID, first check with `lsof -a -p <pid> -d cwd` that it runs from your checkout, then kill that PID.";
const WIPE =
  "The user and other agents have uncommitted work in this checkout. To see the committed version, use `git show HEAD:<path>` or `git diff HEAD`. To run it, use a copy: `git worktree add --detach <temp folder> HEAD`, and remove that worktree when you're done.";
const SLEEP =
  "Don't wait a fixed time. Poll for what you're waiting for, with a limit: `timeout 60 sh -c 'until curl -sf -o /dev/null <url>; do sleep 0.5; done'`. For a background task, wait for its notification.";

/** The command without heredoc bodies and quoted text, which the shell doesn't run. */
function shellCode(command) {
  return command.replace(/<<-?\s*(['"]?)(\w+)\1[\s\S]*?\n\s*\2\b/g, "").replace(/'[^']*'|"[^"$`]*"/g, "''");
}

export function blockReason(command) {
  const code = shellCode(command);
  // "-P <pid>" only reaches children of a process the agent started itself.
  const start = String.raw`(?:^|[\n;&|(]|\bdo|\bthen|\bxargs(?:\s+-\S+)*)\s*(?:sudo\s+(?:-\S+\s+)*|timeout\s+(?:-\S+\s+)*\S+\s+)*`;
  const args = String.raw`[^\n;&|]*\s`;
  const lookup = String.raw`(?:\$\(|\`)[^)\`]*\b(?:lsof|pgrep(?!\s+-P)|fuser)\b`;
  if (new RegExp(`${start}(?:(?:pkill(?!\\s+(?:-\\w+\\s+)?-P)|killall)\\b|fuser\\b${args}-\\w*k)`).test(code))
    return KILL;
  // Checking the folder first is the documented way to stop a server whose PID wasn't kept.
  if (!/\blsof\b[^\n;]*-d cwd/.test(command)) {
    if (/\b(?:lsof|pgrep(?!\s+-P)|fuser)\b[^\n;]*\|[^\n;]*\bkill\b/.test(code)) return KILL;
    if (new RegExp(`\\bkill\\b[^\\n;]*${lookup}`).test(code)) return KILL;
    const found = code.match(new RegExp(`(\\w+)=["']?${lookup}`))?.[1];
    if (found && new RegExp(`\\bkill\\b[^\\n;]*\\$\\{?${found}\\b`).test(code)) return KILL;
  }

  const git = String.raw`${start}git\s+(?:-[Cc]\s+\S+\s+|-\S+\s+)*`;
  const everything = String.raw`\.(?=[\s;&|)]|$)`;
  const onlyUnstages = `(?=${args}(?:--staged|-S)\\b)(?!${args}(?:--worktree|-W)\\b)`;
  if (
    new RegExp(
      `${git}(?:stash(?!\\s+(?:list|show)\\b)|reset\\b${args}--hard\\b|clean\\b${args}(?:-\\w*f|--force\\b)|checkout\\b${args}(?:-f\\b|--force\\b|${everything})|restore\\b(?!${onlyUnstages})${args}${everything})`,
      "m"
    ).test(code)
  )
    return WIPE;

  const waits = [...code.matchAll(/\bsleep\s+(\d+)/g)].some(([, seconds]) => Number(seconds) >= 5);
  if (waits && !/\b(?:until|while|for)\b/.test(code)) return SLEEP;
  return null;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const reason = blockReason(JSON.parse(readFileSync(0, "utf8")).tool_input?.command ?? "");
  if (reason) {
    console.error(reason);
    process.exit(2);
  }
}
