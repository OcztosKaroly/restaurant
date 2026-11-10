#!/usr/bin/env bash

# Előbb ellenőrizzük, hogy a saját gyakorlóklasztert célozzuk.
bash scripts/k.sh get nodes

# Kizárólag az explicit devops06 klasztert töröljük. A források
# és a korábban mentett jelentések a munkakönyvtárban megmaradnak.
bash scripts/cleanup.sh --confirm devops06
