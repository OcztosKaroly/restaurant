# Kubernetes üzemeltetés és hozzáadott értékek

Ez a dokumentum a Compose-ról Kubernetesre történő migráció után következő
üzemeltetési és kiadáskezelési többletfeladatokat rögzíti. A migráció
lezárását a [README_KUBERNETES-MIGRATION.md](./README_KUBERNETES-MIGRATION.md)
írja le.

A működések tényleges lefuttatásához és bizonyításához használd a
[Kubernetes-ellenőrzési kézikönyvet](./README_KUBERNETES-VERIFICATION.md).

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

A `test` és `prod` manifestek az alkalmazási komponenseket már tartalmazzák,
de ezek nem azonosak a működési bizonyítékkal:

- a `test` release-tagelt GHCR-image-et használ, de a tényleges klasztertelepítés
  és a smoke-/rendszerteszt még rögzítendő;
- a `prod` jelenleg átmenetileg release-tagelt image-et használ, a végleges
  állapothoz digestelt image, valódi prod-klaszter és promóciós bizonyíték kell;
- mindkét környezethez GHCR pull Secret és runtime Secret szükséges;
- a közös Helm chart, a release-manifesthez kötött digest és az ellenőrzött
  rollback még hiányzó hozzáadott érték.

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

## Artifactok és release-promóció

A `test` a CI által készített és ellenőrzött release-image-et használja. A
`prod` nem építhet új image-et, hanem ugyanazt a jóváhagyott artifactot kell
promotálnia. A végleges prod-folyamatban a GHCR image-eket digesttel kell
rögzíteni, és a digestet a release-bizonyítékhoz, a környezethez és a
telepítési manifesthez kell kötni.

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

## Nyitott bizonyítékok

- test/prod Helm release-telepítés és smoke-ellenőrzés;
- test/prod klasztertelepítés és smoke-ellenőrzés;
- digestelt prod-promóció;
- Argo CD/GitOps folyamat;
- hibás kiadás és Argo CD/GitOps-alapú rollback működési bizonyítéka.

A helyi dev klaszterben a Helm rollback alapfolyamata már ellenőrzött:
egy kontrollált replica-változás a 2. Helm-revíziót hozta létre, majd a
`helm rollback restaurant 1 --namespace restaurant-dev` visszaállította az
eredeti egy példányos állapotot. A rollout sikeres volt, és a
`http://localhost:7401/api/health` végpont ismét `{"status":"ok"}` választ adott.
