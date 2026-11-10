#!/usr/bin/env bash

# A diagnózis után csak a bizonyítottan hibás Service-célportot javítjuk.
bash scripts/k.sh patch service api --type=json \
  -p '[{"op":"replace","path":"/spec/ports/0/targetPort","value":8080}]'

# Ellenőrizzük a friss célpontlistát, majd ismét valódi Service-kérést küldünk.
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/

# A helyreállt állapotról pillanatképet mentünk.
bash scripts/observe.sh service-recovered
