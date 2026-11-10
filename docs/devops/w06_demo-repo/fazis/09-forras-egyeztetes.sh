#!/usr/bin/env bash

# Összevetjük az élő állapotot a forrásmanifesztel. Az eltérés
# esetén kapott 1-es kilépési kód itt nem feltétlen futási hiba.
bash scripts/k.sh diff -f k8s/api.yaml

# A manifest újraalkalmazásával visszaállítjuk a tartós, kétpéldányos
# baseline-t, majd minden megfigyelést és a HTTP-próbát megismételjük.
bash scripts/k.sh apply -f k8s/api.yaml
bash scripts/k.sh rollout status deployment/api --timeout=90s
bash scripts/k.sh get pods -l app=api
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/
