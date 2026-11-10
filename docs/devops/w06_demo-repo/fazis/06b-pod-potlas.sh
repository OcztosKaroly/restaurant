#!/usr/bin/env bash

# Kiválasztunk egy saját API-Podot, majd törlés előtt feljegyezzük az UID-kat.
api_pod="$(bash scripts/k.sh get pods -l app=api -o jsonpath='{.items[0].metadata.name}')"
bash scripts/k.sh get pods -l app=api -o 'custom-columns=NAME:.metadata.name,UID:.metadata.uid'
bash scripts/k.sh get pod "$api_pod" -o wide

# A kívánt replikaszám nem változik: egy konkrét Podot törlünk,
# a Deployment vezérlése pedig egy új objektummal pótolja.
bash scripts/k.sh delete pod "$api_pod" --wait=true
bash scripts/k.sh rollout status deployment/api --timeout=60s

# Az új UID-listán látszik a pótlás. Ezután a célpontokat
# és a Service tényleges működését is ellenőrizzük.
bash scripts/k.sh get pods -l app=api -o 'custom-columns=NAME:.metadata.name,UID:.metadata.uid'
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/
