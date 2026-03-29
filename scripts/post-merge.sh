#!/bin/bash
set -e
pnpm install --frozen-lockfile
pnpm --filter db push
# One-time migration: convert legacy empty moduleAccess arrays to NULL (task #7).
# Guarded by checking if the migration has already been applied (no more '[]' rows means it's done).
# Running this multiple times is safe: it only updates rows still holding '[]' from the old default.
# NOTE: Intentional deny-all overrides should be stored as '["__deny_all__"]' not '[]' after task #7.
LEGACY_COUNT=$(psql "$DATABASE_URL" -t -c "SELECT COUNT(*) FROM users WHERE module_access::text = '[]';" 2>/dev/null | tr -d ' ' || echo "0")
if [ "$LEGACY_COUNT" -gt "0" ]; then
  psql "$DATABASE_URL" -c "UPDATE users SET module_access = NULL WHERE module_access::text = '[]';" || true
fi
