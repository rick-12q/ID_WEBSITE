#!/usr/bin/env bash
# Sobe um Postgres temporário com a emulação do Supabase e todas as migrações,
# exporta PG_URL e roda o comando recebido. Ao terminar, apaga tudo.
# Uso: bash scripts/banco-temporario.sh <comando...>
set -euo pipefail

RAIZ="$(cd "$(dirname "$0")/.." && pwd)"
BIN="${PG_BIN:-$(dirname "$(command -v pg_ctl 2>/dev/null || ls /usr/lib/postgresql/*/bin/pg_ctl | tail -1)")}"
DADOS="$(mktemp -d)"
PORTA="${PG_PORTA:-54329}"

limpar() { $COMO "$BIN/pg_ctl" -D "$DADOS" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$DADOS"; }
trap limpar EXIT

if [ "$(id -u)" = "0" ]; then
  chown -R postgres "$DADOS"
  COMO="sudo -u postgres"
else
  COMO=""
fi

$COMO "$BIN/initdb" -D "$DADOS" -U postgres --auth=trust >/dev/null
$COMO "$BIN/pg_ctl" -D "$DADOS" -o "-p $PORTA -k $DADOS -c listen_addresses=127.0.0.1" -w start >/dev/null

PSQL=(psql -h "$DADOS" -p "$PORTA" -U postgres -v ON_ERROR_STOP=1 -q -X)
"${PSQL[@]}" -c 'create database teste' >/dev/null
PSQL+=(-d teste)

"${PSQL[@]}" -f "$RAIZ/tests/db/emulacao_supabase.sql"
for m in "$RAIZ"/supabase/migrations/*.sql; do
  echo "migração: $(basename "$m")"
  "${PSQL[@]}" -f "$m"
done

export PG_URL="postgres://postgres@127.0.0.1:$PORTA/teste"
export PG_SOCKET_DIR="$DADOS"
"$@"
