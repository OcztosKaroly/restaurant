#!/usr/bin/env bash

# 6. fázis – postmortem és tartós kiadási kontroll
#
# A szkript jó és rossz jelölttel ellenőrzi a kiadási kaput, majd friss
# terheléssel igazolja a visszaállított állapotot. Az eredményeket a saját
# baseline–incidens–recovery bizonyítékokkal együtt használd a postmortemhez.

set -Eeuo pipefail
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/_kozos.sh"
koveteld_munkamappa

fejlec "6. fázis – pozitív/negatív gate-próba és helyreállási bizonyíték"

# A jó jelölt teljesíti a szerződést, ezért aktív marad.
lab gate good

# A lassú jelölt belső k6-próbája 99, a gate saját elutasítási és rollback
# kódja 3. Csak a 3-as kód bizonyítja a kapu tervezett működését.
vart_kilepes 3 lab gate slow

# A .lab/gate.json őrzi a döntést. A runtime ismét az előző jó konfiguráció,
# de ezt a kapu után is friss, azonos profilú méréssel kell igazolni.
lab load after-gate
lab verify --phase ready

printf '\nGate-bizonyíték: %s/.lab/gate.json\n' "${W12_WORKDIR}"
printf 'A mitigation a recover; a tartós kontroll a rossz jelöltet elutasító kapu.\n'
printf 'Feladat: töltsd ki a POSTMORTEM.md fájlt a saját futási azonosítóiddal és UTC-időpontjaiddal.\n'
printf 'Lezáráshoz futtasd a fazis/07-lezaras.sh szkriptet.\n'
