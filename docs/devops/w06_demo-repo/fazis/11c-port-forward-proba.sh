#!/usr/bin/env bash

# Miközben a második terminálban fut a port-forward, a hostról előbb
# token nélkül 401-et, majd a helyi mintatokennel 200-at várunk.
python3 http_probe.py http://127.0.0.1:18080/private --expect 401
python3 http_probe.py http://127.0.0.1:18080/private --token-file .local/api_token
