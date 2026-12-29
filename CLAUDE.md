# AgentScope

Zero-dependency Node CLI (ESM, Node >= 20). No package-manager lockfile by design.

## Commands
- Tests: `node --test test/scan.test.js` (pin the file; `node --test test/` directory form is version-dependent)
- Scan self: `node src/index.js scan .`

## Architecture
- `src/scanner.js` — walks the repo, reads agent-relevant files (skips `fixtures/`)
- `src/checks.js` — checklist engine; each check reads a scan and pushes findings
- `src/scoring.js` — weighted 0–100 score; criticals cap the total
- `src/report.js` — terminal scorecard
- `src/index.js` — CLI entry (commander-style arg parsing, no deps)

## Rules
- No new dependencies. No network calls from the scanner.
- New checks need a fixture under `test/fixtures/` plus a test in `test/scan.test.js`.
- Finding copy: one line of why it matters, one line of the concrete fix.
