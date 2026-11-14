#!/usr/bin/env bash
set -Eeuo pipefail

# 10. fázis – lezárás és takarítás.
# Az inspect még egyszer rögzíti a végállapotot. A cleanup ezután törli a
# labor saját konténerét és runtime volume-ját, benne a konfigurációval és az
# append fájllal. A forrás, a .local célbeállítás és az image cache megmarad.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAB_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$LAB_ROOT"

echo "== Végső állapot =="
python3 lab.py inspect

echo "== A labor saját futási erőforrásainak törlése =="
python3 lab.py cleanup

echo "A konténer és a runtime volume törölve; a forrás és az image cache megmaradt."
