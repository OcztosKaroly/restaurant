#!/usr/bin/env bash

# Telepítjük a manifestet, majd megfigyeljük a Deploymentet,
# ReplicaSetet, Podokat és Service-t.
bash scripts/deploy.sh
bash scripts/k.sh get deploy,rs,pods,svc -o wide

# Az EndpointSlice mutatja meg, mely Pod-címek a Service kész célpontjai.
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml

# A külön probe Podból valódi HTTP-kérést küldünk a Service-nek.
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/

# A jó alapállapotról diagnosztikai pillanatképet mentünk.
bash scripts/observe.sh baseline
