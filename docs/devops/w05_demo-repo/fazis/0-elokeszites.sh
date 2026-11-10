#!/usr/bin/env bash
# 0. fázis – Előkészítés. ÓRA ELŐTT, egyszer futtasd.
# Ellenőrzi az eszközöket, létrehozza a helyi mintajelszót, felépíti az alapcsomagot,
# és letölti a scanner adatbázisát, hogy az órán ne kelljen várni.
source "$(dirname "$0")/kozos.sh"

cim "0. fázis – Előkészítés (óra előtt)"

lepes "Szükséges eszközök"
for eszkoz in docker python3 git openssl; do
  if command -v "$eszkoz" >/dev/null 2>&1; then jo "$eszkoz megvan"; else rossz "$eszkoz hiányzik"; exit 1; fi
done
if docker compose version >/dev/null 2>&1; then jo "docker compose megvan"; else rossz "docker compose (v2) hiányzik"; exit 1; fi
if docker info >/dev/null 2>&1; then jo "A Docker fut"; else rossz "A Docker nem fut – indítsd el"; exit 1; fi
info "Projekt: $COMPOSE_PROJECT_NAME   csomagnév-előtag: $IMAGE_PREFIX   port: $HOST_PORT"

lepes "Helyi mintajelszó (token)"
if [[ -f .local-secrets/api_token ]]; then
  jo "Már létezik, megtartom (értékét nem írjuk ki)"
else
  token_letrehoz
  jo "Létrehozva: .local-secrets/api_token (értékét nem írjuk ki)"
fi

lepes "Az alapcsomag (baseline) felépítése – első alkalommal több perc is lehet"
epit baseline

lepes "A scanner sérülékenységi adatbázisának letöltése – első alkalommal több perc is lehet"
TRIVY_MOUNTS=(-v "$GYOKER/fixtures:/ures:ro")
trivy_futtat image --download-db-only
jo "Az adatbázis a .cache/trivy mappában van"

cim "Kész"
info "Az órán ezzel kezdj:  bash fazis/1-rendszer.sh"
