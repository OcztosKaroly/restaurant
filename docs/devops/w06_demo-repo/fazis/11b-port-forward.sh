#!/usr/bin/env bash

# Ezt a parancsot egy második terminálban futtasd. A helyi 18080-as
# portot kizárólag a loopback címen továbbítja a Deployment 8080-as portjára.
export CLUSTER_NAME=devops06
bash scripts/k.sh port-forward deployment/api 18080:8080 --address=127.0.0.1

# Az alagutat Ctrl+C zárja le. Ha a port foglalt, a forgatókönyv szerint
# válassz másik szabad portot, és a próba URL-jében is azt használd.
