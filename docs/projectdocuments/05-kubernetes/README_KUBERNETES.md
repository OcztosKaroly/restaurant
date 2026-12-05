# Kubernetes üzemeltetés és hozzáadott értékek

Ez a dokumentum a Compose-ról Kubernetesre történő migráció után következő
üzemeltetési és kiadáskezelési többletfeladatokat rögzíti. A migráció
lezárását a [README_KUBERNETES-MIGRATION.md](./README_KUBERNETES-MIGRATION.md)
írja le.

A működések tényleges lefuttatásához és bizonyításához használd a projekt saját
CI-artifactjait és az alábbi összesített bizonyítékokat.

## Környezetek

A projekt három elkülönített Kubernetes-környezetet használ:

- `dev`: lokális kind klaszter és lokális `:dev` image-ek;
- `test`: GHCR-ből származó release-image-ek és smoke-/rendszertesztek;
- `prod`: jóváhagyott kiadás, később digesttel rögzített image-ek.

Mindhárom környezet külön namespace-t, konfigurációt, MongoDB-adatot, PVC-ket
és Secret-stratégiát használ. A közös gyökérszintű parancsok:

```powershell
.\start.ps1 [--dev|--test|--prod]
.\stop.ps1 [--dev|--test|--prod]
.\cleanup.ps1 [--dev|--test|--prod]
```

A `stop` csak a workloadokat állítja le, a `cleanup` a környezet erőforrásait
is törli.

## Test és prod jelenlegi állapota

A `test` és a helyi, éleshez hasonló `prod` környezet külön namespace-ben,
PVC-kkel és Secret-stratégiával fut. A jelenlegi tesztkörnyezet a `v1.2.3`,
míg a production kívánt állapota a promócióig a stabil `v1.2.1` kiadás
ellenőrzött GHCR
digestjei:

- frontend:
  `sha256:585f27d959c8713cf83279928988cba49bd8b5290028798ee4c4d01ffe8aac1c`;
- backend:
  `sha256:48b32bddbd82a5460e206f136122ed9d0f54490a5830e5fae118371d6579d162`.

Mindkét környezet ezt a két digestet futtatja. A `test` health válasza
`{"status":"ok","env":"test"}`, a `prod` válasza
`{"status":"ok","env":"production"}` lett. Ez helyi, egynode-os prod-szimuláció,
nem többgépes vagy felhős rendelkezésreállási bizonyíték.

## Helm

A közös Helm chart első fejlesztési szakasza elkészült a
[`deploy/helm/restaurant/`](../../../deploy/helm/restaurant/) könyvtárban. A
chart a jelenlegi alkalmazási erőforrásokat közös sablonokba szervezi, és
elkülönített értékfájlokat használ:

- `values.dev.yaml`;
- `values.test.yaml`;
- `values.prod.yaml`.

A chart az image-forrást és verziót, konfigurációt, PVC-ket,
probe-okat, NodePortokat és erőforráskorlátokat paraméterezi. A runtime Secret
és a GHCR pull Secret továbbra sem kerül values-fájlba. A chart ellenőrzését a
`helm lint` és a három `helm template` renderelés adja. A gyökérszintű
indítók a sikeres chart-ellenőrzés után már ezt a Helm release-t használják.
A test/prod image-tagjeit és a renderelt Kubernetes verziócímkét a gyökérbeli
`VERSION` alapján a gyökérszintű indítók és a CI állítják be. Így új release-nél
nem kell minden values-fájlt kézzel átírni. A `Chart.yaml` `appVersion` mezője
chart-metaadatként fallback érték; a telepített release tényleges verzióját a
`VERSION` adja.

A korábbi Kustomize-erőforrások már archivált állapotban vannak, és nem részei
az aktív Helm release-nek. A Helmre való első átálláskor egyszeri átmeneti
takarítás volt szükséges:

```powershell
.\cleanup.ps1 --dev
.\start.ps1 --dev
```

Ez a helyi kind-klasztert és a hozzá tartozó dev PVC-adatokat is törli. A
test/prod környezetnél a Helmre állás előtt külön meg kell tervezni az adatok
és a meglévő erőforrások megőrzését.

Az első szakasz ellenőrzése:

```powershell
helm lint .\deploy\helm\restaurant
helm template restaurant .\deploy\helm\restaurant `
  --namespace restaurant-dev `
  --values .\deploy\helm\restaurant\values.dev.yaml
helm template restaurant .\deploy\helm\restaurant `
  --namespace restaurant-test `
  --values .\deploy\helm\restaurant\values.test.yaml
helm template restaurant .\deploy\helm\restaurant `
  --namespace restaurant-prod `
  --values .\deploy\helm\restaurant\values.prod.yaml
```

A GitHub Actions ugyanezt a Helm-ellenőrzést a `helm-validation` jobban végzi,
és a három renderelt manifestet CI-artifactként megőrzi.

A chart alkalmazási podjai `RuntimeDefault` seccomp-profillal és tiltott
privilege escalationnel futnak. A backend image non-root felhasználót
használ; az nginx frontendhez csak az indulásához szükséges minimális
`CHOWN`, `DAC_OVERRIDE`, `NET_BIND_SERVICE`, `SETGID` és `SETUID` capability-k
engedélyezettek. A MongoDB PVC jogosultságát egy korlátozott init-container
állítja helyre. A `test` és `prod` alkalmazási image-ei digesttel vannak
rögzítve, a `latest` tag használatát a CI renderelési ellenőrzése tiltja.

## Artifactok és release-promóció

A `test` és a `prod` a CI által készített, ellenőrzött és GHCR-be publikált
`v1.2.1` release-image-et használja; a `prod` nem épít új image-et. A
release-lánc visszakereshető adatai:

- GitHub Actions futás:
  [46855008715](https://github.com/OcztosKaroly/restaurant/actions/runs/46855008715);
- forráscommit:
  `dd57dc60140a759619e080c4951266e8283731eb`;
- release azonosító: `v1.2.1`;
- security gate: `pass`, blokkoló finding nélkül, Trivy `0.76.2`;
- a frontend- és backend-SBOM ugyanahhoz a publikált digesthez kötött;
- Helm `upgrade --install` után a két környezetben a podok imageID-je a fenti
  digestekkel egyezik.

Az Actions-artifactok 14 napig érhetők el, ezért a release manifestet, a gate
eredményét, a két SBOM-ot és a digest-metaadatokat a tartós GitHub Release
assetjeihez kell kötni. Token, Secret-manifest és `.env` nem része ennek a
bizonyítéknak.

## GitOps és rollback

Hozzáadott üzemeltetési értéket jelentenek az Argo CD/GitOps képességek:

- Gitben tárolt kívánt állapot;
- automatikus vagy jóváhagyott szinkronizálás;
- drift- és health-ellenőrzés;
- self-heal és prune tudatos beállítása;
- sikeres és hibás kiadás utáni rollback bizonyítása.

Ezek nem a Compose-funkciók Kubernetes-megfelelői, hanem a kiadás
reprodukálhatóságát, auditálhatóságát és helyreállíthatóságát javító
üzemeltetési rétegek.

Az első Argo CD Application-forrás elkészült a
[`deploy/gitops/argocd/restaurant-dev.yaml`](../../../deploy/gitops/argocd/restaurant-dev.yaml)
fájlban. Ez a `dev` ágból a Helm chart `values.dev.yaml` értékeivel a helyi
`restaurant-dev` namespace-t célozza, és engedélyezi a self-heal és prune
viselkedést. A runtime Secret továbbra is a telepítési környezet felelőssége,
nem kerül Gitbe.

Az Argo CD komponensei a helyi `restaurant-dev` kind-klaszter `argocd`
namespace-ében futnak. A `start.ps1 --dev` és a `start.sh --dev` ellenőrzi,
hogy az Argo CD telepítve és kész-e; friss kind-klaszter esetén automatikusan
meghívja a rögzített verziójú install szkriptet. Így ezt nem kell minden
indítás előtt külön fejben nyilvántartani.

Az újratelepítés reprodukálhatóan a
[`install.ps1`](../../../deploy/gitops/argocd/install.ps1) vagy az
[`install.sh`](../../../deploy/gitops/argocd/install.sh) szkripttel végezhető;
az Argo CD verziója ezekben rögzített.

A GitHub repository privát hozzáférése miatt a dev indítás repository-
credentialt kezel. Egyszer másold a `.env.local.example` fájlt `.env.local`
néven, és töltsd ki benne az `ARGOCD_GITHUB_TOKEN` értékét. A `.env.local`
ignorált fájl, nem kerül Gitbe. A `start.ps1 --dev` vagy `start.sh --dev` ezt
automatikusan beállítja az Argo CD-ben minden új klaszter létrehozásakor.

A token csak a helyi Argo CD Secretbe kerülhet; forrásfájlba, values-fájlba és
CI-artifactba nem. A `cleanup --dev` után a következő indítás így nem igényel
külön `argocd repo add` parancsot.

Ez az `ARGOCD_GITHUB_TOKEN` csak a privát Git repository olvasására szolgál.
A helyi `test` és `prod` image-pullhoz külön `GHCR_USERNAME` és `GHCR_TOKEN`
kell a `.env.local` fájlban. A GHCR-tokenhez GitHub PAT (classic), legalább
`read:packages` jogosultság és a privát package olvasási jogosultsága szükséges.
A `start.ps1` és a `start.sh` ezt `ghcr-pull-secret` Kubernetes Secretté
alakítja; a két token nem cserélhető fel.

## Argo CD előfeltételei

Az Argo CD használatához önmagában nem elegendő a Helm telepítése. Szükséges:

- egy Kubernetes-klaszter, amelybe az Argo CD telepíthető;
- `kubectl` és megfelelő kubeconfig-hozzáférés;
- az Argo CD komponenseinek telepítése, jellemzően az Argo CD hivatalos
  install manifestjével vagy Helm chartjával;
- egy Git repositoryból elérhető, telepíthető Helm chart;
- egy GitOps-repository vagy a projektben külön kezelt deployment-forrás;
- az Argo CD számára hálózati hozzáférés a Git repositoryhoz és a célklaszter
  API-jához;
- a cél namespace-ek és a szükséges pull/runtime Secret-ek előzetes,
  biztonságos kezelése.

A jelenlegi helyi kind-klaszter használható tanulási és működési bizonyítékra.
Az Argo CD ebben a klaszterben került telepítésre; ez lokális GitOps-bizonyíték,
nem többgépes vagy éles management-klaszter bizonyítéka.

## Helyben ellenőrzött bizonyítékok

- test/prod Helm release-telepítés és smoke-ellenőrzés;
- digestelt `v1.2.1` test → helyi prod promóció;
- Argo CD sync, self-heal és prune;
- hibás kiadás és Argo CD/GitOps-alapú rollback;
- állapot-, esemény- és naplóvizsgálat sikeres és hibás állapotban.

A workflow `kubernetes-cluster-validation` jobja CI-ban ideiglenes kind
klasztert hoz létre, a chartot telepíti, rolloutot és health endpointot
ellenőriz, majd a renderelt manifestet, klaszterállapotot és imageID-ket
artifactként menti. A job sikeres GitHub Actions-futtatása a CI-bizonyítékot
lezárta.

A helyi dev klaszterben a Helm rollback alapfolyamata már ellenőrzött:
egy kontrollált replica-változás a 2. Helm-revíziót hozta létre, majd a
`helm rollback restaurant 1 --namespace restaurant-dev` visszaállította az
eredeti egy példányos állapotot. A rollout sikeres volt, és a
`http://localhost:7401/api/health` végpont ismét `{"status":"ok"}` választ adott.
