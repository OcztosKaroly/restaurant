#!/usr/bin/env bash
# 2. fázis: a három megfigyelési konfiguráció elkészítése.
# Ez az oktatói forgatókönyv kézi tartalékmegoldását automatizálja:
# kizárólag a Prometheus-, dashboard- és riasztási fájlt másolja.

set -Eeuo pipefail

SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
REFERENCE_DIR=$SCRIPT_DIR/referencia
if [[ -f "$SCRIPT_DIR/../lab.py" ]]; then
    DEFAULT_DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/.." && pwd)
else
    DEFAULT_DEMO_DIR=$(CDPATH= cd -- "$SCRIPT_DIR/../demo-parts/01-start" && pwd)
fi
DEMO_DIR=$DEFAULT_DEMO_DIR
[[ -f "$DEMO_DIR/lab.py" ]] || {
    echo "HIBA: előbb futtasd a 00-elokeszites.sh fázist." >&2
    exit 1
}

cd -- "$DEMO_DIR"
BACKUP_DIR=.lab/phase-02-backup
mkdir -p -- "$BACKUP_DIR/observability/dashboards"

# Az első futás előtt mentjük a hallgatói/kiinduló változatokat, így egy
# esetleges saját megoldás sem vész el a referencia bemásolásakor.
for file in prometheus.yml alerts.yml; do
    if [[ ! -e "$BACKUP_DIR/observability/$file" ]]; then
        cp -- "observability/$file" "$BACKUP_DIR/observability/$file"
    fi
done
if [[ ! -e "$BACKUP_DIR/observability/dashboards/red.json" ]]; then
    cp -- observability/dashboards/red.json \
        "$BACKUP_DIR/observability/dashboards/red.json"
fi

cp -- "$REFERENCE_DIR/observability/prometheus.yml" observability/prometheus.yml
cp -- "$REFERENCE_DIR/observability/alerts.yml" observability/alerts.yml
cp -- "$REFERENCE_DIR/observability/dashboards/red.json" \
    observability/dashboards/red.json

# A reload ellenőrzi és betölti a Prometheus-konfigurációt. A 40
# másodperces forgalom feltölti a 30 másodperces mérési ablakot.
python3 lab.py reload
python3 lab.py load --seconds 40
python3 lab.py verify --phase ready

