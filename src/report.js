// Terminal scorecard. ANSI only when piped to a TTY; otherwise plain text
// (so CI logs stay clean). No dependencies.

import { fixReport } from './scoring.js';

const useColor = process.stdout.isTTY;
const c = {
  reset: useColor ? '\x1b[0m' : '',
  bold: useColor ? '\x1b[1m' : '',
  dim: useColor ? '\x1b[2m' : '',
  red: useColor ? '\x1b[31m' : '',
  yellow: useColor ? '\x1b[33m' : '',
  green: useColor ? '\x1b[32m' : '',
  cyan: useColor ? '\x1b[36m' : '',
  magenta: useColor ? '\x1b[35m' : '',
};

const LABELS = {
  completeness: 'Config completeness',
  secrets:        'Secrets exposure',
  hooks:          'Hooks & MCP surface',
  injection:      'Injection vectors',
  waste:          'Token waste',
};

function bar(pct, width = 24) {
  const filled = Math.round((pct / 100) * width);
  const color = pct >= 75 ? c.green : pct >= 50 ? c.yellow : c.red;
  return `${color}${'█'.repeat(filled)}${'░'.repeat(width - filled)}${c.reset}`;
}

export function renderScorecard(result, withFix, repoDir = '.') {
  const out = [];
  const { score, grade, categories, findings, summaryLine } = result;

  out.push('');
  out.push(`${c.bold}${c.cyan}┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓${c.reset}`);
  out.push(`${c.bold}${c.cyan}┃${c.reset}  ${c.bold}AGENTSCOPE${c.reset} ${c.dim}· agent-hygiene scorecard${c.reset}              ${c.bold}${c.cyan}┃${c.reset}`);
  out.push(`${c.bold}${c.cyan}┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛${c.reset}`);
  out.push(
    `${c.bold}  ${c.cyan}${String(score).padStart(3)}${c.reset}/100  grade ${grade}   ` +
    `${bar(score)}   ${findings.filter((f) => f.severity === 'critical').length} critical · ` +
    `${findings.filter((f) => f.severity === 'warning').length} warning · ` +
    `${findings.filter((f) => f.severity === 'info').length} info${c.reset}`
  );
  out.push('');
  out.push(
    `  ${c.dim}completeness ${categories.completeness} · secrets ${categories.secrets} · hooks ${categories.hooks} · injection ${categories.injection} · waste ${categories.waste}${c.reset}`
  );
  out.push('');

  for (const [name, pts] of Object.entries(categories)) {
    out.push(`  ${bar(pts, 12)} ${String(pts).padStart(3)}  ${LABELS[name]}`);
  }
  out.push('');
  out.push(`${c.bold}  ${summaryLine}${c.reset}`);

  const crit = findings.filter((f) => f.severity === 'critical');
  const warns = findings.filter((f) => f.severity === 'warning');
  if (crit.length || warns.length) {
    out.push('');
    out.push(`${c.bold}${crit.length ? c.red : c.yellow}  Findings${c.reset} ${c.dim}(${crit.length + warns.length})${c.reset}`);
    for (const f of [...crit, ...warns]) {
      const tag = f.severity === 'critical' ? `${c.red}CRIT${c.reset}` : `${c.yellow}WARN${c.reset}`;
      out.push(`  ${tag} ${f.title}${f.file ? `${c.dim} (${f.file})${c.reset}` : ''}`);
      out.push(`       ${c.dim}${f.detail}${c.reset}`);
    }
  } else {
    out.push('');
    out.push(`  ${c.green}No critical or warning findings. Nice hygiene.${c.reset}`);
  }

  if (withFix) {
    const rows = fixReport(result, repoDir);
    out.push('');
    out.push(`${c.bold}  Fix report${c.reset} ${c.dim}(in priority order)${c.reset}`);
    if (rows.length === 0) {
      out.push('  Nothing actionable — you are all set.');
    }
    for (const r of rows) {
      const tag = r.severity === 'critical' ? `${c.red}#` : `${c.yellow}#`;
      out.push(`  ${tag} ${r.title}${r.file ? `${c.dim} (${r.file})${c.reset}` : ''}`);
      out.push(`      → ${r.fix}`);
    }
  }

  out.push('');
  out.push(`${c.dim}  Tip: share it — \`agentscope scan --json > audit.json\` for CI gates.${c.reset}`);
  out.push('');
  return out.join('\n');
}
