#!/usr/bin/env bash

# Megnézzük az előzményeket, és változóban megőrizzük a jelenlegi
# jó revízió számát a következő, rollback fázis számára.
bash scripts/k.sh rollout history deployment/api
good_revision="$(bash scripts/k.sh get deployment api -o jsonpath='{.metadata.annotations.deployment\.kubernetes\.io/revision}')"

# A Pod-sablon image-ét a szándékosan hibás readinessű 2-esre cseréljük.
bash scripts/k.sh set image deployment/api api=k8s06:2

# Ez a parancs várhatóan nem nulla kóddal tér vissza, mert a 2-es
# kiadás nem lesz Ready. Ez a kísérlet várt eredménye.
bash scripts/k.sh rollout status deployment/api --timeout=25s

# Megfigyeljük a régi és új ReplicaSeteket, a Podok image-ét és
# readinessét, valamint a Deployment eseményeit és célpontjait.
bash scripts/k.sh get deployment,rs,pods -o wide
bash scripts/k.sh get pods -l app=api \
  -o 'custom-columns=NAME:.metadata.name,IMAGE:.spec.containers[0].image,READY:.status.containerStatuses[0].ready'
bash scripts/k.sh describe deployment api
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml

# A régi, kész 1-es példányok miatt a Service továbbra is válaszolhat.
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/
bash scripts/observe.sh failed-rollout
