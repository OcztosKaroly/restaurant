#!/usr/bin/env bash
set -Eeuo pipefail

# 4. fázis – forrásváltozó módosítása és valódi reload.
# A set csak a kívánt forrást írja át v2-re. A check/diff megmutatja a
# tervezett lemezváltozást, miközben az aktív folyamat még v1-et szolgál ki.
# A normál apply után a handler ugyanabban a folyamatban tölti be a v2-t.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAB_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$LAB_ROOT"

MODE="${1:-teljes}"
if [[ $# -gt 1 || ( "$MODE" != "teljes" && "$MODE" != "--forras" && "$MODE" != "--alkalmazas" ) ]]; then
  echo "Használat: $0 [--forras|--alkalmazas]" >&2
  exit 2
fi

if [[ "$MODE" == "--forras" ]]; then
  echo "== Csak a kívánt forrás módosítása v2-re =="
  python3 lab.py set --message 'Ansible v2'
  echo "Most futtatható a 2. agentprompt; normál apply még nem történt."
  exit 0
fi

if [[ "$MODE" == "--alkalmazas" ]]; then
  echo "== A v2 alkalmazása és működési ellenőrzése =="
  python3 lab.py ansible site.yml
  python3 lab.py ansible verify.yml
  python3 lab.py probe
  exit 0
fi

echo "== Csak a kívánt forrás módosítása v2-re =="
python3 lab.py set --message 'Ansible v2'
python3 lab.py ansible site.yml --check --diff

echo "== Az aktív válasz az apply előtt még v1 =="
python3 lab.py request /api/info

echo "== A v2 alkalmazása és működési ellenőrzése =="
python3 lab.py ansible site.yml
python3 lab.py ansible verify.yml
python3 lab.py probe

