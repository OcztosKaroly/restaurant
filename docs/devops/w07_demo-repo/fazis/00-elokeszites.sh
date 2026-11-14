#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

# A virtuális környezet és az eszközök kizárólag ebbe a munkapéldányba
# kerülnek. Meglévő venvet nem hozunk létre újra.
if [[ ! -x .venv/bin/python ]]; then
  python3 -m venv .venv
fi
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python scripts/install-tools.py
export PATH="$PWD/.tools:$PATH"

# A bootstrap létrehozza a privát kind klasztert, a helyi Git remote-ot, betölti
# a v1/v2 image-eket, majd telepíti az Argo CD-t. Workloadot még nem telepít.
.venv/bin/python lab.py bootstrap

# Bizonyítjuk, hogy az infrastruktúra elkészült, az alkalmazás-namespace-ek
# viszont továbbra is üresek, és a friss Git-munkafa tiszta.
bash scripts/k.sh get nodes
bash scripts/k.sh -n gitops-system get pods
bash scripts/k.sh -n argocd get pods
bash scripts/k.sh -n helm-lab get deployment
bash scripts/k.sh -n staging get deployment
git status --short
git log --oneline -1
