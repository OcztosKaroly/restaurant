#!/usr/bin/env bash
# 6. fázis – Jelszócsere (rotáció): az új működjön, a régi bukjon el.
source "$(dirname "$0")/kozos.sh"

cim "6. fázis – Jelszócsere"

if ! fut_e_a_szolgaltatas; then
  lepes "A szolgáltatás nem fut – elindítom"
  inditas "$(cat .lab/futo-valtozat 2>/dev/null || echo baseline)"
fi

lepes "Csere: a régit félretesszük a próbához, az újat a helyére írjuk"
cp .local-secrets/api_token .local-secrets/old_token
chmod 600 .local-secrets/old_token
# Ugyanabba a fájlba írunk (nem cseréljük ki a fájlt), így a futó konténer azonnal látja.
python3 -c 'import os; print("DEMO_ONLY_" + os.urandom(24).hex())' > .local-secrets/api_token
jo "Lecserélve. Az értékeket szándékosan nem írjuk ki."

lepes "Kétoldali próba"
kopogtat "régi jelszóval → el kell utasítani" /private 401 stdin:.local-secrets/old_token
kopogtat "új jelszóval → be kell engedni" /private 200 /run/secrets/api_token

lepes "Eredmény"
if [[ "$HIBAK" -eq 0 ]]; then
  jo "A csere bizonyítottan megtörtént: a régi már nem nyit, az új igen."
else
  rossz "A csere NEM bizonyított – ha a régi még működik, az valódi hiba!"
fi
info "A régi jelszó másolata nálunk megmaradt (ezzel próbáltuk). A bizonyíték nem az, hogy eltűnt,"
info "hanem hogy a szolgáltatás már nem fogadja el."
info "Megjegyzés: ez az API minden kérésnél újraolvassa a jelszófájlt; más programnál újraindítás kellhet."
[[ "$HIBAK" -eq 0 ]]
