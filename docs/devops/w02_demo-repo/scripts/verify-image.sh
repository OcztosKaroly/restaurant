#!/usr/bin/env sh
set -eu

image="${1:-week02-demo:0.2.0}"
user="$(docker image inspect --format '{{.Config.User}}' "$image")"
test -n "$user"
test "$user" != "0"
docker run --rm --entrypoint python "$image" -c 'import os; assert os.getuid() != 0; print(f"NON_ROOT_OK uid={os.getuid()}")'
printf 'IMAGE_OK image=%s configured_user=%s\n' "$image" "$user"
