#!/usr/bin/env bash
good_revision="1"

# Visszaállunk a 07-es fázisban megjegyzett jó revízióra, majd
# megvárjuk a rollout befejezését.
bash scripts/k.sh rollout undo deployment/api --to-revision="$good_revision"
bash scripts/k.sh rollout status deployment/api --timeout=90s

# Ismét az 1-es image-et, Ready Podokat és kész célpontokat várunk.
bash scripts/k.sh get pods -l app=api \
  -o 'custom-columns=NAME:.metadata.name,IMAGE:.spec.containers[0].image,READY:.status.containerStatuses[0].ready'
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/

# A helyreállt rendszerről új diagnosztikai pillanatképet mentünk.
bash scripts/observe.sh recovered
