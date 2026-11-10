#!/usr/bin/env bash

# A Deployment kívánt replikaszámát élőben háromra állítjuk.
# Ez kézi skálázás; a forrásmanifest ettől még két replikát ír le.
bash scripts/k.sh scale deployment/api --replicas=3
bash scripts/k.sh rollout status deployment/api --timeout=60s

# Három kész API-Podot és három kész Service-célpontot keresünk.
bash scripts/k.sh get pods -l app=api -o wide
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml
