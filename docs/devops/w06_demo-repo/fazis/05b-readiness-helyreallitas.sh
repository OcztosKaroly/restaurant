#!/usr/bin/env bash
api_pod="$(bash scripts/k.sh get pods -l app=api -o jsonpath='{.items[0].metadata.name}')"

# Eltávolítjuk az oktatási jelölőfájlt ugyanarról a Podról.
bash scripts/k.sh exec "$api_pod" -- rm /tmp/not-ready
bash scripts/k.sh wait --for=condition=Ready "pod/$api_pod" --timeout=30s

# A célpontlistában ismét két kész címet, a Service-en pedig
# sikeres HTTP-választ várunk.
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/
