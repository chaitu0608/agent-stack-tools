#!/usr/bin/env bash
cd "${AGENT_STACK_WORK:-$PWD}"   # folder with mirrors/ (upstream clones) and repos/ (output)
B="$(dirname "$0")/build-mirror.sh"
D="Agent Stack mirror maintained by Chaitanya Dhamdhere."
run() { $B "$1" "$2" "$3" "$PWD/mirrors/$4" "$PWD/repos" "$5 $D" || echo "FAIL $2"; }
run genai-processors genai-processors google-gemini/genai-processors genai-processors "Async, parallel Gemini pipelines in Python."
run mem0 mem0 mem0ai/mem0 mem0 "Memory layer so agents remember users, decisions and past runs."
run langextract langextract google/langextract langextract "Structured extraction from text with source grounding."
run markitdown markitdown microsoft/markitdown markitdown "Convert PDF, Word, Excel and PowerPoint to Markdown for agents."
run crawl4ai crawl4ai unclecode/crawl4ai crawl4ai "Crawl any website into LLM-ready Markdown."
run magika magika google/magika magika "AI file-type detection."
run a2ui A2UI google/A2UI A2UI "Generative UI: agents answer with real widgets."
run adk-web adk-web google/adk-web adk-web "ADK developer UI: watch agents, tool calls and events live."
run a2a-inspector a2a-inspector a2aproject/a2a-inspector a2a-inspector "Inspect, debug and validate A2A agents."
run github-mcp-server github-mcp-server github/github-mcp-server github-mcp-server "GitHub MCP server: code, issues, PRs and Actions for agents."
run cloud-run-mcp cloud-run-mcp GoogleCloudPlatform/cloud-run-mcp cloud-run-mcp "Let agents deploy to Cloud Run."
run gcloud-mcp gcloud-mcp googleapis/gcloud-mcp gcloud-mcp "Drive Google Cloud through gcloud in plain language."
run workspace workspace gemini-cli-extensions/workspace workspace "Gmail, Docs, Sheets, Slides, Chat and Calendar for agents."
run gitleaks gitleaks gitleaks/gitleaks gitleaks "Catch API keys and secrets before they land in a commit."
run gvisor gvisor google/gvisor gvisor "Application kernel to sandbox agent-written code."
run langfuse langfuse langfuse/langfuse langfuse "Open-source tracing for every step, token and dollar (MIT core)."
run promptfoo promptfoo promptfoo/promptfoo promptfoo "Test and red-team prompts and agents."
echo ALLDONE
