#!/usr/bin/env bash

# Félbehagyott kísérlet után a manifest visszaállítja az 1-es image-et,
# a Service portját, a ConfigMapet és a deklarált replikaszámot.
bash scripts/k.sh apply -f k8s/api.yaml

# A restart új Podokat hoz létre, ezért a /tmp/not-ready jelölő sem marad meg.
bash scripts/k.sh rollout restart deployment/api
bash scripts/k.sh rollout status deployment/api --timeout=90s

# Két kész, 1-es API-célpontot és sikeres Service-választ várunk.
bash scripts/k.sh get pods -l app=api
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/
