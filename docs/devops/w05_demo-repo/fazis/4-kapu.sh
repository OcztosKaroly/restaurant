#!/usr/bin/env bash
# 4. fázis – A kapu: mehet (PASS), megáll (BLOCK), vagy nem lehet dönteni (ERROR)?
# A) a valódi jelentésekre, B) négy ismert, kitalált bemenettel (a kapu saját próbája).
source "$(dirname "$0")/kozos.sh"

cim "4. fázis – A kapu"
info "Az oktatási szabály (policy/kapu.py): HIGH, CRITICAL vagy UNKNOWN lelet → megáll."
info "Kivétel csak pontosan megnevezett, le nem járt HIGH leletre adható (policy/exceptions.json)."

lepes "A) A kapu döntése a valódi jelentésekre"
for v in baseline fixed; do
  if [[ -f "reports/$v/vulnerabilities.json" ]]; then
    printf '  %-9s ' "$v:"
    python3 policy/kapu.py "reports/$v/vulnerabilities.json" --out "reports/$v/kapu.json" || true
  else
    info "$v: még nincs jelentés"
  fi
done

lepes "B) Működik-e maga a kapu? Négy ismert bemenet (DEMO-HIGH-001 kitalált, nem valódi hiba)"
mkdir -p reports/kapu-probak
PROBA_HIBA=0
PROBA_SZAM=0
proba() {
  local leiras="$1" elvart="$2" kod; shift 2
  PROBA_SZAM=$((PROBA_SZAM + 1))
  python3 policy/kapu.py "$@" --out "reports/kapu-probak/proba-$PROBA_SZAM.json" >/dev/null && kod=0 || kod=$?
  if [[ "$kod" == "$elvart" ]]; then
    jo "várt kód: $elvart  kapott: $kod   $leiras"
  else
    rossz "várt kód: $elvart  kapott: $kod   $leiras"
    PROBA_HIBA=$((PROBA_HIBA + 1))
  fi
}
proba "Magas lelet, kivétel nélkül → BLOCK" 1 fixtures/high.json
proba "Ugyanez, érvényes kivétellel (okt. 12.) → PASS" 0 fixtures/high.json \
  --exceptions fixtures/exception.json --today 2026-10-12
proba "Ugyanez, lejárt kivétellel (okt. 19.) → ERROR" 2 fixtures/high.json \
  --exceptions fixtures/exception.json --today 2026-10-19
proba "Hiányzó jelentés → ERROR" 2 fixtures/nincs-ilyen-jelentes.json

lepes "Eredmény"
if [[ "$PROBA_HIBA" -eq 0 ]]; then
  jo "A kapu mind a négy ismert esetben jól döntött: tényleg jelez, ha kell."
else
  rossz "$PROBA_HIBA próbában a kapu rosszul döntött – a kapu maga hibás!"
fi
info "PASS ≠ kockázatmentes.   ERROR ≠ nulla találat.   A dátumot (--today) csak a próbához állítjuk be."
[[ "$PROBA_HIBA" -eq 0 ]]
