# Kubernetes dev-alapkörnyezet

Ez a könyvtár az első Kubernetes-munkablokk eredménye: a fejlesztői
namespace-t, a MongoDB StatefulSetet, a backend- és frontend Deploymentet
írja le. A helyi klaszterhez a 6. heti tananyaggal összhangban `kind`-ot
használunk. Ez egy node-os dev- és reprodukciós környezet, nem prod-klaszter.
Ez még nem a végleges Helm- vagy GitOps-struktúra.

A Kustomize dev-overlay a helyileg felépített `restaurant-backend:dev` és
`restaurant-frontend:dev` image-ekre állítja át a release-alapú manifesteket.
Így a kind dev-környezet nem függ a privát GHCR-ből történő image-letöltéstől.
A weboldal és a böngészőből használt API a host gépen a
`http://localhost:7400` címen érhető el. A backend közvetlen health
ellenőrzése a `http://localhost:7401/api/health` címen érhető el.

## Helyi kind-klaszter

```powershell
kind create cluster --name restaurant-dev
kubectl config use-context kind-restaurant-dev
kubectl config current-context
```

Az ajánlott indítás a közös `start.ps1` vagy `start.sh` használata,
mert ezek a `kind-config.yaml` fájlt is alkalmazzák. Ha a klaszter már létezik,
de korábban még nem ezzel a konfigurációval jött létre, előbb futtasd a
cleanup-szkriptet, majd az indítást. A portmappinget egy már létező kind
klaszteren utólag nem lehet hozzáadni.
Másik klaszter használata ennél a dev-útvonalnál nem része a projekt
alapértelmezett reprodukciójának.

## Indítás

PowerShellből, a repository gyökeréből:

```powershell
.\start.ps1 --dev
```

Git Bashből:

```bash
./start.sh --dev
```

Mindkét indítószkript véges: felépíti és betölti az image-eket, létrehozza vagy
újrahasználja a `restaurant-dev` kind klasztert, telepíti az erőforrásokat és
megvárja a podok Ready állapotát. A klaszter létrehozásakor a
`kind-config.yaml` a host `7400` portot a frontend `NodePort 30080`, a host
`7401` portot pedig a backend `NodePort 30000` felé továbbítja. A MongoDB
tesztelési eléréséhez a host `27017` portja a MongoDB `NodePort 30017` felé
továbbítódik, ezért az integrációs tesztekhez nincs szükség külön port-forward
terminálra.

Ez a folyamat helyi image-eket használ, ezért GHCR-token nem szükséges.
Valódi titkot ne írj fájlba és ne commitolj; a runtime Secret csak a helyi
klaszterben jön létre.

## Takarítás

PowerShellből:

```powershell
.\cleanup.ps1 --dev
```

Git Bashből:

```bash
./cleanup.sh --dev
```

A cleanup törli a `restaurant-dev` kind klasztert, ezáltal annak konténerét,
Kubernetes volume-jait és erőforrásait, továbbá eltávolítja a projekt két
lokális dev image-ét. A `docker` más projektjeit és image-eit nem törli.

## Előkészítés

```powershell
kubectl apply -f namespace.yaml
```

A `secret.example.yaml` csak minta. Másold helyi fájlba, cseréld le az
értékeket, majd a helyi fájlt ne commitold:

```powershell
Copy-Item secret.example.yaml secret.dev.yaml
kubectl apply -f secret.dev.yaml
```

A `secret.dev.yaml` fájlt a `.gitignore` szabályainak megfelelően kell kezelni.
Valódi titkot nem szabad a repositoryba vagy a CI-artifactokba menteni.

Ha a GHCR-csomag privát, a klaszter image-letöltéséhez külön pull secretet
kell létrehozni. A tokenértékeket környezeti változóban add át, ne írd
manifestbe vagy repository-fájlba:

```powershell
$env:GHCR_USERNAME = "github-felhasznalo"
$env:GHCR_TOKEN = "github-token"
kubectl create secret docker-registry ghcr-pull-secret `
  --docker-server=ghcr.io `
  --docker-username=$env:GHCR_USERNAME `
  --docker-password=$env:GHCR_TOKEN `
  --namespace=restaurant-dev
Remove-Item Env:\GHCR_USERNAME, Env:\GHCR_TOKEN
```

## Telepítés

```powershell
kubectl apply -f configmap.yaml
kubectl apply -f secret.dev.yaml
kubectl apply -f mongo.yaml
kubectl apply -f backend.yaml
kubectl apply -f frontend.yaml
kubectl -n restaurant-dev rollout status statefulset/restaurant-mongo
kubectl -n restaurant-dev rollout status deployment/restaurant-backend
kubectl -n restaurant-dev rollout status deployment/restaurant-frontend
```

Az indítás után a weboldal a `http://localhost:7400` címen érhető el. A
böngésző API-kérései ugyanerről a címről, a `/api` útvonalon mennek a backend
felé. A backend közvetlen health végpontja:
`http://localhost:7401/api/health`.

Az előző parancsok helyett a Secret létrehozása után az összes nem titkos
erőforrás egyben is alkalmazható:

```powershell
kubectl apply -k .
```

A MongoDB-adat és a backend-feltöltések külön PersistentVolumeClaimben
maradnak meg. A PVC-k törlését csak a fejlesztői adatok szándékos törlésekor
végezd el.
A Deploymentek a `ghcr-pull-secret` nevű Secretre hivatkoznak. Ha a GHCR
csomag publikus vagy a képeket előzetesen a kind node-ba töltötted, külön pull
secret nem szükséges, de a Secret-hivatkozás ettől még a reprodukálható dev
útvonal része.
