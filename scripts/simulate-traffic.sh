#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: $0 [iterations (1-1000; default: 25)]" >&2
}

if [[ "$#" -gt 1 ]]; then
  usage
  exit 2
fi

count="${1:-25}"
if [[ ! "${count}" =~ ^[1-9][0-9]{0,3}$ ]] || ((count > 1000)); then
  usage
  exit 2
fi

if ! command -v curl >/dev/null 2>&1; then
  echo "curl is required to generate local traffic." >&2
  exit 1
fi

base_url="http://127.0.0.1:7400"
reservation_body='{"restaurantId":"invalid-simulation-id","startAt":"not-a-date","endAt":"not-a-date","partySize":0}'

request_status() {
  local url="$1"
  shift
  local status

  status="$(curl --silent --show-error --output /dev/null \
    --write-out '%{http_code}' --max-time 10 "$@" "$url")" || return 1
  if [[ ! "${status}" =~ ^[0-9]{3}$ ]]; then
    echo "Could not read the HTTP response status." >&2
    return 1
  fi
  printf '%s' "${status}"
}

if ! readiness_status="$(request_status "${base_url}/api/health/ready")"; then
  echo "Could not reach the local application at ${base_url}; start the dev environment first." >&2
  exit 1
fi
if [[ "${readiness_status}" != "200" ]]; then
  echo "Local application readiness returned HTTP ${readiness_status}; expected 200." >&2
  exit 1
fi

for ((iteration = 1; iteration <= count; iteration++)); do
  if ! catalog_status="$(request_status "${base_url}/api/restaurants?offset=0&limit=1")"; then
    echo "Could not reach the catalog API on iteration ${iteration}." >&2
    exit 1
  fi
  if [[ "${catalog_status}" != "200" ]]; then
    echo "Catalog request ${iteration} returned HTTP ${catalog_status}; expected 200." >&2
    exit 1
  fi

  if ! reservation_status="$(request_status "${base_url}/api/reservations" \
    --request POST --header 'Content-Type: application/json' --data "${reservation_body}")"; then
    echo "Could not reach the reservation API on iteration ${iteration}." >&2
    exit 1
  fi
  if [[ "${reservation_status}" != "400" ]]; then
    echo "Invalid reservation request ${iteration} returned HTTP ${reservation_status}; expected validation response 400." >&2
    exit 1
  fi

  if ((iteration < count)); then
    sleep 0.1
  fi
done

echo "Simulated traffic completed against ${base_url}."
echo "${count} catalog requests returned HTTP 200; ${count} invalid reservation attempts were rejected with HTTP 400 before persistence."
echo "Allow the Prometheus scrape and recording-rule intervals to update the dashboard."
