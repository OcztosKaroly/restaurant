#!/usr/bin/env bash
set -Eeuo pipefail

# 9. fázis – a changed_when nem teremt idempotenciát.
# Az elkülönített append task mindkétszer hozzáfűz egy sort, miközben a recap
# changed=0 értéket mutat. Az ACTUAL LINES 1-ről 2-re nő, tehát a mellékhatás
# valós; csak a jelentést rejtettük el.

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
LAB_ROOT="$(cd -- "$SCRIPT_DIR/.." && pwd)"
cd "$LAB_ROOT"

echo "== Első append: changed=0, ACTUAL LINES=1 =="
python3 lab.py append-demo

echo "== Második append: changed=0, ACTUAL LINES=2 =="
python3 lab.py append-demo

echo "A helyes megoldás a kívánt állapot és futási feltétel leírása, nem a recap elrejtése."

