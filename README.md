# AgentScope

<p align="center">
  <a href="README.tr.md"><b>🇹🇷 Türkçe versiyona git</b></a>
</p>

<p align="center">
  <img src="https://github.com/AliBasboga/agentscope/blob/main/assets/report-example.png?raw=true" alt="AgentScope Output" width="700"/>
</p>

<p align="center">
  <b>Audit your coding-agent setup in one command. Get a hygiene score, a security report, and a shareable scorecard.</b>
</p>

---

## 🚀 The Core Philosophy
Modern development relies on AI-powered agents (Claude Code, Cursor, Windsurf, etc.). You provide them deep access to your repository: your secrets, your CI hooks, your MCP servers, and your documentation.

**AgentScope** treats your repository's agent-config as a **security boundary**. It audits your setup to ensure that if an agent is compromised or misbehaves, your exposure is minimized.

## ⚡ Quick Start
No complex installation. Run it instantly via `npx`:

```bash
npx agentscope scan .
```

## 📊 What We Audit
We provide a comprehensive, weighted **0-100 score** based on five pillars:

| Category | Weight | What We Look For |
| :--- | :---: | :--- |
| **Completeness** | 30% | Is there a `CLAUDE.md`? Is your `.gitignore` actually effective? |
| **Secrets** | 20% | API keys, tokens, and sensitive `.env` files checked into git. |
| **Prompt Injection** | 20% | Hidden "ignore all previous instructions" payloads in docs. |
| **Hooks & MCP** | 15% | Dangerous `curl|bash` hooks or unencrypted HTTP MCP servers. |
| **Token Waste** | 15% | Large context files that drain your LLM token budget. |

> **CI Integration:** AgentScope exits with code `2` if your score is below 50, effectively gating your builds against dangerous agent configs.

## 🛠 Advanced Usage
```bash
agentscope scan [path] [options]
```

*   `--json`: Produce machine-readable JSON for dashboards or CI status tracking.
*   `--fix`: Receive an **actionable, prioritized fix report** for every vulnerability.
*   `--quiet`: Minimal output, perfect for CI/CD logging.

## 🧩 Why AgentScope?
Coding agents are essentially "autonomous interns" with root access. 
- **No Network calls:** Your repo stays on your machine.
- **Zero Dependencies:** Auditing security shouldn't introduce new supply-chain risks.
- **Actionable Hygiene:** We don't just find issues; we show you exactly how to patch them.

---

## 🗺️ Roadmap
- [ ] **Real-time Cost Telemetry:** Watch mode to track how much each file costs per agent request.
- [ ] **Multi-Branch Analytics:** Compare hygiene across feature branches vs. `main`.
- [ ] **Plugin Registry:** Community-driven custom security checks.

## 📄 License
MIT — Do with it whatever your agent would have you do.
