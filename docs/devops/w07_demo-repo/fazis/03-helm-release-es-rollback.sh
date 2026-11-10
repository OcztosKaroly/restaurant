#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/.tools:$PATH"

# A staging values fájlt a külön helm-lab namespace-ben használjuk. A `-n`
# választja ki a célt; a values fájl neve ezt nem teszi meg helyettünk.
bash scripts/h.sh upgrade --install api chart -n helm-lab \
  -f chart/values-staging.yaml --wait --timeout 90s
bash scripts/h.sh status api -n helm-lab
bash scripts/h.sh history api -n helm-lab
bash scripts/k.sh -n helm-lab rollout status deployment/api --timeout=90s
.venv/bin/python lab.py probe helm-lab v1
.venv/bin/python lab.py observe helm-good

# Szándékosan nem létező image-re váltunk. A timeout és a nem nulla
# kilépési kód a demonstráció várt eredménye, nem automatikus rollback.
if bash scripts/h.sh upgrade api chart -n helm-lab \
  -f chart/values-staging.yaml --set image.tag=missing --wait --timeout 25s; then
  echo "A szándékosan hibás Helm-kiadás váratlanul sikerült." >&2
  exit 1
fi

# A Podok, Deployment és események mutatják az új rollout hibáját. A
# sikeres v1 HTTP-válasz a tovább szolgáló régi Podokat bizonyítja.
pods_output="$(bash scripts/k.sh -n helm-lab get pods)"
deployment_output="$(bash scripts/k.sh -n helm-lab describe deployment api)"
events_output="$(bash scripts/k.sh -n helm-lab get events --sort-by=.metadata.creationTimestamp)"
printf '%s\n' "$pods_output" "$deployment_output" "$events_output"
.venv/bin/python lab.py probe helm-lab v1
history_output="$(bash scripts/h.sh history api -n helm-lab)"
printf '%s\n' "$history_output"

# Nem elég, hogy az upgrade nem nulla kóddal tért vissza: a konkrét
# ErrImageNeverPull tünetet és a failed Helm-revíziót is bizonyítjuk.
if ! grep -q 'ErrImageNeverPull' <<<"$pods_output$deployment_output$events_output"; then
  echo "A Helm upgrade hibázott, de az ErrImageNeverPull ok nem bizonyítható." >&2
  exit 1
fi
if ! grep -qi 'failed' <<<"$history_output"; then
  echo "A Helm history nem mutat failed revíziót." >&2
  exit 1
fi
echo "Várt eredmény: a hiányzó image miatt a Helm upgrade sikertelen."

# Friss, sorrendben futtatott laborban az 1-es revízió a jó. A rollback egy új,
# harmadik revíziót hoz létre, majd ismét ellenőrizzük a szolgáltatást.
bash scripts/h.sh rollback api 1 -n helm-lab --wait --timeout 90s
bash scripts/h.sh history api -n helm-lab
.venv/bin/python lab.py probe helm-lab v1
