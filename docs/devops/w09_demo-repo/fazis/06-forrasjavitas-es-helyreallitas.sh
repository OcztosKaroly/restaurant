#!/usr/bin/env bash
set -Eeuo pipefail

# 6. fázis – forrásjavítás és egyszeri helyreállítás.
# Ha az agent még nem tette vissza a notify sort, az oktatói helper állítja
# helyre. A következő apply változás nélküli lehet, mert a v3 fájl már a
# lemezen van; ezért nem indul handler. A külön reload egyszeri helyreállítás,
# nem állandó része minden Ansible-futásnak.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAB_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$LAB_ROOT"

if grep -Fq 'notify: Reload service' tasks/configure.yml; then
  echo "A notify már jelen van; feltételezzük, hogy az agent minimálisan javította a taskot."
elif [[ -f .local/configure.before-break.yml ]]; then
  echo "== A notify visszaállítása az oktatói helperrel =="
  python3 lab.py restore-notify
else
  echo "HIBA: nincs notify, és a helper mentése sem található; kézi javítás szükséges." >&2
  exit 1
fi

echo "== A javított forrás ellenőrzése és változatlan apply =="
python3 lab.py ansible site.yml --syntax-check
python3 lab.py ansible site.yml

echo "== A folyamat még v2 lehet, mert nem történt új fájlváltozás =="
python3 lab.py request /api/info

echo "== Egyszeri helyreállító reload, majd bizonyítás =="
python3 lab.py reload
python3 lab.py ansible verify.yml
python3 lab.py probe

echo "== Stabil ismétlés: nincs új változás és új reload =="
python3 lab.py ansible site.yml
python3 lab.py probe

