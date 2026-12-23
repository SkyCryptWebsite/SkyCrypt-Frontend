# Agent failures

Agent mistakes that cost real time, kept as regression prompts. After a model or tooling upgrade, re-run the prompts: a rule whose failure no longer happens without it can be deleted.

Add an entry when you fix an instruction because of a failure. Newest first.

<!--
## YYYY-MM-DD: short title

Prompt: the request that triggered it
Expected: what should have happened
Failure: what the agent did instead
Fix: the rule, lint rule, hook or test that now prevents it (link it)
-->

## 2026-12-23: test and comment rules ignored

Prompt: any feature or fix
Expected: comments only for what the code can't say; tests only for changed behavior
Failure: agents wrote comments about the old code, and `shortcut:` comments because the ponytail plugin asks for them. Only lint was enforced, so nothing caught it
Fix: `.claude/hooks/verify-before-stop.sh` runs related tests and lists added comments and missing specs; `AGENTS.md` now says it overrides plugins
