#!/usr/bin/env bash

# Friss API-Podot választunk a közvetlen, Podon belüli próbához.
api_pod="$(bash scripts/k.sh get pods -l app=api -o jsonpath='{.items[0].metadata.name}')"

# A külön kliens token nélkül 401-et kap a védett végponton.
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/private --expect 401

# Az API-Podon belül a csatolt Secret tokenfájljával 200-at várunk.
# A token értékét nem írjuk ki.
bash scripts/k.sh exec "$api_pod" -- python /app/http_probe.py \
  http://127.0.0.1:8080/private --token-file /run/secrets/api_token

# A folyamat effektív UID-ja 10001: a konténer nem rootként fut.
bash scripts/k.sh exec "$api_pod" -- python -c 'import os; print("UID:", os.geteuid())'
