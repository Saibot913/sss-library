#!/usr/bin/env bash
# Runs the access-rule tests against the local Supabase (`pnpm db:start`).
set -euo pipefail
cd "$(dirname "$0")/.."

db_url="$(supabase status --output env 2>/dev/null | sed -nE 's/^DB_URL="?([^"]*)"?$/\1/p')" || true
case "$db_url" in
  postgresql://*@127.0.0.1:* | postgresql://*@localhost:*) ;;
  '') echo 'Local Supabase is not running. Start it with: pnpm db:start' >&2; exit 1 ;;
  *) echo 'Refusing to run: that is not a local database.' >&2; exit 1 ;;
esac

psql "$db_url" --quiet --no-align --tuples-only --output /dev/null -f supabase/tests/rls_test.sql
