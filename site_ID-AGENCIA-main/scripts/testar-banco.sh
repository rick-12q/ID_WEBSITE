#!/usr/bin/env bash
# Roda as migrações e os testes pgTAP num Postgres temporário, sem Docker.
# Requisitos: Postgres 15+ (initdb, pg_ctl, psql) e a extensão pgTAP instalada.
# Com a CLI do Supabase + Docker, o equivalente é: supabase test db
set -euo pipefail
RAIZ="$(cd "$(dirname "$0")/.." && pwd)"

if [ "${1:-}" != "--dentro" ]; then
  exec bash "$RAIZ/scripts/banco-temporario.sh" bash "$RAIZ/scripts/testar-banco.sh" --dentro
fi

PSQL=(psql "$PG_URL" -v ON_ERROR_STOP=1 -q -X)
"${PSQL[@]}" -c 'create extension pgtap' >/dev/null

falhou=0
for t in "$RAIZ"/tests/db/*.test.sql; do
  echo "== $(basename "$t")"
  saida="$("${PSQL[@]}" -t -A -f "$t" 2>&1)" || falhou=1
  echo "$saida" | grep -E '^(ok|not ok|#)' | grep -vE '^ok' || true
  echo "   $(echo "$saida" | grep -cE '^ok') ok"
  if echo "$saida" | grep -qE '^not ok|Looks like|ERROR'; then falhou=1; echo "$saida" | grep -E 'ERROR|not ok' || true; fi
done

if [ "$falhou" = 1 ]; then echo "FALHOU"; exit 1; fi
echo "TODOS OS TESTES DO BANCO PASSARAM"
