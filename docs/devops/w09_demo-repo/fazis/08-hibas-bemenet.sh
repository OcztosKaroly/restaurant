#!/usr/bin/env bash
set -Eeuo pipefail

# 8. fázis – hibás bemenet megállítása validate segítségével.
# Az INVALID logszintet a template validate még a célfájl telepítése előtt
# elutasítja. Ez az apply szándékosan hibás. Ezután megfigyeljük az állapotot,
# visszaállítjuk az INFO értéket, és bizonyítjuk, hogy a korábbi jó fájl és
# aktív állapot nem sérült.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAB_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$LAB_ROOT"

expect_failure() {
  local description="$1"
  shift
  echo "== Elvárt hiba: $description =="
  if "$@"; then
    echo "HIBA: a parancs váratlanul sikerült: $description" >&2
    return 1
  fi
  echo "Az elvárt hibás állapotot megfigyeltük."
}

echo "== Érvénytelen kívánt logszint =="
python3 lab.py set --log-level INVALID
expect_failure "a validate elutasítja az INVALID logszintet" \
  python3 lab.py ansible site.yml

echo "== A korábbi jó lemez- és aktív állapot megmaradt =="
python3 lab.py inspect

echo "== A forrás javítása és ellenőrzése =="
python3 lab.py set --log-level INFO
python3 lab.py ansible site.yml
python3 lab.py ansible verify.yml
python3 lab.py probe

