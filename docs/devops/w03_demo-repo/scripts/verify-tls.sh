#!/usr/bin/env bash
set -euo pipefail

tls_port="${TLS_PORT:-8443}"
result="$(mktemp)"
trap 'rm -f "$result"' EXIT
curl --fail --silent --show-error --max-time 5 --noproxy '*' \
  --resolve "proxy.local:${tls_port}:127.0.0.1" --cacert certs/ca.crt \
  "https://proxy.local:${tls_port}/api/healthz" >"$result"
grep -q '"service":"api"' "$result"
grep -q '"status":"ok"' "$result"
cat "$result"
printf '\n'
openssl s_client -connect "127.0.0.1:${tls_port}" -servername proxy.local \
  -verify_hostname proxy.local -CAfile certs/ca.crt -verify_return_error \
  </dev/null >"$result" 2>&1
grep -q 'Verify return code: 0 (ok)' "$result"
printf 'TLS_OK hostname=proxy.local trusted_ca=certs/ca.crt\n'
