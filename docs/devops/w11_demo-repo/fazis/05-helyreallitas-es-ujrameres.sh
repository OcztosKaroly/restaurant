#!/usr/bin/env bash

# 5. fázis – helyreállítás és azonos terhelésű újramérés
#
# Előbb visszaállítjuk a jó konfigurációt, majd szemléltetjük, hogy a régi,
# lassú állapothoz tartozó riport nem recovery-bizonyíték. Ezután ugyanazzal a
# profillal friss mérést végzünk, és csak annak eredményét fogadjuk el.

set -Eeuo pipefail
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/_kozos.sh"
koveteld_munkamappa

fejlec "5. fázis – recover, friss recovery-mérés, ready ellenőrzés"

lab recover

# A konfiguráció már jó, de a latest riport még az incidensről szól. A ready
# ellenőrzés ezért helyesen 1-es kóddal elutasítja a stale bizonyítékot.
vart_kilepes 1 lab verify --phase ready

# A rollback parancs sikere önmagában nem bizonyít helyreállást: újramérünk.
lab load recovery
lab verify --phase ready

printf '\nA recovery bizonyítéka az azonos terhelés melletti üzleti siker, p95 és dropped=0.\n'
printf 'Feladat: töltsd ki a RUNBOOK.md fájlt a saját .lab mérési adataiddal.\n'
printf 'Ezután futtasd a fazis/06-postmortem-es-kiadasi-kapu.sh szkriptet.\n'
