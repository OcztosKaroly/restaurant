#!/usr/bin/env bash

# 0. fázis – a helyi környezet előkészítése
#
# Ellenőrzi a legfontosabb helyi előfeltételeket, majd közvetlenül a
# kicsomagolt 01-start vagy 02-complete könyvtárból elindítja a stacket. Nem
# készít /tmp munkamásolatot, és nem másol át fájlokat.

set -Eeuo pipefail
source "$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/_kozos.sh"

fejlec "0. fázis – ellenőrizd a környezetet és indítsd el a labort"

command -v docker >/dev/null || { echo "HIBA: docker nem található." >&2; exit 1; }

python_kivalasztasa
printf 'Használt Python interpreter: %s (%s)\n' \
  "${W12_PYTHON}" "$("${W12_PYTHON}" --version 2>&1)"
docker info >/dev/null
docker compose version

if [[ ! -f "${W12_WORKDIR}/lab.py" ]]; then
  printf 'HIBA: nem található a kicsomagolt labor: %s\n' "${W12_WORKDIR}" >&2
  printf 'A csomag könyvtárszerkezetét tartsd meg, vagy állítsd be a W12_WORKDIR változót.\n' >&2
  exit 1
fi

printf 'A labor közvetlen munkakönyvtára: %s\n' "${W12_WORKDIR}"

# Az up felépíti az API image-et, elindítja az API/Prometheus/Grafana stacket,
# és megvárja, hogy a szolgáltatások készen álljanak.
lab up

# A start ellenőrzés még nem teljesítményteszt: az üzleti próba, a Prometheus
# scrape és a provisionált Grafana dashboard meglétét igazolja.
lab verify --phase start

# A Grafana dashboardot az utolsó 5 percre és 5 másodperces frissítésre állítsd.
lab urls

printf '\nA labor elindult. Munkakönyvtár: %s\n' "${W12_WORKDIR}"
printf 'Következő lépés: futtasd a fazis/01-kiindulasi-allapot.sh szkriptet.\n'
