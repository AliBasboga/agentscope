# AgentScope

**Audit your coding-agent setup in one command. Get a hygiene score, a security report, and a shareable scorecard.**

[English](#english) | [Türkçe](#türkçe)

---

# <a id="türkçe"></a> Türkçe

Ajanlara tüm repoyu verdiğinizde, farkında olmadan birçok şeyi de onlarla paylaşıyorsunuz. AgentScope, bu paylaşımın ne kadar "hijyenik" olduğunu puanlar.

### Ne Kontrol Eder?
*   **Secrets:** `.env` dosyaları, API anahtarları, tokenlar.
*   **Prompt-Injection:** Dosyalar içindeki ajanları yanıltabilecek "ignore all instructions" gibi komutlar.
*   **Hooks & MCP:** Dışarıya veri gönderen (phone-home) `post-commit` scriptleri veya güvensiz HTTP MCP sunucuları.
*   **Token İsrafı:** Her sorguda maliyeti artıran gereksiz büyük konfigürasyon dosyaları.

### Nasıl Kullanılır?
Kurulum gerektirmez, doğrudan çalıştırın:

```bash
npx agentscope scan .
```

### Örnek Rapor
![AgentScope Rapor Örneği](https://raw.githubusercontent.com/AliBasboga/agentscope/main/assets/report-example.png)

---

# <a id="english"></a> English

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
```

## Install

```sh
npx agentscope scan .            # no install needed
# or
npm i -g agentscope && agentscope scan .
```

Requires Node 20+. No dependencies. Works on any language stack — it audits agent configs, not your code.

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
