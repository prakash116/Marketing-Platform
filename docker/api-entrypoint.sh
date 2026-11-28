#!/bin/sh
# Apply pending migrations, then hand over to the CMD (node dist/main.js) as PID 1's child.
set -eu

if [ "${SKIP_MIGRATIONS:-false}" != "true" ]; then
  echo "[entrypoint] prisma migrate deploy"
  ./node_modules/.bin/prisma migrate deploy
fi

exec "$@"
