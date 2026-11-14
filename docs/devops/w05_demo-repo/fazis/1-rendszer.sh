#!/usr/bin/env bash
# 1. fázis – Működik a szolgáltatás?
# Elindítja az alapcsomagot, és háromszor „kopogtat”: nyitott ajtó, zárt ajtó jelszó nélkül, zárt ajtó jelszóval.
source "$(dirname "$0")/kozos.sh"

cim "1. fázis – Működik a szolgáltatás?"

lepes "Indítás az alapcsomaggal (baseline)"
inditas baseline

lepes "Három kopogtatás a konténeren belüli klienssel"
kopogtat "/healthz – nyitott ajtó" /healthz 200
kopogtat "/private – jelszó nélkül" /private 401
kopogtat "/private – érvényes jelszóval" /private 200 /run/secrets/api_token

lepes "Eredmény"
if [[ "$HIBAK" -eq 0 ]]; then
  jo "Mindhárom válasz az elvárt volt. A 401 itt NEM hiba: a zárt ajtó kizárta az idegent."
else
  rossz "$HIBAK próba nem az elvárt választ adta."
fi
info "A kliens által használt HTTP-könyvtár (requests) verziója: ${KLIENS_REQUESTS:-ismeretlen}"
info "Amit ez bizonyít: ez a három ajtó jól viselkedik."
info "Amit NEM bizonyít: hogy a csomagban nincs ismert biztonsági hiba. Azt még nem néztük."
[[ "$HIBAK" -eq 0 ]]
