#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"
cp "$ROOT/e2e/fixtures/site-config.json" "$ROOT/site-config.json"
export NODE_ENV=production
export VERCEL=1
export MOCK_API=true
export NEXT_PUBLIC_MOCK_API=true
export SHOW_DEBUG_ERRORS=true
export AI_API_KEY="${AI_API_KEY:-e2e-invalid-ai-key}"
export AI_BASE_URL="${AI_BASE_URL:-http://127.0.0.1:59247/unreachable}"
export E2E_TEST_HELPERS=true
export NEXT_PUBLIC_E2E_TEST_HELPERS=true
export GITHUB_TOKEN="${GITHUB_TOKEN:-mock-token}"
export GITHUB_REPO="${GITHUB_REPO:-JBeggs/site-builder-testing}"
if [[ ! -d "$ROOT/.next" ]]; then
  npm run build
fi
export PORT=3010
exec npm start -- -p 3010