#!/bin/sh
set -e

echo "Applying database migrations..."
pnpm migrate

if ! pnpm exec tsx scripts/has-users.ts; then
  echo "No users found; seeding demo data..."
  pnpm db:seed
else
  echo "Existing data found; skipping seed."
fi

echo "Starting Habit Shaper on port 3000..."
exec pnpm start
