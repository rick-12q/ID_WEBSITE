#!/usr/bin/env bash
# Roda as migrações e os testes pgTAP num Postgres temporário, sem Docker.
# Requisitos: Postgres 15+ (initdb, pg_ctl, psql) e a extensão pgTAP instalada.
# Com a CLI do Supabase + Docker, o equivalente é: supabase test db
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
BIN="${PG_BIN:-$(dirname "$(command -v pg_ctl 2>/dev/null || ls /usr/lib/postgresql/*/bin/pg_ctl | tail -1)")}"
DADOS="$(mktemp -d)"
PORTA="${PG_PORTA:-54329}"

limpar() { "$BIN/pg_ctl" -D "$DADOS" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DADOS"; }
trap limpar EXIT

if [ "$(id -u)" = "0" ]; then
  # Postgres não roda como root: usa o usuário postgres.
  chown -R postgres "$DADOS"
  COMO="sudo -u postgres"
else
  COMO=""
fi

$COMO "$BIN/initdb" -D "$DADOS" -U postgres --auth=trust >/dev/null
$COMO "$BIN/pg_ctl" -D "$DADOS" -o "-p $PORTA -k $DADOS -c listen_addresses=''" -w start >/dev/null

PSQL=(psql -h "$DADOS" -p "$PORTA" -U postgres -v ON_ERROR_STOP=1 -q -X)
"${PSQL[@]}" -c 'create database teste' >/dev/null
PSQL+=(-d teste)

"${PSQL[@]}" -f "$RAIZ/tests/db/emulacao_supabase.sql"
for m in "$RAIZ"/supabase/migrations/*.sql; do
  echo "migração: $(basename "$m")"
  "${PSQL[@]}" -f "$m"
done
"${PSQL[@]}" -c 'create extension pgtap' >/dev/null

falhou=0
for t in "$RAIZ"/tests/db/*.test.sql; do
  echo "== $(basename "$t")"
  saida="$("${PSQL[@]}" -t -A -f "$t" 2>&1)" || falhou=1
  echo "$saida" | grep -E '^(ok|not ok|#)' || true
  if echo "$saida" | grep -qE '^not ok|Looks like|ERROR'; then falhou=1; echo "$saida" | grep -E 'ERROR' || true; fi
done

if [ "$falhou" = 1 ]; then echo "FALHOU"; exit 1; fi
echo "TODOS OS TESTES DO BANCO PASSARAM"
