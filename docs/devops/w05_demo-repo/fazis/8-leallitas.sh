#!/usr/bin/env bash
# 8. fázis – Lezárás. Leállítja a saját szolgáltatást; a jelentések és kulcsok megmaradnak.
source "$(dirname "$0")/kozos.sh"

cim "8. fázis – Lezárás"
docker compose down --remove-orphans
jo "A(z) $COMPOSE_PROJECT_NAME projekt leállt."
info "Megmaradt: reports/ (jelentések), dist/ (csomagok), .cache/ (scanner-adatbázis),"
info "           .local-secrets/ (jelszó, aláírókulcs – NE oszd ki), .lab/ (gyakorlótároló)."
info "Teljesen tiszta ismétléshez másold le újra az eredeti 01-start mappát."
