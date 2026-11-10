#!/usr/bin/env sh
set -eu

# Match the actual response ID, not the last few lines (healthchecks also log).
headers="$(mktemp)"
trap 'rm -f "$headers"' EXIT
curl --noproxy '*' --max-time 5 --fail --silent --show-error \
  --dump-header "$headers" "http://localhost:${HOST_PORT:-8080}/api/healthz"
request_id="$(awk 'tolower($1)=="x-request-id:" {gsub("\r", "", $2); print $2}' "$headers")"
test -n "$request_id"
printf '\nCLIENT request_id=%s\n' "$request_id"
for service in proxy api; do
  attempt=0
  until docker compose logs --no-color --since=30s "$service" \
    | grep -F "\"request_id\":\"$request_id\""; do
    attempt=$((attempt + 1))
    test "$attempt" -lt 5 || exit 1
    sleep 1
  done
done
printf 'TRACE_OK request_id=%s components=proxy,api\n' "$request_id"
