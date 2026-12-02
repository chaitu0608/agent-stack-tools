#!/usr/bin/env node
// Writes the Agent Stack files into a mirror checkout.
// usage: node repo-files.mjs <slug> <repoDir> <part>
//   part: maintainer | workflow | guide | skill | readme
import fs from 'node:fs';
import path from 'node:path';
const DATA = process.env.AGENT_STACK_DATA || new URL('../../agent-stack/data/tools.mjs', import.meta.url).href;
const { tools, layers, OWNER, AUTHOR } = await import(DATA);

const [slug, dir, part] = process.argv.slice(2);
const t = tools.find((x) => x.slug === slug);
if (!t || !dir || !part) { console.error('usage: repo-files.mjs <slug> <dir> <part>'); process.exit(1); }
const layer = layers.find((l) => l.id === t.layer);
const byslug = Object.fromEntries(tools.map((x) => [x.slug, x]));
const up = t.url || `https://github.com/${t.upstream}`;
const site = `https://github.com/${OWNER}/agent-stack`;
const w = (rel, s) => { const p = path.join(dir, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s); };

if (part === 'maintainer') {
  w('.github/CODEOWNERS', `* @${OWNER}\n`);
  w('CONTRIBUTING.md', `# Contributing

This repository is maintained by **${AUTHOR}** ([@${OWNER}](https://github.com/${OWNER})) as part of
[Agent Stack](${site}).

- Open an issue or pull request on this repository for changes to the Agent Stack guide, skill or CI.
- Fixes to the ${t.name} code itself are best sent upstream as well: ${up}.
- Keep the existing license and copyright notices intact.
`);
}

if (part === 'workflow') {
  w('.github/workflows/secret-scan.yml', `# Agent Stack — secret scan (report only). Maintained by ${AUTHOR}.
name: Secret scan

on:
  push:
    branches: [main]
  schedule:
    - cron: '0 6 * * 1'
  workflow_dispatch:

permissions:
  contents: read

jobs:
  gitleaks:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4

      - name: Install gitleaks
        run: |
          curl -sSfL https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_linux_x64.tar.gz | tar xz gitleaks
          ./gitleaks version

      - name: Scan working tree
        run: ./gitleaks dir . --redact --no-banner --exit-code 0 --report-format json --report-path gitleaks.json

      - name: Summary
        run: |
          n=$(jq length gitleaks.json)
          echo "Findings: $n"
          {
            echo "### Secret scan"
            echo ""
            echo "| Repository | Findings |"
            echo "|---|---|"
            echo "| \${{ github.repository }} | $n |"
            echo ""
            echo "Report-only: upstream test fixtures often contain fake keys on purpose."
          } >> "$GITHUB_STEP_SUMMARY"
          jq -r 'group_by(.RuleID) | map("\\(.[0].RuleID): \\(length)") | .[]' gitleaks.json || true
`);
}

if (part === 'guide') {
  const pairs = t.pairs.map((p) => byslug[p]).filter(Boolean)
    .map((p) => `- **${p.name}** — ${p.tagline} ([mirror](https://github.com/${OWNER}/${p.repo}))`).join('\n');
  w('AGENT-STACK.md', `# ${t.name} in the Agent Stack

> Guide written by **${AUTHOR}** for [Agent Stack](${site}).
> Upstream project: [${t.upstream}](${up}) by ${t.org} · License: ${t.license} (see LICENSE).

**Layer:** ${layer.name} — ${layer.blurb}

## What it is

${t.what}

## Its job in a swarm

${t.role}

## Install

\`\`\`bash
${t.install}
\`\`\`

## Quick start

\`\`\`${t.lang}
${t.quickstart}
\`\`\`

## Wiring it in, step by step

${t.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## Works well with

${pairs}
${t.note ? `\n## Note on this mirror\n\n${t.note}\n` : ''}
## Check it is connected

${t.check ? `Run \`npx github:${OWNER}/agent-stack doctor\` — it runs \`${t.check.cmd}\` and reports this tool on the Agent Stack dashboard.` : 'This is a library/protocol used inside your app; there is no machine-level check. The dashboard shows the mirror and upstream activity.'}

## Official documentation

${t.docs}
`);
}

if (part === 'skill') {
  w(`.claude/skills/${t.slug}/SKILL.md`, `---
name: ${t.slug}
description: Use ${t.name} (${t.tagline.replace(/:/g, ' -')}) when the task needs the ${layer.name.toLowerCase()} layer of an agent swarm. Covers install, quick start and wiring.
---

# ${t.name}

Written by ${AUTHOR} for Agent Stack. Upstream: ${up} (${t.license}).

## When to use

${t.role}

## Install

\`\`\`bash
${t.install}
\`\`\`

## Minimal working example

\`\`\`${t.lang}
${t.quickstart}
\`\`\`

## Steps

${t.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

## Rules

- Check the official docs before relying on an API detail: ${t.docs}
- Ask the user before any action that sends, deploys, deletes or spends money.
- Keep secrets in environment variables, never in code or commits.
`);
}

if (part === 'readme') {
  const candidates = ['README.md', 'Readme.md', 'readme.md'];
  const f = candidates.find((c) => fs.existsSync(path.join(dir, c)));
  const header = `> **Maintained by [${AUTHOR}](https://github.com/${OWNER})** as part of [Agent Stack](${site}).
> Swarm guide: [AGENT-STACK.md](AGENT-STACK.md) · Upstream: [${t.upstream}](${up}) · License: ${t.license}

`;
  if (f) { const p = path.join(dir, f); fs.writeFileSync(p, header + fs.readFileSync(p, 'utf8')); }
  else w('README.md', header + `# ${t.name}\n\n${t.tagline}\n`);
}
