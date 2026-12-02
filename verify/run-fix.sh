#!/usr/bin/env bash
# Targeted re-runs with environment fixes. Reuses the work dirs from run.sh.
# usage: run-fix.sh <repo>
R=$1; T="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$T/logs" "$T/res"
W="$T/work/$R"; L="$T/logs/$R.log"; O="$T/res/$R.txt"; : > "$L"; : > "$O"
PNPM="$T/pnpm/node_modules/.bin/pnpm"
cd "$W" || exit 1
step() {
  local name=$1; shift; local t0=$(date +%s)
  echo "### $name: $*" >> "$L"
  if timeout 900 bash -o pipefail -c "$*" >> "$L" 2>&1; then r=PASS; else r="FAIL($?)"; fi
  echo "$r | $name | $(( $(date +%s)-t0 ))s | $*" >> "$O"
}
py() { export VIRTUAL_ENV="$PWD/.v" PATH="$PWD/.v/bin:$PATH"; }
case $R in
  genai-processors) py; step install "uv pip install -q -e '.[dev]' greenlet 'setuptools<81'"; step test "python -m pytest -q genai_processors --ignore=genai_processors/contrib -p no:cacheprovider 2>&1 | tail -15";;
  mem0) py; step install "uv pip install -q -e '.[test]' litellm langchain-core"; step test "python -m pytest tests -q -p no:cacheprovider --ignore=tests/vector_stores --ignore=tests/llms --ignore=tests/embeddings 2>&1 | tail -15";;
  obsidian-clipper) step test "TZ=America/Los_Angeles npm test 2>&1 | tail -8"; step build "npm run build:chrome 2>&1 | tail -5";;
  langfuse) step install "'$PNPM' install --frozen-lockfile 2>&1 | tail -8"; step typecheck "cd web && '$PNPM' run typecheck 2>&1 | tail -30";;
  markitdown) py; step test "cd packages/markitdown && python -m pytest tests -q -p no:cacheprovider 2>&1 | tail -15";;
  qmd) step typecheck "npm run test:types 2>&1 | tail -10"; step test "CI=true node ./node_modules/vitest/vitest.mjs run --testTimeout 60000 test/ 2>&1 | tail -15";;
esac
echo "DONE $R"
