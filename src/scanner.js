// Repo discovery: walk the tree, categorize files, read agent-relevant ones.
// Skips node_modules/.git/dist by default. Pure fs/promises, no deps.

import fs from 'node:fs/promises';
import path from 'node:path';

const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', 'out', 'coverage',
  '__pycache__', '.venv', 'venv', 'vendor', 'target', '.idea',
  'fixtures', // synthetic test data — real secrets live elsewhere
]);

const MAX_FILE_BYTES = 512 * 1024; // don't read whole binaries into memory

export async function scan(dir) {
  const files = [];
  const stats = { totalFiles: 0, agentConfigFiles: 0, hookScripts: 0, mcpConfigs: 0 };

  await walk(dir, dir, files, 0);
  for (const f of files) {
    stats.totalFiles++;
    const base = path.basename(f.rel).toLowerCase();
    if (
      base === 'claude.md' || base === 'agents.md' || base === 'claude' ||
      base === '.cursorrules' || base === 'rules' || base.startsWith('.cursor')
    ) stats.agentConfigFiles++;
    if (f.rel.includes('.claude') && (base.endsWith('.sh') || base.endsWith('.js') || base.endsWith('.py'))) {
      stats.hookScripts++;
    }
    if (base === 'mcp.json' || base === 'mcp_servers.json' || base.endsWith('mcp.json')) stats.mcpConfigs++;
  }

  const interesting = pickInteresting(files);
  const contents = {};
  await Promise.all(
    interesting.map(async (f) => {
      try {
        const st = await fs.stat(path.join(dir, f.rel));
        if (st.size <= MAX_FILE_BYTES) contents[f.rel] = await fs.readFile(path.join(dir, f.rel), 'utf8');
      } catch { /* unreadable — skip */ }
    })
  );

  return { dir, files, stats, contents };
}

async function walk(base, root, out, depth) {
  if (depth > 8) return;
  let entries;
  try {
    entries = await fs.readdir(root, { withFileTypes: true });
  } catch {
    return;
  }
  for (const e of entries) {
    if (e.isDirectory()) {
      if (SKIP_DIRS.has(e.name)) continue;
      await walk(base, path.join(root, e.name), out, depth + 1);
    } else if (e.isFile()) {
      const abs = path.join(root, e.name);
      out.push({ rel: path.relative(base, abs).split(path.sep).join('/'), abs });
    }
  }
}

function pickInteresting(files) {
  const keep = [];
  for (const f of files) {
    const b = path.basename(f.rel).toLowerCase();
    if (
      b === 'claude.md' || b === 'agents.md' || b === 'readme.md' ||
      b === '.cursorrules' || b === 'mcp.json' || b === 'mcp_servers.json' ||
      b === 'settings.json' || b === 'claude.json' || b === '.claude.json' ||
      b === 'env' || b === '.env' || b === '.env.example' || b === '.gitignore' ||
      b === 'gemini.md' || b === 'codex.md' || b === 'rules' ||
      f.rel.startsWith('.claude/') && (b.endsWith('.sh') || b.endsWith('.js') || b.endsWith('.py') || b.endsWith('.md') || b === 'settings.json') ||
      f.rel.startsWith('.cursor/')
    ) {
      keep.push(f);
    }
  }
  return keep.slice(0, 400); // safety cap
}
