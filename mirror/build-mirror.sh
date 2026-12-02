#!/usr/bin/env bash
# Build one Agent Stack mirror with a series of logical commits and push it.
# usage: build-mirror.sh <slug> <repo> <upstream> <srcDir> <workRoot> "<description>"
set -euo pipefail
slug=$1 repo=$2 upstream=$3 src=$4 root=$5 desc=$6
here="$(cd "$(dirname "$0")" && pwd)"
gen() { node "$here/repo-files.mjs" "$slug" "$dst" "$1"; }
commit() { git add -A; git diff --cached --quiet || git commit -q -m "$1" -m "$2"; }

dst="$root/$repo"
rm -rf "$dst"; mkdir -p "$dst"
rsync -a --exclude .git "$src/" "$dst/"
cd "$dst"

# Upstream owners' GitHub setup (ownership, funding, templates, their CI) is not carried over.
rm -rf .github/CODEOWNERS .github/FUNDING.yml .github/ISSUE_TEMPLATE .github/DISCUSSION_TEMPLATE \
  .github/PULL_REQUEST_TEMPLATE.md .github/pull_request_template.md .github/PULL_REQUEST_TEMPLATE \
  .github/workflows .github/actions .github/dependabot.yml .github/label-sync.yml .github/release-please.yml \
  .github/labeler.yml .github/aw .github/agents .github/copilot-instructions.md .github/scripts \
  .github/release_packages.json .github/licenses.tmpl \
  CODEOWNERS FUNDING.yml SECURITY.md CODE_OF_CONDUCT.md CONTRIBUTING.md
# Langfuse: commercially licensed ee/ directories may not be redistributed.
if [ "$slug" = langfuse ]; then rm -rf ee web/src/ee worker/src/ee packages/shared/src/server/ee; fi
find .github -type d -empty -delete 2>/dev/null || true

git init -q -b main
git config user.name "Chaitanya Dhamdhere"
git config user.email "chaitu0608@users.noreply.github.com"
git config commit.gpgsign false

git add -A -- . ':(top,exclude,glob)*.md' ':(top,exclude)docs' ':(top,exclude)doc'
git diff --cached --quiet || git commit -q -m "Import $repo source code" -m "Source from $upstream. Original LICENSE and copyright notices are kept."
commit "Import official documentation" "README, docs and guides from $upstream."
gen maintainer; commit "Add maintainer files" "CODEOWNERS and CONTRIBUTING for the Agent Stack mirror."
gen workflow;   commit "Add secret-scan workflow" "Report-only gitleaks scan on push, weekly and on demand."
gen guide;      commit "Add Agent Stack guide" "AGENT-STACK.md: what $repo does in an agent swarm and how to wire it in."
gen skill;      commit "Add Claude Code skill" "Skill in .claude/skills so coding agents know how to use $repo."
gen readme;     commit "Add maintainer header to README" "Links to the Agent Stack guide, upstream and license."

if ! gh repo view "chaitu0608/$repo" >/dev/null 2>&1; then
  gh repo create "chaitu0608/$repo" --private --description "$desc" --homepage "https://github.com/chaitu0608/agent-stack" >/dev/null
fi
git remote add origin "https://github.com/chaitu0608/$repo.git"
git -c http.postBuffer=524288000 push -q -u origin main 2>&1 | tail -2
echo "OK $repo $(git rev-list --count HEAD) commits"
