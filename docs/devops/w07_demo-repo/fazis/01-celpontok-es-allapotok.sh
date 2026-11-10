#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/.tools:$PATH"

# Ellenőrizzük, hogy a wrapper a labor saját kind contextjét használja, majd
# felsoroljuk a Helm- és GitOps-célkörnyezeteket.
bash scripts/k.sh config current-context
bash scripts/k.sh get namespaces

# A chart verziója, az alkalmazás image-tagje és a környezeti konfiguráció
# külön fogalmak. A négy fájl együtt mutatja a közös és eltérő adatokat.
cat chart/Chart.yaml
cat chart/values.yaml
cat chart/values-staging.yaml
cat chart/values-production-like.yaml
