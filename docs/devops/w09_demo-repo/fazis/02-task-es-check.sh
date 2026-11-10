#!/usr/bin/env bash
set -Eeuo pipefail

# 2. fázis – a konfiguráló task ellenőrzése.
# Elsődleges út: a hallgató vagy az agent a FELADAT.md alapján előre
# elkészíti a tasks/configure.yml fájlt. A --tartalek kapcsoló az oktatói
# tartalékutat hajtja végre, és a 02-complete referenciából másolja át.
# Ezután csak syntax check és check/diff fut; normál apply még nem történik.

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

if [[ $# -gt 1 || ( $# -eq 1 && "${1:-}" != "--tartalek" ) ]]; then
  echo "Használat: $0 [--tartalek]" >&2
  exit 2
fi

if [[ ${1:-} == "--tartalek" ]]; then
  echo "== Oktatói tartalékmegoldás bemásolása =="
  REFERENCE_TASK="$LAB_ROOT/../02-complete/tasks/configure.yml"
  if [[ "$REFERENCE_TASK" -ef tasks/configure.yml ]]; then
    echo "A kész laborban a referenciatask már a helyén van; nincs szükség másolásra."
  else
    cp "$REFERENCE_TASK" tasks/configure.yml
  fi
elif [[ ! -f tasks/configure.yml ]]; then
  echo "Hiányzik a tasks/configure.yml." >&2
  echo "Készítsd el a FELADAT.md alapján, vagy futtasd ezt a fázist --tartalek kapcsolóval." >&2
  exit 1
fi

echo "== Syntax check =="
python3 lab.py ansible site.yml --syntax-check

echo "== Check mode és diff: tervezett változás alkalmazás nélkül =="
python3 lab.py ansible site.yml --check --diff

expect_failure "a check mode nem telepítette a konfigurációt, ezért /api/info = 503" \
  python3 lab.py request /api/info

