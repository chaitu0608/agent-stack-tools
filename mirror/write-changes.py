"""Write CHANGES-FROM-UPSTREAM.md for a copy, from a real diff against the upstream checkout.

usage: python3 write-changes.py <upstream_checkout> <copy_dir> <upstream_slug> [<upstream_url>]

The upstream checkout must be a git clone. Files edited in place in that checkout (uncommitted
changes) are compared against the upstream commit, so they are reported as modified too.
"""
import os
import subprocess
import sys
from collections import defaultdict

sys.path.insert(0, os.path.dirname(__file__))
up, cp, slug = sys.argv[1], sys.argv[2], sys.argv[3]
url = sys.argv[4] if len(sys.argv) > 4 else f"https://github.com/{slug}"


def git(*a):
    return subprocess.run(["git", "-C", up, *a], capture_output=True, text=True).stdout.strip()


sha, date = git("log", "-1", "--format=%H %cs").split()
edited_in_place = [l[3:] for l in git("status", "--porcelain").splitlines() if l.startswith(" M")]
diff = __import__("json").loads(subprocess.run([sys.executable, os.path.join(os.path.dirname(__file__), "diff-upstream.py"), up, cp, "--json"], capture_output=True, text=True).stdout)
in_place = {f for f in edited_in_place if os.path.exists(os.path.join(cp, f))}
modified = sorted(set(diff["modified"]) | in_place)
diff["unchanged"] -= len(in_place - set(diff["modified"]))

ADDED = {
    "AGENT-STACK.md": "How this tool fits an agent swarm: install, quick start, wiring (written for Agent Stack).",
    "TESTING.md": "Results of running this repository's own build and tests.",
    "CONTRIBUTING.md": "Points contributions for the tool itself to the upstream project.",
    "CHANGES-FROM-UPSTREAM.md": "This file.",
    ".github/CODEOWNERS": "Maintainer of this copy.",
    ".github/workflows/secret-scan.yml": "Report-only gitleaks secret scan on push and weekly.",
    "DOCUMENTATION.md": "Project documentation: structure, internals, build, test and usage.",
}
REASON = {
    "README.md": "A short header was added at the top (maintainer, upstream link, license). The upstream README follows unchanged.",
    "CONTRIBUTING.md": "Replaced: contributions to the tool itself go upstream.",
    ".github/CODEOWNERS": "Replaced: the upstream code owners do not maintain this copy.",
    "pyproject.toml": "`mcp` capped below 2.0: mcp 2.x renamed `CallToolResult.isError`, which breaks the MCP tools (9 failing tests). Marked inline.",
    "site/src/components/Store/useFourthwall.ts": "Storefront token replaced with a placeholder so the repository holds no key-like strings. Marked inline.",
}
for f in modified:
    if f.startswith("cmd/generate/config/rules/"):
        REASON[f] = "Hard-coded sample secrets in the rule's test cases replaced with values generated at run time. Rule behaviour unchanged; the rule generator's output is identical. Marked inline."


def added_reason(f):
    if f in ADDED:
        return ADDED[f]
    if f.startswith(".claude/skills/"):
        return "Claude Code skill for using this tool (written for Agent Stack)."
    return "Added for Agent Stack."


groups = defaultdict(list)
for f in diff["removed"]:
    parts = f.split("/")
    key = "/".join(parts[:2]) if f.startswith(".github/") and len(parts) > 2 else f
    groups[key].append(f)

out = [
    "# Changes from upstream",
    "",
    f"This repository is a copy of **[{slug}]({url})**, taken at upstream commit "
    f"[`{sha[:12]}`]({url}/commit/{sha}) ({date}). It is maintained by Chaitanya Dhamdhere for "
    "[Agent Stack](https://github.com/chaitu0608/agent-stack). The original LICENSE and every copyright notice are kept.",
    "",
    "Everything that differs from that commit is listed below. This list was generated from a file-by-file "
    f"comparison: **{diff['unchanged']:,} files are identical to upstream**.",
    "",
    f"## Modified ({len(modified)})",
    "",
    "| File | Change |",
    "|---|---|",
    *[f"| `{f}` | {REASON.get(f, 'Changed for Agent Stack.')} |" for f in modified],
    "",
    f"## Added ({len(diff['added']) + (0 if 'CHANGES-FROM-UPSTREAM.md' in diff['added'] else 1)})",
    "",
    "| File | Purpose |",
    "|---|---|",
    *[f"| `{f}` | {added_reason(f)} |" for f in sorted(set(diff["added"]) | {"CHANGES-FROM-UPSTREAM.md"})],
    "",
    f"## Removed ({len(diff['removed'])})",
    "",
    "Only the upstream owners' own project setup was left out: their CI and release workflows (which need their "
    "secrets and accounts), issue and pull-request templates, funding and code-owner files, and their code of "
    "conduct and security contacts. No source code, tests or documentation of the tool were removed.",
    "",
    "| Path | Files |",
    "|---|---|",
    *[f"| `{k}` | {len(v)} |" for k, v in sorted(groups.items())],
    "",
    "## Verify it yourself",
    "",
    "```bash",
    f"git clone {url}.git upstream && git -C upstream checkout {sha}",
    "diff -rq --exclude=.git upstream .",
    "```",
    "",
]
open(os.path.join(cp, "CHANGES-FROM-UPSTREAM.md"), "w").write("\n".join(out))
print(f"{os.path.basename(cp)}: modified={len(modified)} added={len(diff['added'])} removed={len(diff['removed'])} unchanged={diff['unchanged']}")
