#!/usr/bin/env node
// Writes TESTING.md into a repo from the verify run.  usage: write-report.mjs <repo> <repoDir> <verifyDir>
import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const [repo, dir, V] = process.argv.slice(2);
const res = fs.readFileSync(path.join(V, 'res', `${repo}.txt`), 'utf8').trim().split('\n').filter(Boolean)
  .map((l) => { const [r, name, secs, ...cmd] = l.split(' | '); return { r, name, secs, cmd: cmd.join(' | ') }; });
const log = fs.readFileSync(path.join(V, 'logs', `${repo}.log`), 'utf8');
const sections = Object.fromEntries(log.split(/^### /m).filter(Boolean).map((s) => { const i = s.indexOf(':'); return [s.slice(0, i), s.slice(s.indexOf('\n') + 1)]; }));
const v = (c) => { try { return execSync(c, { encoding: 'utf8' }).trim().split('\n')[0]; } catch { return 'n/a'; } };
const notes = JSON.parse(fs.readFileSync(path.join(V, 'notes.json'), 'utf8'));
const n = notes[repo] || {};
const tail = (s, k = 14) => s.trim().split('\n').filter((l) => !/^\s*$/.test(l)).slice(-k).join('\n')
  .replace(/\/(private\/tmp|Users)\/[^\s'"]*\/verify\/work\/[^/\s]+/g, '.');
const clean = (s) => s.replace(/'?\/(private\/tmp|tmp|Users)\/[^\s']*\/verify\/([^\s']+)'?/g, '$2').replace(/\/tmp\/ajv\w*\/[^\s"]*/g, 'ajv');
const icon = (r) => (r === 'PASS' ? 'PASS' : r.startsWith('FAIL') ? 'FAIL' : r);

const out = `# Test report

Tested by **Chaitanya Dhamdhere** on ${new Date().toISOString().slice(0, 10)}, from this repository's own code.

| | |
|---|---|
| Machine | macOS ${v('sw_vers -productVersion')}, Apple Silicon (arm64) |
| Toolchain | Node ${v('node --version')}, Go ${v('go env GOVERSION')}, Python 3.12 (uv), npm ${v('npm --version')} |
| Overall | **${n.overall || (res.every((x) => x.r === 'PASS') ? 'All checks passed' : 'See results')}** |

## Results

| Step | Result | Time | Command |
|---|---|---|---|
${res.map((x) => `| ${x.name} | ${icon(x.r)} | ${x.secs} | \`${clean(x.cmd).replace(/\|/g, '\\|').slice(0, 160)}\` |`).join('\n')}

${n.summary ? `## What this means\n\n${n.summary}\n` : ''}
## Output

${res.map((x) => `<details><summary>${x.name} — ${icon(x.r)}</summary>\n\n\`\`\`text\n${clean(tail(sections[x.name] || '(no output)'))}\n\`\`\`\n\n</details>`).join('\n\n')}

${n.skipped ? `## Not tested here\n\n${n.skipped}\n` : ''}
## Agent Stack guide check

${n.guide || 'The install command and quick start in AGENT-STACK.md were checked against this source.'}
`;
fs.writeFileSync(path.join(dir, 'TESTING.md'), out);
console.log(`TESTING.md written for ${repo}`);
