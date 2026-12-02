#!/usr/bin/env bash
# Az API rezidens memóriájának megfigyelése 40 másodperces forgalom mellett.
# A stack előzetes indítása: python3 lab.py up

set -Eeuo pipefail

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
[[ -f "$DEMO_DIR/lab.py" ]] || { echo "HIBA: hiányzik a demó munkamásolata." >&2; exit 1; }
cd -- "$DEMO_DIR"

MEMORY_QUERY='process_resident_memory_bytes{job="api"} / 1048576'

echo "API rezidens memóriahasználata a terhelés előtt (MiB):"
python3 lab.py query "$MEMORY_QUERY"
python3 lab.py load --seconds 40
echo "API rezidens memóriahasználata a terhelés után (MiB):"
python3 lab.py query "$MEMORY_QUERY"
echo "Az idősort a Grafana API memóriahasználata -MiB paneljén lehet megtekinteni."
