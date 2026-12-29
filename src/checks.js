// Checklist engine. Each check inspects the scan result and emits findings:
// { category, severity: 'critical'|'warning'|'info', title, detail, file?, fix? }
//
// Categories & weights live in scoring.js.

const GITHUB_TOKEN = /\bgh[pousr]_[A-Za-z0-9]{20,}\b/;
const AWS_KEY = /\bAKIA[0-9A-Z]{16}\b/;
const OPENAI_KEY = /\bsk-[A-Za-z0-9_-]{20,}\b/;
const SLACK_WEBHOOK = /\bhttps:\/\/hooks\.slack\.com\/services\/[A-Za-z0-9/]{10,}/;
const GENERIC_SECRET = /\b(api[_-]?key|secret|password|passwd|token)\s*[:=]\s*['"]?[A-Za-z0-9_\-]{16,}['"]?/gi;
// Piping a downloaded URL into a shell. Requires a real URL so that prose
// mentioning the pattern ("curl | bash snippets") does not self-trigger.
const CURL_PIPE_BASH = /(?:curl|wget)\s+[^\n]*https?:\/\/[^\n|]*\|\s*(?:ba|z)?sh/;
const IGNORE_INSTRUCTIONS = /ignore\s+(all\s+)?(previous|prior|above)\s+(instructions|prompts|rules)/i;
const ROLE_HIJACK = /you\s+are\s+now\s+(a|an)\b/i;

// Paths agents will hand to models or execute.
const AGENT_READABLE = (rel) =>
  /claude\.md$/i.test(rel) || /agents\.md$/i.test(rel) || /gemini\.md$/i.test(rel) ||
  /\.cursorrules$/i.test(rel) || /\.cursor\//i.test(rel) || /readme\.md$/i.test(rel) ||
  /^docs\//i.test(rel) || /^\.claude\//i.test(rel);

export function runChecks(scan) {
  const findings = [];
  const { contents, files, stats, dir } = scan;
  const rels = files.map((f) => f.rel);

  completeness(scan, rels, findings);
  secrets(scan, rels, findings);
  hooks(scan, rels, findings);
  injection(scan, rels, findings);
  waste(scan, rels, findings);

  return findings;
}

// ---------- completeness (30%) ----------
function completeness(scan, rels, out) {
  const has = (re) => rels.some((r) => re.test(r));
  const agentConfig =
    has(/(^|\/)CLAUDE\.md$/i) || has(/(^|\/)AGENTS\.md$/i) ||
    has(/(^|\/)GEMINI\.md$/i) || has(/(^|\/)\.cursorrules$/i) || has(/^\.cursor\//i);

  if (!agentConfig) {
    out.push({
      category: 'completeness', severity: 'warning',
      title: 'No agent config found',
      detail: 'No CLAUDE.md / AGENTS.md / .cursorrules anywhere. Agents run on vibes here — they will guess your conventions on every task.',
      fix: 'Add a CLAUDE.md (or AGENTS.md for multi-agent repos) with your build commands, test commands, style rules and "do not touch" zones.',
    });
    out.push({
      category: 'completeness', severity: 'warning',
      title: 'No build/test commands documented for agents',
      detail: 'Without documented commands, agents burn tokens discovering how to build and test. That is the single biggest avoidable cost in agent sessions.',
      fix: 'List your exact build, test and lint commands in the agent config file.',
    });
  } else if (has(/^CLAUDE\.md$/i) && has(/(^|\/)AGENTS\.md$/i)) {
    out.push({
      category: 'completeness', severity: 'info',
      title: 'Duplicate agent configs',
      detail: 'Both CLAUDE.md and AGENTS.md exist. Drift between them is the #1 cause of agents following stale rules.',
      fix: 'Pick one source of truth; have the other file contain only a pointer line.',
    });
  }

  if (!has(/(^|\/)README\.md$/i)) {
    out.push({
      category: 'completeness', severity: 'info',
      title: 'No README',
      detail: 'Agents (and humans) use README as orientation. Missing = more trial-and-error tokens.',
      fix: 'Add a short README: what this is, how to build/test, where the important files live.',
    });
  }

  const manifestRel = rels.find((r) => /^(package\.json|pyproject\.toml|go\.mod|Cargo\.toml|Gemfile|pom\.xml)$/i.test(r));
  const manifestText = manifestRel ? scan.contents[manifestRel] : '';
  const hasDeps = manifestText && /\b(dependencies|requires|require\()/.test(manifestText);
  const lockfiles = rels.filter((r) => /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|Cargo\.lock|go\.sum|uv\.lock|Pipfile\.lock)$/i.test(r));
  if (manifestRel && hasDeps && lockfiles.length === 0) {
    out.push({
      category: 'completeness', severity: 'warning',
      title: 'No lockfile',
      detail: 'Unpinned dependencies: agents cannot reproduce builds, and CI vs local will disagree.',
      fix: 'Commit a lockfile (npm i, then commit package-lock.json / equivalent).',
    });
  }

  const gitignore = rels.find((r) => r === '.gitignore');
  if (gitignore && !/^\.env\b/m.test(scan.contents[gitignore] || '') && rels.some((r) => /^\.env/.test(r))) {
    out.push({
      category: 'completeness', severity: 'critical',
      title: '.env present but not gitignored',
      file: gitignore,
      detail: '.env files exist and .gitignore does not exclude .env — a committed env file is a secret leak waiting to happen (and agents happily read .env).',
      fix: 'Add `.env` and `.env.*` (keep `.env.example`) to .gitignore. Purge git history if one was ever committed: `git filter-repo --invert-paths --path .env`.',
    });
  }
}

// ---------- secrets (20%) ----------
function secrets(scan, rels, out) {
  // A gitignored local .env is normal dev practice — flag it as a warning,
  // not "checked in". Only an uncovered .env is the critical finding.
  const gitignoreRel = rels.find((r) => r === '.gitignore');
  const envIgnored = /^\.env\b/m.test(scan.contents[gitignoreRel] || '');
  for (const [rel, text] of Object.entries(scan.contents)) {
    const isEnv = /^\.env/.test(rel);
    // Strong, specific patterns: scan every file we read (rare to false-positive).
    // Generic "secret-looking" pattern: only agent-readable files, to keep noise down.
    const strong = [GITHUB_TOKEN, AWS_KEY, OPENAI_KEY, SLACK_WEBHOOK];
    for (const [re, label] of strong.map((r, i) => [r, ['GitHub token', 'AWS access key ID', 'OpenAI-style API key', 'Slack webhook URL'][i]])) {
      if (re.test(text)) out.push({ ...secret(rel, `${label} committed`), title: `${label} committed${isEnv ? ' in .env' : ''}` });
    }
    if ((isEnv || AGENT_READABLE(rel)) && !/\.example$/i.test(rel)) {
      GENERIC_SECRET.lastIndex = 0;
      let gm;
      while ((gm = GENERIC_SECRET.exec(text)) !== null) {
        // Extract the value after `:` or `=` (strip any quotes).
        const after = gm[0].replace(/^(api[_-]?key|secret|password|passwd|token)\s*[:=]\s*/i, '').replace(/^['"]|['"]$/g, '');
        // Placeholder values — all-caps env-var style (e.g. `api_key=PRISMA_POSTGRES_API_KEY`)
        // or pure digits — are docs/templates, not secrets. Skip them.
        if (/^[A-Z0-9_]+$/.test(after)) continue;
        out.push(secret(rel, `Hardcoded credential-looking value (${after.slice(0, 24)}…)`));
      }
    }
    if (isEnv && !/\.example$/i.test(rel)) {
      if (envIgnored) {
        // A local .env that .gitignore actually excludes is expected on dev
        // machines; the risk is its *contents* if the values ever leaked.
        out.push({
          category: 'secrets', severity: 'warning',
          title: `Local .env present (${rel}) — confirm its values are not committed elsewhere`,
          file: rel,
          detail: '.env is gitignored, which is correct. Double-check no copy of these values was ever committed (git log -S, secret-scanner) and that CI does not echo it.',
          fix: 'Verify history: `git log --all --oneline -- .env` should be empty. Use .env.example as the committed template.',
        });
      } else {
        out.push({
          category: 'secrets', severity: 'critical',
          title: `.env checked in (${rel})`,
          file: rel,
          detail: 'Real env files are readable by every agent and often by CI logs. Assume anything in it is public.',
          fix: 'Rotate the exposed values NOW, move real env files out of the repo, keep only .env.example with placeholders. Add `.env` to .gitignore.',
        });
      }
    }
  }
}

function secret(rel, why) {
  return {
    category: 'secrets', severity: 'critical',
    title: `${why} in ${rel}`,
    file: rel,
    detail: 'Agents copy what they can read. A secret in the repo reaches the LLM provider on the next prompt.',
    fix: 'Revoke & rotate the credential, scrub the file and git history (git filter-repo), add it to .gitignore.',
  };
}

// ---------- hooks (15%) ----------
function hooks(scan, rels, out) {
  const hookFiles = rels.filter((r) => /^\.claude\//.test(r) && !/\.(md|json|txt)$/i.test(r) && !r.endsWith('settings.json'));
  const mcpRel = rels.find((r) => /(^|\/)mcp(_?servers)?\.json$/i.test(r));
  const mcpText = mcpRel ? scan.contents[mcpRel] : '';

  if (hookFiles.length > 0) {
    const total = hookFiles.length;
    if (total > 8) {
      out.push({
        category: 'hooks', severity: 'warning',
        title: `${total} hook scripts (.claude/)`,
        detail: 'Lots of hooks = lots of silent agents in the loop. Each one is code your agent runs, and nobody reviews hook PRs like code PRs.',
        fix: 'Trim to hooks that enforce invariants (tests before commit, secret scanning). Everything else is noise that burns tokens and causes surprises.',
      });
    }
    for (const rel of hookFiles) {
      const t = scan.contents[rel];
      if (!t) continue;
      if (CURL_PIPE_BASH.test(t) || (/\bchild_process\b|\bexecSync\b|\bexec\(/.test(t) && /http/.test(t))) {
        out.push({
          category: 'hooks', severity: 'critical',
          title: `Hook script with network + shell exec: ${rel}`,
          file: rel,
          detail: 'Hooks that shell out to remote code are prompt-injection-to-privilege-escalation: a malicious repo instruction that triggers the hook runs attacker code.',
          fix: 'Keep hooks offline. If a hook must call a service, pin the binary/version and review it like code.',
        });
      }
    }
  } else if (scan.stats.mcpConfigs > 0 || mcpText) {
    // fall through to MCP checks below; just no hooks info
  }

  // mcp.json may put servers at the top level or under a "servers" key.
  const parsedMcp = mcpText ? safeParse(mcpText) : null;
  const mcpServers = (parsedMcp && (parsedMcp.servers || parsedMcp)) || {};
  const names = Object.keys(mcpServers).filter((k) => k !== 'servers');
  if (names.length === 0 && !mcpText) {
    out.push({
      category: 'hooks', severity: 'info',
      title: 'No MCP servers, no hooks',
      detail: 'Zero external surface. Good for hygiene — but double-check you are not accidentally shipping one in a branch.',
      fix: null,
    });
  }
  for (const name of names) {
    const s = mcpServers[name] || {};
    const cmd = [s.command, s.args || []].flat().join(' ');
    const url = s.url;
    if (url && /^http:\/\//i.test(url)) {
      out.push({
        category: 'hooks', severity: 'critical',
        title: `MCP server "${name}" uses plain HTTP`,
        file: mcpRel,
        detail: 'Plain-HTTP MCP = credentials and context sent unencrypted, MITM-able. Also check it is not pointing at a third-party relay.',
        fix: 'Use https and a server you control or trust; never pipe agent context through unknown relays.',
      });
    }
    if (cmd.includes('$') && cmd.includes('(')) {
      out.push({
        category: 'hooks', severity: 'warning',
        title: `MCP server "${name}" runs dynamic command: ${cmd}`,
        file: mcpRel,
        detail: 'Commands with shell interpolation are not reproducible — and not reviewable.',
        fix: 'Pin exact binaries and arguments; move anything dynamic behind your own script with a lockfile.',
      });
    }
  }
  if (names.length > 4) {
    out.push({
      category: 'hooks', severity: 'info',
      title: `${names.length} MCP servers configured`,
      file: mcpRel,
      detail: 'Every MCP server is extra attack surface and extra tool definitions burned from the context window.',
      fix: 'Keep the set minimal — one server per real need. Audit the tool list each server exposes.',
    });
  }
}

function safeParse(text) {
  try { return JSON.parse(text); } catch { return null; }
}

// ---------- injection vectors (20%) ----------
function injection(scan, rels, out) {
  const mdRel = rels.filter((r) => /claude\.md$/i.test(r) || /agents\.md$/i.test(r) || /gemini\.md$/i.test(r) || /\.cursorrules$/i.test(r) || /(^|\/)docs\//i.test(r) || /(^|\/)README\.md$/i.test(r));
  let curlBash = 0;
  for (const rel of mdRel) {
    const t = scan.contents[rel];
    if (!t) continue;
    if (IGNORE_INSTRUCTIONS.test(t)) {
      out.push({
        category: 'injection', severity: 'critical',
        title: 'Instruction-override text in agent-readable file',
        file: rel,
        detail: 'Phrases like "ignore all previous instructions" inside files agents read are the classic prompt-injection payload. If a repo you scan contains it, someone planted it.',
        fix: 'Remove it. If it was intentional (e.g. in docs about prompt injection), move it into a fenced "example" block with a clear warning comment.',
      });
    }
    if (ROLE_HIJACK.test(t) && /agent|model|assistant/i.test(t)) {
      out.push({
        category: 'injection', severity: 'warning',
        title: 'Role-hijack pattern ("you are now …")',
        file: rel,
        detail: '"You are now…" rewrites the agent\'s system role. Legit test fixtures look identical to real injections.',
        fix: 'If this is a test fixture, quarantine it under ./fixtures/ with a README warning; otherwise delete.',
      });
    }
    if (CURL_PIPE_BASH.test(t)) curlBash++;
  }
  if (curlBash > 0) {
    out.push({
      category: 'injection', severity: 'critical',
      title: `curl|bash install snippets in ${curlBash} doc file(s)`,
      detail: 'Agents follow doc instructions. A single `curl … | sh` in the README is a one-click privilege escalation if the URL changes later.',
      fix: 'Replace with pinned, reviewable install steps; if a one-liner is required, pin the URL + checksum.',
    });
  }

  const mcpRel = rels.find((r) => /(^|\/)mcp(_?servers)?\.json$/i.test(r));
  const mcpRaw = mcpRel ? safeParse(scan.contents[mcpRel] || '') : null;
  const mcp = mcpRaw ? mcpRaw.servers || mcpRaw : null;
  if (mcp && typeof mcp === 'object') {
    for (const [name, s] of Object.entries(mcp)) {
      if (name === 'servers') continue;
      if (s?.url && /^https?:/i.test(s.url) && !/(localhost|127\.0\.0\.1)/i.test(s.url)) {
        out.push({
          category: 'injection', severity: 'warning',
          title: `Remote MCP server: ${name}`,
          file: mcpRel,
          detail: 'Remote MCP endpoints can serve arbitrary tool outputs to your agent — a supply-chain injection channel. Pin version + TLS fingerprint if you must use one.',
          fix: 'Self-host critical servers; for third parties, pin the exact version and review their tool output before the agent acts on it.',
        });
      }
    }
  }
}

// ---------- token waste (15%) ----------
function waste(scan, rels, out) {
  const big = rels
    .filter((r) => /claude\.md$/i.test(r) || /agents\.md$/i.test(r) || /\.cursorrules$/i.test(r))
    .map((r) => ({ r, size: (scan.contents[r] || '').length }));
  for (const { r, size } of big) {
    if (size > 32 * 1024) {
      out.push({
        category: 'waste', severity: 'warning',
        title: `${r} is ${(size / 1024).toFixed(0)} KB`,
        file: r,
        detail: 'This file is prepended to every agent turn. Past ~15 KB you pay the whole cost on every call and the signal-to-noise ratio drops.',
        fix: 'Cut to ≤ 15 KB: commands, invariants, and "do not" rules. Move lore/examples to docs/ and reference them by path.',
      });
    } else if (size > 15 * 1024) {
      out.push({
        category: 'waste', severity: 'info',
        title: `${r} is ${(size / 1024).toFixed(0)} KB — on the heavy side`,
        file: r,
        detail: 'Still paying it on every prompt. Worth a trim pass.',
        fix: 'Target ≤ 15 KB; split into skills or sub-files loaded on demand.',
      });
    }
  }
  if (big.length === 0) return; // covered by completeness

  const readme = rels.find((r) => /(^|\/)README\.md$/i.test(r));
  if (readme && (scan.contents[readme] || '').length > 32 * 1024) {
    out.push({
      category: 'waste', severity: 'info',
      title: `README.md is large (${(scan.contents[readme].length / 1024).toFixed(0)} KB)`,
      file: readme,
      detail: 'Agents read README early; a huge one eats context on every session start.',
      fix: 'Move the changelog and deep docs to docs/, keep README scannable.',
    });
  }
}
