#!/usr/bin/env bash
set -Eeuo pipefail

# 5. fázis – szándékosan hiányzó notify.
# Eltávolítjuk a template task és a handler kapcsolatát, majd v3-at írunk a
# kívánt forrásba. A fájl frissül, de a folyamat aktív állapota v2 marad.
# Emiatt a probe és a verify hibája elvárt, nem állítja meg a bemutatót.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAB_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$LAB_ROOT"

if [[ $# -gt 1 || ( $# -eq 1 && "${1:-}" != "--tunet" ) ]]; then
  echo "Használat: $0 [--tunet]" >&2
  exit 2
fi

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

echo "== A notify kapcsolat szándékos eltávolítása és v3 beállítása =="
python3 lab.py inject-missing-notify
python3 lab.py set --message 'Ansible v3'

echo "== A fájl települ, de reload nem történik =="
python3 lab.py ansible site.yml
python3 lab.py ansible site.yml --check --diff
python3 lab.py request /api/info

expect_failure "a probe v3-at vár, de a folyamat még v2-t használ" \
  python3 lab.py probe
expect_failure "a verify.yml az aktív v3 hiánya miatt hibázik" \
  python3 lab.py ansible verify.yml

if [[ ${1:-} == "--tunet" ]]; then
  echo "A hibajelenség elkészült. Most futtatható a 3. olvasó diagnosztikai agentprompt."
  exit 0
fi

echo "== Olvasó diagnózis: DESIRED v3, DISK v3, ACTIVE v2 =="
python3 lab.py diagnose

