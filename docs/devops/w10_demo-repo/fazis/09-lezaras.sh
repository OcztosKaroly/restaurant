#!/usr/bin/env bash
# 9. fázis: bizonyítékok archiválása és a saját stack leállítása.

set -Eeuo pipefail

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
if [[ -f "$SCRIPT_DIR/../lab.py" ]]; then
    DEFAULT_DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
else
    DEFAULT_DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/../demo-parts/01-start" && pwd)
fi
DEMO_DIR=$DEFAULT_DEMO_DIR
[[ -f "$DEMO_DIR/lab.py" ]] || { echo "HIBA: hiányzik a demó munkamásolata." >&2; exit 1; }
cd -- "$DEMO_DIR"

# A Tempo memóriabeli trace-ei leállításkor elvesznek, ezért előbb a
# lab.py által lementett bizonyítékmappát archiváljuk a munkamappa mellé.
if [[ -d .lab/evidence ]]; then
    ARCHIVE=${W11_EVIDENCE_ARCHIVE:-$(dirname -- "$DEMO_DIR")/week11-evidence-$(date +%Y%m%d-%H%M%S).tar.gz}
    tar -czf "$ARCHIVE" -C .lab evidence
    echo "Bizonyítékarchívum: $ARCHIVE"
else
    echo "FIGYELEM: nincs .lab/evidence mappa; nincs mit archiválni." >&2
fi

# A down csak ennek a munkamappának a Compose-erőforrásait takarítja.
# Nem fut globális prune, a források és a .lab tartalma megmaradnak.
python3 lab.py down

