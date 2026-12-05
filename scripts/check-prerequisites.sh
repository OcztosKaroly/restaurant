#!/usr/bin/env bash
set -euo pipefail

require_command() {
  command -v "$1" >/dev/null 2>&1 || {
    echo "$1 is required but was not found on PATH." >&2
    exit 1
  }
}

version_at_least() {
  [[ "$(printf '%s\n' "$2" "$1" | sort -V | head -n 1)" == "$1" ]]
}

require_command docker
require_command kind
require_command kubectl
require_command helm
require_command openssl

if (( BASH_VERSINFO[0] < 5 )); then
  echo "Bash 5.0 or newer is required; found ${BASH_VERSION}." >&2
  exit 1
fi

docker_version="$(docker version --format '{{.Client.Version}}')"
kind_version="$(kind version | sed -n 's/.*v\([0-9][0-9.]*\).*/\1/p' | head -n 1)"
kubectl_version="$(kubectl version --client=true -o yaml | sed -n 's/.*gitVersion: v\([0-9][0-9.]*\).*/\1/p' | head -n 1)"
helm_version="$(helm version --short | sed -n 's/^v\([0-9][0-9.]*\).*/\1/p' | head -n 1)"
openssl_version="$(openssl version | sed -n 's/^OpenSSL \([0-9][0-9.]*\).*/\1/p' | head -n 1)"

if [[ -z "$docker_version" || -z "$kind_version" || -z "$kubectl_version" || -z "$helm_version" || -z "$openssl_version" ]]; then
  echo "Could not parse one or more prerequisite tool versions." >&2
  exit 1
fi

for requirement in \
  "Docker:$docker_version:24.0.0" \
  "kind:$kind_version:0.20.0" \
  "kubectl:$kubectl_version:1.28.0" \
  "Helm:$helm_version:3.14.0" \
  "OpenSSL:$openssl_version:3.0.0"; do
  IFS=: read -r name actual minimum <<< "$requirement"
  if ! version_at_least "$minimum" "$actual"; then
    echo "$name $minimum or newer is required; found $actual." >&2
    exit 1
  fi
done

echo "Prerequisites OK: Bash ${BASH_VERSION%%(*}, Docker $docker_version, kind $kind_version, kubectl $kubectl_version, Helm $helm_version, OpenSSL $openssl_version."
