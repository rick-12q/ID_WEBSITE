#!/usr/bin/env bash
# Teste de ponta a ponta: Postgres temporário + Supabase local + funções reais no wrangler + navegador.
# Uso: bash scripts/e2e.sh [pasta-das-capturas]
set -euo pipefail
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
WRANGLER="${WRANGLER:-npx wrangler}"

if [ "${1:-}" != "--dentro" ]; then
  exec bash "$RAIZ/scripts/banco-temporario.sh" bash "$RAIZ/scripts/e2e.sh" --dentro "${1:-/tmp/capturas}"
fi
CAPTURAS="$2"
cd "$RAIZ"
VITE_BASE=/ npx vite build --logLevel error

cat > .dev.vars <<VARS
SUPABASE_URL=http://127.0.0.1:54321
SUPABASE_CHAVE_PUBLICAVEL=sb_publishable_local
SUPABASE_CHAVE_SECRETA=sb_secret_local
SESSAO_CHAVE=BwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwcHBwc=
TURNSTILE_SEGREDO=segredo-turnstile
VARS

PORTA=54321 SEMEAR="$RAIZ/tests/e2e/semear.mjs" node tests/suporte/supabase-local.mjs > /tmp/supabase-local.log 2>&1 &
PID_SB=$!
$WRANGLER pages dev dist --port 8788 --ip 127.0.0.1 > /tmp/wrangler.log 2>&1 &
PID_WR=$!
trap 'kill $PID_SB $PID_WR 2>/dev/null || true; rm -f "$RAIZ/.dev.vars"' EXIT

for i in $(seq 1 60); do
  if curl -s -o /dev/null http://127.0.0.1:8788/painel/ && grep -q "dados de teste" /tmp/supabase-local.log; then break; fi
  sleep 1
done
python3 tests/e2e/painel.py "$CAPTURAS"
