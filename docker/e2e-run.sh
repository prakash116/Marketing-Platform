#!/usr/bin/env bash
# Runs the end-to-end suites inside the e2e runner container (docker/e2e.Dockerfile).
#
#   E2E_SUITES   comma list: api,web (default both)
#   API_HEALTH   URL the web suite's API must answer on before Playwright starts
#
# The api suite boots Nest in-process against aurevia_test (reset by its global setup);
# the web suite drives Playwright against the api container and a standalone web build
# started by Playwright's own webServer. Reports land in /results.
set -uo pipefail

SUITES="${E2E_SUITES:-api,web}"
API_HEALTH="${API_HEALTH:-http://api:4000/api/v1/health}"
RESULTS=/results
mkdir -p "$RESULTS"
status=0

if [[ ",$SUITES," == *",api,"* ]]; then
  echo "================ e2e (api) ================"
  if pnpm --filter @aurevia/api test:e2e 2>&1 | tee "$RESULTS/api-e2e.log"; then
    echo "e2e (api): PASS"
  else
    echo "e2e (api): FAIL"; status=1
  fi
fi

if [[ ",$SUITES," == *",web,"* ]]; then
  echo "================ e2e (web) ================"
  # The web suite signs up fresh accounts on the phones from its per-project pool
  # (+919900100xxx). CI starts from an empty database; here the stack keeps the restored
  # one, so drop those accounts first or every "new number" test sees a returning user.
  (cd apps/api && node -e '
    const { Client } = require("pg");
    (async () => {
      const c = new Client({ connectionString: process.env.DATABASE_URL });
      await c.connect();
      // media_files.owner_id is ON DELETE RESTRICT (portfolio uploads); everything else cascades.
      await c.query("delete from media_files where owner_id in (select id from users where phone like $1)", ["+919900100%"]);
      const r = await c.query("delete from users where phone like $1", ["+919900100%"]);
      console.log(`purged ${r.rowCount} e2e account(s) from the web suite phone pool`);
      await c.end();
    })().catch((e) => { console.error(e); process.exit(1); });
  ') || status=1
  # The api hands the browser media URLs on MEDIA_CDN_URL (localhost:9000, so a host browser
  # can load them too). Inside this container localhost is not MinIO, so forward the port.
  node -e '
    const net = require("net");
    net.createServer((s) => {
      const u = net.connect(9000, "minio");
      s.pipe(u).pipe(s);
      const drop = () => { s.destroy(); u.destroy(); };
      s.on("error", drop); u.on("error", drop);
    }).listen(9000, "127.0.0.1");
  ' &
  PROXY_PID=$!
  echo "waiting for $API_HEALTH ..."
  for i in $(seq 1 90); do
    curl -sf "$API_HEALTH" >/dev/null && break
    [ "$i" -eq 90 ] && { echo "api never became healthy"; status=1; }
    sleep 2
  done
  if pnpm --filter @aurevia/web test:e2e 2>&1 | tee "$RESULTS/web-e2e.log"; then
    echo "e2e (web): PASS"
  else
    echo "e2e (web): FAIL"; status=1
  fi
  kill "$PROXY_PID" 2>/dev/null || true
  rm -rf "$RESULTS/playwright-report" "$RESULTS/test-results"
  cp -r apps/web/playwright-report "$RESULTS/" 2>/dev/null || true
  cp -r apps/web/test-results "$RESULTS/" 2>/dev/null || true
fi

echo "================ summary: exit $status ================"
exit $status
