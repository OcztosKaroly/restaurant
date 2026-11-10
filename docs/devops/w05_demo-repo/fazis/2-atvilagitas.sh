#!/usr/bin/env bash
# 2. fázis – Mi van a csomagban, és milyen ismert hibák vannak benne?
# Használat: bash fazis/2-atvilagitas.sh [baseline|fixed]   (alapértelmezés: baseline)
# Felépíti a csomagot a függőséglistából, majd a Trivy két külön jelentést készít róla:
# összetevő-lista (SBOM) és ismert sérülékenységek. A végén olvasható összefoglaló.
source "$(dirname "$0")/kozos.sh"

v="${1:-baseline}"
ellenoriz_valtozat "$v"
cim "2. fázis – Átvilágítás ($v)"

lepes "1/3 A csomag felépítése"
epit "$v"

lepes "2/3 Átvilágítás: két külön jelentés ugyanarról a csomagról"
mkdir -p "reports/$v"
printf 'INCOMPLETE: a vizsgálat nem fejeződött be\n' > "reports/$v/STATUS.txt"
# A scanner csak a mentett csomagot (olvasásra) és a kimeneti mappát látja – a titkokat nem.
TRIVY_MOUNTS=(-v "$GYOKER/dist/$v:/in:ro" -v "$GYOKER/reports/$v:/out")
trivy_futtat --version > "reports/$v/scanner-version.txt"
trivy_futtat --quiet image --input /in/image.tar --format cyclonedx --output /out/sbom.cdx.json
jo "Összetevő-lista (SBOM): reports/$v/sbom.cdx.json"
# --exit-code 0: a jelentés elkészülte még nem döntés; a döntés a kapu dolga (4. fázis).
trivy_futtat --quiet image --input /in/image.tar --scanners vuln --format json \
  --output /out/vulnerabilities.json --exit-code 0
jo "Sérülékenységi jelentés: reports/$v/vulnerabilities.json"
date -u +%Y-%m-%dT%H:%M:%SZ > "reports/$v/scanned-at.txt"
cp .cache/trivy/db/metadata.json "reports/$v/database-metadata.json"
printf 'COLLECTED: a jelentések elkészültek; ez NEM biztonsági jóváhagyás\n' > "reports/$v/STATUS.txt"

lepes "3/3 Összefoglaló"
python3 fazis/segedek.py osszegzes "$v"
