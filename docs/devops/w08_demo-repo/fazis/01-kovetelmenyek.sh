#!/usr/bin/env bash
set -Eeuo pipefail

# 1. fázis – a követelmények és a kiinduló állapot megfigyelése.
# Ez a fázis csak olvas: megmutatja az API végpontjait, a fontos teszteket,
# az OpenTofu szerződést és a tanítási bemeneteket.

PROJECT_ROOT="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$PROJECT_ROOT"

for source_file in \
  app/server.py \
  tests/test_api.py \
  infra/versions.tf \
  infra/.terraform.lock.hcl \
  infra/variables.tf \
  infra/demo.auto.tfvars.json \
  infra/intent.tf
do
  echo
  echo "===== ${source_file} ====="
  sed -n '1,240p' "$source_file"
done

cat <<'EOF'

Megfigyelési szempontok:
- a kliens útja: gateway -> API -> /data kötet;
- a konténer cserélhető, a látogatásszámlálót meg kell őrizni;
- a /ready csak a gateway saját állapotát jelzi;
- az API nem kap hostportot, csak a gateway érhető el loopbacken.
EOF

