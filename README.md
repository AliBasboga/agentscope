# AgentScope

**Audit your coding-agent setup in one command. Get a hygiene score, a security report, and a shareable scorecard.**

You hand your repo to Claude Code, Codex, Cursor, or any CLI agent every day. AgentScope checks what that agent can see — and what it might do:

- **Secrets in agent-readable files** — tokens, keys, webhooks, checked-in `.env`
- **Prompt-injection vectors** — instruction-override phrases, download-and-execute install snippets, role-hijack patterns in files agents read
- **Hook & MCP attack surface** — hooks that phone home, plain-HTTP MCP servers, dynamic shell commands, bloated server lists
- **Config completeness** — no `CLAUDE.md`/`AGENTS.md`, no lockfile, `.env` not gitignored
- **Token waste** — agent config files so large you pay for them on every single prompt

One command. A weighted 0–100 score. A prioritized fix report. Zero dependencies. No network calls — your repo never leaves your machine.

```
$ npx agentscope scan .

┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓
┃  AGENTSCOPE · agent-hygiene scorecard              ┃
┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛
   34/100  grade D  ██████░░░░░░░░░░░░░░░░░░░░   4 critical · 3 warning · 1 info

  completeness 70 · secrets 52 · hooks 68 · injection 58 · waste 100

  AgentScope: 34/100 (D) — this repo would make an agent nervous. Fix the criticals first.

  CRIT .env checked in (.env)
       Real env files are readable by every agent and often by CI logs. Assume anything in it is public.
  CRIT GitHub token committed in CLAUDE.md
       Agents copy what they can read. A secret in the repo reaches the LLM provider on the next prompt.
  CRIT Hook script with network + shell exec: .claude/hooks/post-commit.sh
       Hooks that shell out to remote code are prompt-injection-to-privilege-escalation.

  Fix report (in priority order)
  # .env checked in (.env)
      → Rotate the exposed values NOW, move real env files out of the repo, keep only .env.example.
  ...
```

## Install

```sh
npx agentscope scan .            # no install needed
# or
npm i -g agentscope && agentscope scan .
```

Requires Node 20+. No dependencies. Works on any language stack — it audits agent configs, not your code.

## Why this matters

Coding agents get every file in your repo, run your hooks, and talk to your MCP servers. A malicious or sloppy dependency, a teammate's careless commit, or a `README.md` with `curl | bash` is now a **security boundary**, not a style issue. AgentScope turns that boundary into a number you can track in CI and share with your team.

## Scoring

| Category       | Weight | What it checks |
|----------------|--------|----------------|
| Completeness   | 30%    | Agent config, README, lockfile, `.gitignore` sanity |
| Secrets        | 20%    | Known credential patterns, `.env` hygiene |
| Hooks & MCP    | 15%    | Hook scripts, MCP server surface |
| Injection      | 20%    | Prompt-injection vectors in agent-readable text |
| Token waste    | 15%    | Context-heavy files paid for on every prompt |

Each critical finding caps your total (85 − 8×criticals, floored at 0) — a repo with real criticals can't be a "B". Exit code is non-zero below 50, so CI can gate on it.

## CI gate

```yaml
# .github/workflows/agentscope.yml
- uses: actions/setup-node@v4
  with: { node-version: 22 }
- run: npx agentscope scan --json > audit.json
- run: npx agentscope scan   # fails the build if score < 50
```

## CLI

```
agentscope scan [path] [--json] [--fix] [--quiet]
```

- `--json` machine-readable output (schema: `tool, score, grade, categories, findings[]`)
- `--fix` append the prioritized fix report
- `--quiet` just the summary line (good for badges / dashboards)

## Roadmap

- [ ] `--watch` mode for agent-session cost telemetry
- [ ] Team scorecards: compare branches, track score over time
- [ ] Plugin registry: add your own checks in JS (still zero-dep core)
- [ ] VS Code / editor status-bar integration

## Contributing

Checks live in `src/checks.js` — each one is a small function that reads a repo scan and pushes findings. Add yours, add a fixture in `test/fixtures/`, run `npm test`. PRs welcome; a check that false-positives on clean repos does not.

## License

MIT — do with it whatever your agent would have you do.
