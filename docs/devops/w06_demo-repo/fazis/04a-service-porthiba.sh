#!/usr/bin/env bash

# Kiválasztunk egy aktuális API-Podot, és eltesszük a nevét és IP-címét.
# Ezekkel külön tudjuk vizsgálni a Service és a Pod útvonalát.
api_pod="$(bash scripts/k.sh get pods -l app=api -o jsonpath='{.items[0].metadata.name}')"
api_ip="$(bash scripts/k.sh get pod "$api_pod" -o jsonpath='{.status.podIP}')"
bash scripts/k.sh get pod "$api_pod" -o wide

# Szándékosan rossz, 8081-es célportra állítjuk a Service-t.
# Az alkalmazás továbbra is a 8080-as porton figyel.
bash scripts/k.sh patch service api --type=json \
  -p '[{"op":"replace","path":"/spec/ports/0/targetPort","value":8081}]'
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml

# A Service-kérésnél szállítási hibát várunk. Az expect unavailable miatt
# ez a várt hiba 0 kilépési kódot ad; ettől a Service még nem működik.
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/ --expect unavailable

# Ugyanabból a kliensből közvetlenül a Pod helyes portját is megkérdezzük.
# A sikeres válasz elkülöníti az alkalmazást a hibás Service-útvonaltól.
bash scripts/k.sh exec probe -- python /app/http_probe.py "http://$api_ip:8080/"
bash scripts/k.sh get pods -l app=api
