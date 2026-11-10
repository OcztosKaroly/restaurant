#!/usr/bin/env sh
set -eu

base_url="${BASE_URL:-http://localhost:${HOST_PORT:-8080}}"
# Csak a read-only életjel ismételhető: a /hits minden hívása adatot módosít.
curl --fail --silent --show-error --retry 10 --retry-all-errors --retry-delay 1 --retry-max-time 30 --max-time 3 "${base_url}/healthz"
printf '\n'
curl --fail --silent --show-error "${base_url}/"
printf '\n'
curl --fail --silent --show-error "${base_url}/readyz"
printf '\n'
curl --fail --silent --show-error "${base_url}/hits"
printf '\nSMOKE_OK base_url=%s\n' "${base_url}"
