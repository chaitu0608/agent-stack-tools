#!/usr/bin/env bash
# usage: run.sh <repo>   — copies the repo, runs its own build/tests, writes res/<repo>.txt
R=$1; T="$(cd "$(dirname "$0")" && pwd)"
SRC="${AGENT_STACK_SRC:?set AGENT_STACK_SRC to the folder that holds the repos to test}"
mkdir -p "$T/work" "$T/logs" "$T/res"
W="$T/work/$R"; L="$T/logs/$R.log"; O="$T/res/$R.txt"; : > "$L"; : > "$O"
FROM="$SRC/$R"
rm -rf "$W"; mkdir -p "$W"; rsync -a --exclude .git "$FROM/" "$W/"; cd "$W"
step() { # name, command...
  local name=$1; shift; local t0=$(date +%s)
  echo "### $name: $*" >> "$L"
  if timeout 480 bash -o pipefail -c "$*" >> "$L" 2>&1; then r=PASS; else r="FAIL($?)"; fi
  echo "$r | $name | $(( $(date +%s)-t0 ))s | $*" >> "$O"
}
py() { uv venv -q -p 3.12 .v >/dev/null 2>&1; export VIRTUAL_ENV="$PWD/.v" PATH="$PWD/.v/bin:$PATH"; }
case $R in
  ai-flow-kit) step go-test "cd go && go test ./core/... ./ai/... ./genkit/... 2>&1 | tail -40"
               py; step py-test "cd py && uv sync -q --all-packages && uv run pytest packages/genkit -q -x -p no:cacheprovider 2>&1 | tail -15";;
  js-genai) step install "npm ci --no-audit --no-fund"; step build "npm run build 2>&1 | tail -5"; step unit-test "npm run unit-test 2>&1 | tail -25";;
  genai-processors) py; step install "uv pip install -q -e '.[dev]' || uv pip install -q -e . pytest absl-py"; step test "python -m pytest -q genai_processors --ignore=genai_processors/contrib -p no:cacheprovider 2>&1 | tail -15";;
  conductor) step validate "python3 \"$T/skillcheck.py\" 'skills/*/SKILL.md' plugin.json .claude-plugin/marketplace.json";;
  mem0) py; step install "uv pip install -q -e '.[test]' litellm || uv pip install -q -e . pytest pytest-mock pytest-asyncio litellm"; step test "python -m pytest tests -q -p no:cacheprovider --ignore=tests/vector_stores --ignore=tests/llms --ignore=tests/embeddings 2>&1 | tail -15";;
  langextract) py; step install "uv pip install -q -e '.[all,test]'"; step test "python -m pytest tests -q -p no:cacheprovider --ignore=tests/pr_security_check_test.py 2>&1 | tail -15";;
  markitdown) py; step install "cd packages/markitdown && uv pip install -q -e '.[all]' pytest pyyaml"; step test "cd packages/markitdown && python -m pytest tests -q -p no:cacheprovider 2>&1 | tail -15";;
  crawl4ai) py; step install "uv pip install -q -e ."; step browser-setup "crawl4ai-setup 2>&1 | tail -5"
            step real-crawl "python -c \"import asyncio
from crawl4ai import AsyncWebCrawler
async def m():
    async with AsyncWebCrawler() as c:
        r=await c.arun(url='https://example.com'); print(r.success, r.markdown[:120]); assert r.success and 'documentation examples' in r.markdown
asyncio.run(m())\"";;
  magika) py; step install "uv pip install -q magika pytest && python -c 'import magika; print(magika.__version__)' && grep -m1 ^version python/pyproject.toml"; step test "cd python && python -m pytest tests -q -p no:cacheprovider 2>&1 | tail -15";;
  A2UI) step spec-tests "cd specification/v1_0/test && mkdir -p /tmp/ajvbin && npm i -s --prefix /tmp/ajvdeps ajv-cli@5 ajv-formats@3 >/dev/null 2>&1; printf '#!/bin/sh\nshift 4\nexec /tmp/ajvdeps/node_modules/.bin/ajv \"\$@\"\n' > /tmp/ajvbin/yarn; chmod +x /tmp/ajvbin/yarn; NODE_PATH=/tmp/ajvdeps/node_modules PATH=/tmp/ajvbin:\$PATH python3 run_tests.py 2>&1 | tail -3";;
  adk-web) step install "npm ci --no-audit --no-fund"; step build "npm run build 2>&1 | tail -8"; step test "npx ng test --watch=false --browsers=ChromeHeadless 2>&1 | tail -12";;
  a2a-inspector) step go-test "go build ./... && go test ./... 2>&1 | tail -20";;
  github-mcp-server) step go-test "go test ./... 2>&1 | tail -25";;
  cloud-run-mcp) step install "npm ci --no-audit --no-fund"; step test "npm test 2>&1 | tail -20";;
  gcloud-mcp) step install "npm ci --no-audit --no-fund"; step build "npm run build 2>&1 | tail -5"; step test "npm test 2>&1 | tail -20";;
  workspace) step install "npm ci --no-audit --no-fund"; step build "npm run build 2>&1 | tail -5"; step test "npm test 2>&1 | tail -20";;
  gvisor) step go-unit-subset "go test ./pkg/bitmap/... ./pkg/buffer/... ./pkg/atomicbitops/... ./pkg/sync/... ./pkg/log/... 2>&1 | tail -20"; step bazel-build "echo Requires Linux and Bazel: master builds only with Bazel, see the upstream go branch for plain go build; exit 3";;
  langfuse) step install "npx -y pnpm@12.23.0 install --frozen-lockfile 2>&1 | tail -8"; step typecheck "cd web && npx -y pnpm@12.23.0 run typecheck 2>&1 | tail -30";;
  gitleaks) step go-test "go test ./... 2>&1 | tail -25";;
  promptfoo) step install "npm_config_engine_strict=false npm ci --no-audit --no-fund --ignore-scripts 2>&1 | tail -3"; step test-subset "npx vitest run test/assertions 2>&1 | tail -20";;
  llm-wiki) step check "test -s llm-wiki.md && grep -c '^## ' llm-wiki.md";;
  obsidian-agent-client) step install "npm ci --no-audit --no-fund"; step build "npm run build 2>&1 | tail -5"; step test "npm test 2>&1 | tail -15";;
  obsidian-skills) step validate "python3 \"$T/skillcheck.py\" 'plugins/obsidian/skills/*/SKILL.md' \$(find . -name '*.json' -path '*plugin*' | tr '\n' ' ')";;
  qmd) step install "npm install --no-audit --no-fund"; step build "npm run build 2>&1 | tail -5"; step test "npm run test:node 2>&1 | tail -15";;
  obsidian-clipper) step install "npm ci --no-audit --no-fund"; step test "npm test 2>&1 | grep -vE \"^ *(✓|$)\" | tail -45"; step build "npm run build:chrome 2>&1 | tail -5";;
esac
echo "DONE $R"
