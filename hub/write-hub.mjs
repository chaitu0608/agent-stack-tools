#!/usr/bin/env node
// Builds the private hub repo: one README with how to use every Agent Stack repo, plus one page per repo.
// usage: write-hub.mjs <hubDir> <verifyDir>
import fs from 'node:fs';
import path from 'node:path';
const DATA = process.env.AGENT_STACK_DATA || new URL('../../agent-stack/data/tools.mjs', import.meta.url).href;
const { tools, layers, OWNER } = await import(DATA);

const [hub, V] = process.argv.slice(2);
const notes = JSON.parse(fs.readFileSync(path.join(V, 'notes.json'), 'utf8'));
const repoOf = (t) => t.repo;
// copies kept private: Langfuse (ee/ code left out), AI Flow Kit (a renamed Genkit), llm-wiki (no licence),
// and gitleaks, promptfoo, magika (their test data holds sample keys that secret scanners flag)
const PRIVATE = new Set(['langfuse', 'ai-flow-kit', 'llm-wiki', 'gitleaks', 'promptfoo', 'magika']);
const res = (repo) => {
  const f = path.join(V, 'res', `${repo}.txt`);
  return fs.existsSync(f) ? fs.readFileSync(f, 'utf8').trim().split(/\n(?=(?:PASS|FAIL))/).filter((x) => /^(PASS|FAIL)/.test(x)).map((l) => { const [r, name, , ...cmd] = l.split(' | '); return { r: r.trim(), name: name.trim(), cmd: cmd.join(' | ').replace(/'?\/(private\/tmp|tmp|Users)\/[^\s']*\/verify\/([^\s']+)'?/g, '$2') }; }) : [];
};
fs.mkdirSync(path.join(hub, 'repos'), { recursive: true });

const rows = [];
for (const l of layers) {
  const ts = tools.filter((t) => t.layer === l.id);
  rows.push(`\n### ${l.name}\n\n| Repo | What it does | Tested |\n|---|---|---|`);
  for (const t of ts) {
    const n = notes[repoOf(t)] || {};
    rows.push(`| [${t.repo}](repos/${t.repo}.md) | ${t.short} | ${n.overall || 'Checked'} |`);
    const steps = res(repoOf(t));
    const page = `# ${t.name} — \`${OWNER}/${t.repo}\`

${t.tagline}

**Layer:** ${l.name} · **Upstream:** ${t.url || `https://github.com/${t.upstream}`} (${t.org}) · **License:** ${t.license}

## Get it

\`\`\`bash
${t.gist ? `git clone ${t.url}.git llm-wiki   # the original idea file` : PRIVATE.has(t.repo) ? `git clone https://github.com/${t.upstream}.git   # the official repository` : `gh repo clone ${OWNER}/${t.repo}\ncd ${t.repo}`}
\`\`\`

## Use it

**Install**

\`\`\`bash
${t.install}
\`\`\`

**Quick start**

\`\`\`${t.lang}
${t.quickstart}
\`\`\`

**Step by step**

${t.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

**Its job in a swarm:** ${t.role}

## Test it yourself

${steps.length ? `These are the exact commands that were run on this repo, with their results:

| Step | Result | Command |
|---|---|---|
${steps.map((s) => `| ${s.name} | ${s.r.startsWith('PASS') ? 'PASS' : s.r.startsWith('FAIL') ? 'FAIL' : s.r} | \`${s.cmd.replace(/\|/g, '\\|').slice(0, 170)}\` |`).join('\n')}` : 'No automated checks.'}

${n.summary ? `**Result:** ${n.summary}\n` : ''}${n.skipped ? `\n**Not tested here:** ${n.skipped}\n` : ''}
## In the repo

${PRIVATE.has(t.repo) ? '> My copy of this one is private. Use the official repository above; the guide and skill below are also on the Agent Stack site.\n\n' : ''}- \`CHANGES-FROM-UPSTREAM.md\` — the exact upstream commit and every file that differs
- \`AGENT-STACK.md\` — how it fits a swarm
- \`TESTING.md\` — full test report with output
- \`.claude/skills/${t.slug}/SKILL.md\` — Claude Code skill (installed as \`agentstack-${t.slug}\`)
- Official docs: ${t.docs}

[← All repos](../README.md)
`;
    fs.writeFileSync(path.join(hub, 'repos', `${t.repo}.md`), page);
  }
}

const readme = `# Agent Stack workbench

An index of every Agent Stack repo on [@${OWNER}](https://github.com/${OWNER}): what each one does, how to use it, and how it tested.

- Public site: https://chaitanya-agent-stack.vercel.app
- Site source, doctor CLI and skills: https://github.com/${OWNER}/agent-stack

## Start in five minutes

\`\`\`bash
# 1. see what already works on this machine
npx github:${OWNER}/agent-stack doctor

# 2. install the Claude Code skills (agentstack-*)
npx github:${OWNER}/agent-stack skills

# 3. clone any repo below
gh repo clone ${OWNER}/<repo>
\`\`\`

Each public copy contains \`CHANGES-FROM-UPSTREAM.md\` (the exact upstream commit and every file that differs), \`AGENT-STACK.md\` (how to use it in a swarm), \`TESTING.md\` (how it tested) and a Claude Code skill. Langfuse, AI Flow Kit, gitleaks, promptfoo and Magika are listed with their official repositories.

## All repos
${rows.join('\n')}


## Rules for these copies

- Each repo is a copy of an open-source project. It keeps its original license and credits its authors; my additions are the guide, the skill, the test report and the secret-scan workflow.
- Fixes to the tools themselves belong upstream (the links on each page).
- Never commit keys: every repo runs a report-only gitleaks scan on push.
`;
fs.writeFileSync(path.join(hub, 'README.md'), readme);
console.log(`hub: README + ${tools.length} repo pages`);
