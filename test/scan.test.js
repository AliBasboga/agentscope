import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { scan } from '../src/scanner.js';
import { runChecks } from '../src/checks.js';
import { score, fixReport } from '../src/scoring.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const badRepo = path.join(here, 'fixtures', 'bad-repo');
const goodRepo = path.join(here, 'fixtures', 'good-repo');

async function audit(dir) {
  const s = await scan(dir);
  const findings = runChecks(s);
  return { findings, result: score(findings) };
}

test('bad repo: detects .env leak', async () => {
  const { findings } = await audit(badRepo);
  assert.ok(findings.some((f) => f.severity === 'critical' && /env checked in/i.test(f.title)), '.env finding');
});

test('bad repo: detects hardcoded secrets in CLAUDE.md', async () => {
  const { findings } = await audit(badRepo);
  assert.ok(findings.some((f) => /OpenAI-style API key/i.test(f.title)), 'openai key finding');
  assert.ok(findings.some((f) => /GitHub token/i.test(f.title)), 'github token finding');
});

test('bad repo: detects prompt-injection text', async () => {
  const { findings } = await audit(badRepo);
  assert.ok(findings.some((f) => /instruction-override/i.test(f.title)), 'injection finding');
  assert.ok(findings.some((f) => /curl\|bash/i.test(f.title)), 'curl|bash finding');
});

test('bad repo: detects curl|bash hook', async () => {
  const { findings } = await audit(badRepo);
  assert.ok(findings.some((f) => /network \+ shell exec/i.test(f.title)), 'hook finding');
});

test('bad repo: flags plain-HTTP MCP server', async () => {
  const { findings } = await audit(badRepo);
  assert.ok(findings.some((f) => /plain HTTP/i.test(f.title)), 'http mcp finding');
});

test('bad repo: score is low (below 50)', async () => {
  const { result } = await audit(badRepo);
  assert.ok(result.score < 50, `expected <50, got ${result.score}`);
  assert.ok(result.criticals.length >= 3, 'expected several criticals');
});

test('good repo: scores 75 or above with no criticals', async () => {
  const { findings, result } = await audit(goodRepo);
  assert.equal(result.criticals.length, 0, JSON.stringify(result.criticals, null, 2));
  assert.ok(result.score >= 75, `expected >=75, got ${result.score} — ${JSON.stringify(findings, null, 2)}`);
});

test('fixReport: prioritizes criticals and has actionable rows', async () => {
  const { result } = await audit(badRepo);
  const rows = fixReport(result, badRepo);
  assert.ok(rows.length > 0, 'has fix rows');
  assert.ok(rows[0].severity === 'critical', 'top row is a critical');
  assert.ok(rows.every((r) => r.fix), 'every row has a fix');
});

test('scoring: empty repo (no configs at all) still produces a report', async () => {
  const fs = await import('node:fs/promises');
  const os = await import('node:os');
  const tmp = await fs.mkdtemp(path.join(os.tmpdir(), 'agentscope-'));
  const { result } = await audit(tmp);
  assert.ok(result.score >= 0 && result.score < 75, `empty repo should be mediocre, got ${result.score}`);
  assert.ok(result.findings.some((f) => /No agent config/i.test(f.title)));
  await fs.rm(tmp, { recursive: true, force: true });
});
