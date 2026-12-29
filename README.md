# AgentScope

<p align="center">
  <img src="https://raw.githubusercontent.com/AliBasboga/agentscope/main/assets/report-example.png" alt="AgentScope Scorecard" width="600"/>
</p>

<p align="center">
  <b>Audit your coding-agent setup in one command. Get a hygiene score, a security report, and a shareable scorecard.</b>
</p>

<p align="center">
  <a href="README.tr.md">Türkçe</a> | <b>English</b>
</p>

---

## 🚀 The Problem
You hand your repo to Claude Code, Codex, Cursor, or any CLI agent every day. AgentScope checks what that agent can see — and what it might do:

*   **Secrets:** API keys, tokens, or `.env` files mistakenly checked into version control.
*   **Prompt-Injection:** Hidden instructions designed to hijack your agent's behavior.
*   **Hook & MCP Risks:** Scripts that phone home or unencrypted MCP servers.
*   **Token Waste:** Excessive file scanning configurations that burn your LLM budget.

## ⚡ Quick Start
No installation required. Run it instantly via `npx`:

```bash
npx agentscope scan .
```

## 📊 How it Works
AgentScope performs a static analysis of your repository's agent-hygiene configuration and generates a weighted score from **0 to 100**.

| Category | Weight | Description |
| :--- | :--- | :--- |
| **Completeness** | 30% | Checks for `CLAUDE.md`, `.gitignore`, etc. |
| **Secrets** | 20% | Scans for credential patterns. |
| **Injection** | 20% | Detects prompt-injection payloads. |
| **Hooks & MCP** | 15% | Audits execution and communication risks. |
| **Token Waste** | 15% | Identifies context-bloat. |

> **CI Ready:** AgentScope returns an exit code of `2` if the score is below **50**, making it perfect for CI gates.

## 🛠 Usage
```bash
agentscope scan [path] [options]
```

*   `--json`: Output machine-readable results (schema: `score`, `grade`, `findings[]`).
*   `--fix`: Append a prioritized list of actionable fixes.
*   `--quiet`: Only output the summary line (ideal for dashboards/badges).

## 🛡️ CI/CD Integration
```yaml
# .github/workflows/agentscope.yml
- run: npx agentscope scan --json > audit.json
- run: npx agentscope scan   # Fails build if score < 50
```

## 🗺️ Roadmap
- [ ] **Watch Mode:** Real-time agent-session cost telemetry.
- [ ] **Trend Tracking:** Compare branches and track hygiene over time.
- [ ] **Plugin Registry:** Custom JS-based checks.

## 📄 License
MIT — Do with it whatever your agent would have you do.
