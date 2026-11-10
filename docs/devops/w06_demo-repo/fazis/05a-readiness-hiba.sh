#!/usr/bin/env bash

# Ha a korábban kiválasztott Pod közben lecserélődött, ezt a két
# kiválasztó parancsot ismételjük meg a friss névhez és IP-címhez.
api_pod="$(bash scripts/k.sh get pods -l app=api -o jsonpath='{.items[0].metadata.name}')"
api_ip="$(bash scripts/k.sh get pod "$api_pod" -o jsonpath='{.status.podIP}')"

# Rögzítjük a Pod nevét, UID-ját, readinessét és restartCountját.
bash scripts/k.sh get pod "$api_pod" \
  -o 'custom-columns=NAME:.metadata.name,UID:.metadata.uid,READY:.status.containerStatuses[0].ready,RESTARTS:.status.containerStatuses[0].restartCount'

# A jelölőfájl az alkalmazás oktatási kapcsolója: ettől a readiness 503 lesz.
bash scripts/k.sh exec "$api_pod" -- touch /tmp/not-ready
bash scripts/k.sh wait --for=condition=Ready=false "pod/$api_pod" --timeout=30s

# Ugyanazokat az adatokat újra lekérjük. Az azonos UID és restartCount
# bizonyítja, hogy nem újraindítás történt.
bash scripts/k.sh get pod "$api_pod" \
  -o 'custom-columns=NAME:.metadata.name,UID:.metadata.uid,READY:.status.containerStatuses[0].ready,RESTARTS:.status.containerStatuses[0].restartCount'
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml

# A readiness 503, miközben a liveness 200 marad. A Service a másik
# kész példány miatt továbbra is válaszolhat.
bash scripts/k.sh exec probe -- python /app/http_probe.py "http://$api_ip:8080/readyz" --expect 503
bash scripts/k.sh exec probe -- python /app/http_probe.py "http://$api_ip:8080/livez"
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/
