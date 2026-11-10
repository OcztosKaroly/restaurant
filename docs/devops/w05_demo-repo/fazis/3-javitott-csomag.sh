#!/usr/bin/env bash
# 3. fázis – A javítás bizonyítása.
# A requirements-fixed.txt alapján új csomagot épít és átvilágít, elindítja,
# megismétli a működési próbát, végül összeveti a régi és az új csomagot.
source "$(dirname "$0")/kozos.sh"

cim "3. fázis – Javított csomag és visszaellenőrzés"

if [[ ! -f requirements-fixed.txt ]]; then
  rossz "Még nincs requirements-fixed.txt – előbb készítsétek el az AI-jal (3. prompt)."; exit 2
fi
if [[ ! -f reports/baseline/STATUS.txt ]]; then
  rossz "Nincs még alap (baseline) vizsgálat az összevetéshez. Futtasd: bash fazis/2-atvilagitas.sh"; exit 2
fi

lepes "Mit írtunk át a függőséglistában?"
diff -u requirements.txt requirements-fixed.txt || true
info "(A requirements.txt változatlan marad: ez az összehasonlítási alap.)"

# Új csomag + új bizonyíték: ugyanaz a 2. fázis, a javított listával.
bash fazis/2-atvilagitas.sh fixed

cim "3. fázis – folytatás"
lepes "Működik még? Indítás az új csomaggal, ugyanaz a három kopogtatás"
inditas fixed
kopogtat "/healthz – nyitott ajtó" /healthz 200
kopogtat "/private – jelszó nélkül" /private 401
kopogtat "/private – érvényes jelszóval" /private 200 /run/secrets/api_token
info "A futó kliens requests-verziója most: ${KLIENS_REQUESTS:-ismeretlen}"

lepes "Összevetés: baseline → fixed"
python3 fazis/segedek.py osszevet baseline fixed

lepes "Eredmény"
if [[ "$HIBAK" -eq 0 ]]; then jo "A működés változatlan maradt."; else rossz "$HIBAK működési próba elbukott!"; fi
info "Hogy a csomag kiadható-e, azt nem ez dönti el, hanem a kapu: bash fazis/4-kapu.sh"
[[ "$HIBAK" -eq 0 ]]
