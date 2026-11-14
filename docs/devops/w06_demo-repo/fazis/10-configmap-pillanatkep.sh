#!/usr/bin/env bash

# Kiolvassuk a jelenlegi választ, majd csak a ConfigMap MESSAGE mezőjét
# módosítjuk. A már futó folyamat még a régi környezeti értéket adja.
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/
bash scripts/k.sh patch configmap api-config --type=merge \
  -p '{"data":{"MESSAGE":"Uj uzenet uj Podokban"}}'
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/

# Új Podokat indítunk; ezek induláskor már az új környezeti értéket kapják.
bash scripts/k.sh rollout restart deployment/api
bash scripts/k.sh rollout status deployment/api --timeout=90s
bash scripts/k.sh get pods -l app=api
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/

# A forrásmanifestből visszaállítjuk az eredeti ConfigMapet, majd ismét
# új Podokat indítunk, hogy azok az eredeti értéket vegyék fel.
bash scripts/k.sh apply -f k8s/api.yaml
bash scripts/k.sh rollout restart deployment/api
bash scripts/k.sh rollout status deployment/api --timeout=90s
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/
