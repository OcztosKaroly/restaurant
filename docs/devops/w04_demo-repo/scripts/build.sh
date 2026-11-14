#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
revision="${APP_REVISION:-local}"
if [[ ! "$revision" =~ ^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,99}$ ]]; then
  echo 'Invalid APP_REVISION' >&2
  exit 2
fi
image_tag="ci-demo:$revision"
mkdir -p dist
docker build --build-arg "APP_REVISION=$revision" -t "$image_tag" .
docker image save --output dist/image.tar "$image_tag"
docker image inspect --format '{{.Id}}' "$image_tag" > dist/image-id.txt
printf '%s\n' "$image_tag" > dist/image-tag.txt
printf '%s\n' "$revision" > dist/revision.txt
(cd dist && sha256sum image.tar > image.tar.sha256)
echo "Candidate image saved: $image_tag (not yet integration-tested)"
