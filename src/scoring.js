// Weighted hygiene scoring.
//
//   completeness  30%  (agent configs, README, lockfile, .gitignore sanity)
//   secrets        20%  (credentials in the repo / in .env)
//   hooks          15%  (hook + MCP server surface)
//   injection      20%  (prompt-injection vectors agents could read)
//   waste          15%  (context-heavy files that burn tokens every prompt)
//
// Penalty per severity: critical 12, warning 6, info 2 (of that category's
// points). Floor at 0.

import path from 'node:path';

const WEIGHTS = { completeness: 0.30, secrets: 0.20, hooks: 0.15, injection: 0.20, waste: 0.15 };
const PENALTY = { critical: 12, warning: 6, info: 2 };
const ORDER = ['completeness', 'secrets', 'hooks', 'injection', 'waste'];

export function score(findings) {
  const byCat = { completeness: [], secrets: [], hooks: [], injection: [], waste: [] };
  for (const f of findings) if (byCat[f.category]) byCat[f.category].push(f);

  const catScores = {};
  for (const cat of ORDER) {
    const pts = 100;
    const penalty = byCat[cat].reduce((acc, f) => acc + PENALTY[f.severity], 0);
    catScores[cat] = Math.max(0, pts - penalty);
  }

  let total = 0;
  for (const cat of ORDER) total += catScores[cat] * WEIGHTS[cat];
  let overall = Math.round(total);

  // Critical findings cap the total: a repo with N criticals cannot be "fine".
  // 85 minus 8 per critical, floored at 0 — so 5 criticals already lands you
  // in the 40s, and the demo "bad repo" lands in the single digits.
  const critCount = findings.filter((f) => f.severity === 'critical').length;
  if (critCount > 0) overall = Math.min(overall, Math.max(0, 85 - critCount * 8));

  // If no agent config exists at all, we cannot verify what agents see —
  // cap the grade at C regardless of how "clean" the repo otherwise is.
  if (findings.some((f) => /no agent config found/i.test(f.title))) {
    overall = Math.min(overall, 59);
  }

  const grade =
    overall >= 90 ? 'A' : overall >= 75 ? 'B' : overall >= 50 ? 'C' : overall >= 30 ? 'D' : 'F';
  const summaryLine =
    overall >= 90 ? `AgentScope: ${overall}/100 (${grade}) — clean enough to hand to an agent.` :
    overall >= 75 ? `AgentScope: ${overall}/100 (${grade}) — a few things to tighten up.` :
    overall >= 50 ? `AgentScope: ${overall}/100 (${grade}) — real risks here. Run --fix before your next agent session.` :
    `AgentScope: ${overall}/100 (${grade}) — this repo would make an agent nervous. Fix the criticals first.`;

  return {
    score: overall,
    grade,
    categories: catScores,
    findings,
    summaryLine,
    criticals: findings.filter((f) => f.severity === 'critical'),
    warnings: findings.filter((f) => f.severity === 'warning'),
  };
}

// Deterministic, most-urgent-first ordering for the fix report.
export function fixReport(result, repoDir) {
  const rows = [];
  let n = 0;
  const sevRank = { critical: 0, warning: 1, info: 2 };
  const ordered = [...result.findings].sort((a, b) => sevRank[a.severity] - sevRank[b.severity]);
  for (const f of ordered) {
    if (f.severity === 'info') continue;
    if (!f.fix) continue;
    n++;
    const loc = f.file ? f.file : null;
    rows.push({
      rank: n,
      severity: f.severity,
      category: f.category,
      title: f.title,
      fix: f.fix,
      file: loc ? path.relative(repoDir, loc).split(path.sep).join('/') || loc : null,
    });
  }
  return rows;
}
