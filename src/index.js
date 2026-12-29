#!/usr/bin/env node
// AgentScope — audit your coding-agent setup in one command.
// Zero dependencies. Node >= 20.

import path from 'node:path';
import { scan } from './scanner.js';
import { runChecks } from './checks.js';
import { score } from './scoring.js';
import { renderScorecard } from './report.js';

const USAGE = `agentscope <command> [path]

Commands:
  scan [path]        Audit a repo (default: .)
  help               Show this help

Flags:
  --json             Emit machine-readable JSON (for CI / dashboards)
  --fix              Also print a prioritized fix report
  --quiet            Only print the score line

Examples:
  agentscope scan .
  agentscope scan --json | tee audit.json
  agentscope scan --fix
`;

const args = process.argv.slice(2);
const cmd = args.find((a) => !a.startsWith('-')) || 'scan';
const flags = args.filter((a) => a.startsWith('-'));
const target = args.find((a) => !a.startsWith('-') && a !== cmd) || '.';

if (cmd === 'help' || flags.includes('-h') || flags.includes('--help')) {
  console.log(USAGE);
  process.exit(0);
}
if (cmd !== 'scan') {
  console.error(`unknown command: ${cmd}\n`);
  console.log(USAGE);
  process.exit(1);
}

const dir = path.resolve(target);
const findings = runChecks(await scan(dir));
const result = score(findings);

if (flags.includes('--json')) {
  console.log(JSON.stringify({ tool: 'agentscope', version: '0.1.0', path: dir, ...result }, null, 2));
} else if (flags.includes('--quiet')) {
  console.log(result.summaryLine);
} else {
  console.log(renderScorecard(result, flags.includes('--fix')));
}

// Non-zero exit when score is poor so CI gates on hygiene.
process.exit(result.score < 50 ? 2 : 0);
