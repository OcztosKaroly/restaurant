#!/usr/bin/env sh
set -eu

headers="$(mktemp)"
body="$(mktemp)"
trap 'rm -f "$headers" "$body"' EXIT

curl --noproxy '*' --max-time 5 --fail --silent --show-error \
  --dump-header "$headers" --output "$body" \
  "http://localhost:${HOST_PORT:-8080}/api/healthz"
grep -q '"service":"api"' "$body"
grep -q '"status":"ok"' "$body"
request_id="$(awk 'tolower($1)=="x-request-id:" {gsub("\r", "", $2); print $2}' "$headers")"
seen_id="$(awk 'tolower($1)=="x-seen-request-id:" {gsub("\r", "", $2); print $2}' "$headers")"
test -n "$request_id"
test "$request_id" = "$seen_id"
printf 'SMOKE_OK request_id=%s body=' "$request_id"
cat "$body"
printf '\n'
