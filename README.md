# Agent Stack tools

The scripts behind [Agent Stack](https://github.com/chaitu0608/agent-stack): building credited copies of open-source agent tools, testing each one with its own build and test suite, and writing the reports and the usage index. By **Chaitanya Dhamdhere**.

The tool catalogue they read lives in `agent-stack/data/tools.mjs`. Clone both side by side:

```bash
gh repo clone chaitu0608/agent-stack
gh repo clone chaitu0608/agent-stack-tools
```

or point `AGENT_STACK_DATA` at another copy of `tools.mjs`.

## mirror/ — build a copy of a tool

| File | Does |
|---|---|
| `build-mirror.sh` | Copies an upstream checkout, drops the owners' GitHub setup (CODEOWNERS, funding, templates, their CI), keeps LICENSE and NOTICE, then commits in steps: source, docs, maintainer files, secret-scan workflow, guide, skill, README header. |
| `repo-files.mjs` | Writes the added files: `AGENT-STACK.md`, the Claude Code skill, CODEOWNERS/CONTRIBUTING, the gitleaks workflow and the README header. |
| `run-all.sh` | Runs `build-mirror.sh` for every tool. Set `AGENT_STACK_WORK` to a folder with `mirrors/` (upstream clones) and `repos/` (output). |
| `diff-upstream.py` | File-by-file comparison of a copy with its upstream checkout: removed, added, modified, identical. |
| `write-changes.py` | Writes `CHANGES-FROM-UPSTREAM.md` from that diff, pinned to the exact upstream commit, including files edited in place. |

```bash
mirror/build-mirror.sh mem0 mem0 mem0ai/mem0 ./mirrors/mem0 ./repos "Memory layer for agents."
```

Repos with commercially licensed parts are trimmed (Langfuse's `ee/` folders are left out), and repos without a licence are not copied. After building, check that every file upstream tracks is tracked in the copy too: an upstream `.gitignore` can hide tracked files from `git add -A`.

## verify/ — test a repo with its own suite

| File | Does |
|---|---|
| `run.sh <repo>` | Copies the repo to `verify/work/`, runs its own install, build and tests (one recipe per repo), writes `verify/res/<repo>.txt` and `verify/logs/<repo>.log`. Every step uses `pipefail` and a time limit. |
| `run-fix.sh <repo>` | Re-runs with environment fixes (optional extras, pinned pnpm, time zone, CI mode). |
| `skillcheck.py` | Validates Agent Skills: frontmatter, `name` matches the folder, a real body, valid plugin manifests. |
| `write-report.mjs` | Turns the results into the repo's `TESTING.md`. |

```bash
AGENT_STACK_SRC=../repos verify/run.sh gitleaks
cat verify/res/gitleaks.txt
```

Needs Node 22+, Go, Python 3.12 via [uv](https://docs.astral.sh/uv/), and `timeout` (coreutils on macOS).

## hub/ — the usage index

`write-hub.mjs` writes [agent-stack-workbench](https://github.com/chaitu0608/agent-stack-workbench): one page per repo with how to clone, install, run and test it, and its results.

## License

MIT © 2026 Chaitanya Dhamdhere. The tools these scripts copy keep their own licenses.
