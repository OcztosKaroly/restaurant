#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."
export PATH="$PWD/.tools:$PATH"

# Törlés előtt még egyszer bizonyítjuk, hogy a wrapper a gyakorlat saját
# klaszterét célozza. A port-forwardot előtte Ctrl+C-vel kell leállítani.
bash scripts/k.sh config current-context
bash scripts/k.sh get nodes

# Az explicit megerősítés miatt a cleanup csak a devops08 laborklasztert törli.
# A forrás, a helyi Git-történet és a riportok megmaradnak.
.venv/bin/python lab.py cleanup --confirm devops08
