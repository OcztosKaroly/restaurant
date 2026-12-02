#!/usr/bin/env bash

# 7. fázis – lezárás és takarítás
#
# Leállítja és eltávolítja csak az ehhez a munkamásolathoz tartozó Compose
# erőforrásokat. A forrásfájlokat és a .lab mérési bizonyítékokat megtartja.

set -Eeuo pipefail
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/_kozos.sh"
koveteld_munkamappa

fejlec "7. fázis – foglald össze az eredményt és állítsd le a labort"

printf '%s\n' \
  'Lezáró kérdés:' \
  'Melyik mérés bizonyítja a helyreállást, és miért nem ugyanaz,' \
  'mint a sikeres recover parancs?' \
  'A válaszban szerepeljen: azonos terhelés, üzleti eredmény, p95 és dropped iterations.'

lab down

printf '\nA bizonyítékok megmaradtak itt: %s/.lab\n' "${W12_WORKDIR}"
