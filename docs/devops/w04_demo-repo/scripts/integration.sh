#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p reports
printf '%s\n' '{"ok": false, "phase": "prepare", "error": "HTTP test not started; inspect the step log."}' > reports/smoke.json
: > reports/compose.log
: > reports/cleanup.log
export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-ci04-local}"
export HOST_PORT="${HOST_PORT:-8081}"
export API_URL="${API_URL:-http://127.0.0.1:$HOST_PORT}"
export EXPECTED_REVISION
export IMAGE_TAG
EXPECTED_REVISION="${EXPECTED_REVISION:-$(<dist/revision.txt)}"
if [[ "$EXPECTED_REVISION" != "$(<dist/revision.txt)" ]]; then
  echo 'Artifact revision differs from the expected source revision.' >&2
  exit 1
fi
IMAGE_TAG="$(<dist/image-tag.txt)"
(cd dist && sha256sum --check image.tar.sha256)
docker image load --input dist/image.tar
actual_id="$(docker image inspect --format '{{.Id}}' "$IMAGE_TAG")"
if [[ "$actual_id" != "$(<dist/image-id.txt)" ]]; then
  echo 'Loaded image-ID differs from the build manifest.' >&2
  exit 1
fi
cleanup() {
  result=$?
  trap - EXIT
  docker compose logs --no-color > reports/compose.log 2>&1 || true
  docker compose down --remove-orphans > reports/cleanup.log 2>&1 || true
  exit "$result"
}
trap cleanup EXIT
docker compose up -d --no-build
python3 scripts/smoke.py
