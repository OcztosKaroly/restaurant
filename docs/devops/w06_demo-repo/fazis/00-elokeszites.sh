#!/usr/bin/env bash

# A gyakorlat saját klaszterneve és a kind Docker providere.
# A source miatt ezek a következő fázisokban is megmaradnak.
export CLUSTER_NAME=devops06
export KIND_EXPERIMENTAL_PROVIDER=docker

# Ellenőrizzük, hogy a Docker, a kind és a kubectl elérhető.
docker info
kind version
kubectl version --client

# Létrehozzuk a helyi klasztert, felépítjük és betöltjük a két
# alkalmazásimage-et, végül lekérdezzük a klaszter node-ját.
bash scripts/cluster.sh
bash scripts/build-load.sh
bash scripts/k.sh get nodes
