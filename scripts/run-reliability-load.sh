#!/usr/bin/env bash
set -euo pipefail

usage() {
  echo "Usage: $0 baseline|outage|recovery" >&2
}

if [[ "$#" -ne 1 || ( "$1" != "baseline" && "$1" != "outage" && "$1" != "recovery" ) ]]; then
  usage
  exit 2
fi

phase="$1"
expected_context="kind-restaurant-dev"
context="$(kubectl config current-context)"
if [[ "${context}" != "${expected_context}" ]]; then
  echo "Refusing to generate traffic: expected Kubernetes context '${expected_context}', got '${context}'." >&2
  exit 1
fi

if ! kubectl get namespace restaurant-dev --ignore-not-found -o name | grep -qx 'namespace/restaurant-dev'; then
  echo "The local restaurant-dev namespace is not available." >&2
  exit 1
fi

readiness_status="$(curl --silent --show-error --output /dev/null \
  --write-out '%{http_code}' --max-time 5 http://127.0.0.1:7401/api/health/ready)"
expected_readiness="200"
if [[ "${phase}" == "outage" ]]; then
  expected_readiness="503"
fi
if [[ "${readiness_status}" != "${expected_readiness}" ]]; then
  echo "Local backend readiness returned HTTP ${readiness_status}; expected ${expected_readiness}." >&2
  exit 1
fi

repository_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
result_directory="${repository_root}/tmp/reliability"
mkdir -p "${result_directory}"
image="grafana/k6@sha256:7964002c5c013ec7ad84182b028fca2666dcb8baba2c5c19b3e5e4f0f412d019"
target_file="${result_directory}/target.json"
docker_arguments=(run --rm --platform linux/amd64
  --mount "type=bind,source=${result_directory},target=/results"
  --volume "${repository_root}/scripts/reliability-load.js:/work/reliability-load.js:ro"
  --workdir /work)
if [[ "${phase}" != "baseline" ]]; then
  if [[ ! -f "${target_file}" ]]; then
    echo "The baseline target selection is missing: ${target_file}" >&2
    exit 1
  fi
  target_restaurant_id="$(node -e 'process.stdout.write(JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).restaurantId)' "${target_file}")"
  target_booking_date="$(node -e 'process.stdout.write(JSON.parse(require("node:fs").readFileSync(process.argv[1], "utf8")).date)' "${target_file}")"
  docker_arguments+=(-e "TARGET_RESTAURANT_ID=${target_restaurant_id}"
    -e "TARGET_BOOKING_DATE=${target_booking_date}")
fi
docker_arguments+=("${image}" run
  -e "LOAD_PHASE=${phase}"
  -e TARGET_URL=http://host.docker.internal:7401/api
  -e "RESULT_PATH=/results/${phase}.json"
  /work/reliability-load.js)

set +e
docker_output="$(docker "${docker_arguments[@]}" 2>&1)"
docker_exit_code=$?
set -e
printf '%s\n' "${docker_output}"
result_file="${result_directory}/${phase}.json"
if [[ ! -f "${result_file}" ]]; then
  echo "The ${phase} load test did not produce its summary (docker exit code ${docker_exit_code})." >&2
  exit 1
fi

if [[ "${phase}" == "baseline" ]]; then
  target_json="$(printf '%s\n' "${docker_output}" | sed -n 's/^.*RELIABILITY_TARGET_JSON=\({[^}]*}\).*$/\1/p' | tail -n 1 | sed 's/\\"/"/g')"
  if [[ -z "${target_json}" ]]; then
    echo "The baseline did not report its selected restaurant and date." >&2
    exit 1
  fi
  printf '%s\n' "${target_json}" > "${target_file}"
  node -e 'const fs = require("node:fs"); const result = JSON.parse(fs.readFileSync(process.argv[1], "utf8")); result.targetSelection = JSON.parse(fs.readFileSync(process.argv[2], "utf8")); fs.writeFileSync(process.argv[1], `${JSON.stringify(result, null, 2)}\n`);' "${result_directory}/${phase}.json" "${target_file}"
fi

if [[ "${phase}" != "outage" && "${docker_exit_code}" -ne 0 ]]; then
  echo "The ${phase} reliability load test failed with Docker exit code ${docker_exit_code}." >&2
  exit 1
fi

echo "Sanitized summary: ${result_file}"
