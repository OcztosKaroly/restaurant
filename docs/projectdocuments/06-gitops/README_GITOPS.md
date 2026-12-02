# CD/GitOps: kívánt állapot és kiadáskezelés

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) alábbi területéhez
kapcsolódik:

> **CD/GitOps: Gitben tárolt kívánt állapot és automatizált kiadáskezelés –
> 5 pont**

A dokumentum a jelenlegi repository-állapotot, a bizonyítékokat és a még
hiányzó teljes CD-lépéseket rögzíti. A Kubernetes-alapot és az általános
Helm-üzemeltetést a [05-kubernetes](../05-kubernetes/) dokumentáció részletezi.

## Mit jelent itt a GitOps?

A telepítendő alkalmazás kívánt állapota Gitben van. A Kubernetes-erőforrások
közös Helm chartból, környezetenkénti values-fájlokból és az Argo CD
Application-konfigurációjából állnak. Az Argo CD a Gitben lévő állapotot
összeveti a klaszter tényleges állapotával, és a deklarált policy szerint
szinkronizál.

Ez különválasztja a kiadás előállítását a kiadás futtatásától:

1. a CI elkészíti, ellenőrzi és GHCR-be publikálja az immutable release-image-et;
2. a kiadás azonosítója és image-digestje visszakereshető release-bizonyítékban;
3. az Argo CD a Gitben tárolt telepítési állapotot alkalmazza;
4. drift vagy hibás változás esetén a Gitben történő javítás/revert a
   helyreállítás alapja.

## Meglévő Gitben tárolt kívánt állapot

Az aktív telepítési forrás a
[`deploy/helm/restaurant/`](../../../deploy/helm/restaurant/) chart. A
`values.dev.yaml`, `values.test.yaml` és `values.prod.yaml` elkülöníti a
környezeteket; a test és prod alkalmazási image-ei digesttel vannak rögzítve.
Runtime- és registry-titkok nem kerülnek a repositoryba.

A jelenlegi Argo CD Application a
[`restaurant-dev.yaml`](../../../deploy/gitops/argocd/restaurant-dev.yaml):

- a repository `dev` ágát figyeli;
- a `deploy/helm/restaurant` chartot és a `values.dev.yaml` fájlt használja;
- a `restaurant-dev` namespace-be telepít;
- `automated` syncet használ;
- `selfHeal: true` és `prune: true` beállítással kezeli a driftet és a
  Gitből törölt erőforrásokat;
- `CreateNamespace=true` sync-opcióval deklarálja a cél namespace létrehozását.

Az Argo CD telepítését a rögzített verziójú
[`install.ps1`](../../../deploy/gitops/argocd/install.ps1) és
[`install.sh`](../../../deploy/gitops/argocd/install.sh) végzi. A gyökérszintű
dev indítók az Argo CD readiness állapotát ellenőrzik, a privát repositoryhoz
szükséges token pedig csak a helyi Argo CD Secretbe kerülhet.

## Automatizált kiadási lánc

A `.github/workflows/ci.yml` jelenlegi lánca a következő ellenőrzési pontokat
adja:

- Helm lint és mindhárom környezet renderelése;
- release-candidate image-ek előállítása;
- security gate és SBOM készítése;
- az ellenőrzött, változatlan image-ek GHCR-be publikálása;
- a publikált image-ek pontos registry-digest szerinti újraellenőrzése;
- tartós GitHub Release manifest, gate-eredmény, SBOM és checksum létrehozása.

Ez biztosítja, hogy a telepítéshez használható image azonosítható és
reprodukálható legyen. A `VERSION`, a Git/GitHub Release, a Helm-revízió és az
image-digest külön azonosítók; egyik sem helyettesíti a másikat.

## Ellenőrzött bizonyítékok

A GitOps- és kiadáskezelési állapothoz jelenleg a következő bizonyítékok
állnak rendelkezésre:

- Argo CD `Synced` és `Healthy` állapot helyi kind klaszterben;
- kontrollált replica-drift utáni self-heal;
- prune-ellenőrzés és a Secret/PVC-védelem;
- Helm-verzióváltás és rollback;
- hibás kiadás utáni GitOps/Git revert alapú helyreállítás;
- test és helyi prod ugyanahhoz az ellenőrzött frontend/backend
  image-digesthez kötve;
- CI-ban megőrzött renderelt manifest, klaszterállapot és imageID;
- a részletes végrehajtási eredmények a
  [`README_KUBERNETES.md`](../05-kubernetes/README_KUBERNETES.md) és a
  [`TODO.md`](../../../TODO.md) megfelelő részeiben találhatók.

Ezek lokális kind- és CI-bizonyítékok. Nem bizonyítanak többgépes, felhős
management-klasztert vagy magas rendelkezésre állású éles Argo CD-rendszert.

## Megvalósított promóciós blokk

A release-publikálás után a
[`ci.yml`](../../../.github/workflows/ci.yml) `gitops-test-promotion` jobja
letölti a GitHub Release tartós manifestjét, és abból ellenőrzi a
frontend- és backend-image pontos digestjét. Újrabuildelés és tagből történő
következtetés nélkül frissíti a `values.test.yaml` fájlt, majd PR-t nyit a
`dev` GitOps-ágra. A PR merge-je után a
[`restaurant-test.yaml`](../../../deploy/gitops/argocd/restaurant-test.yaml)
Argo CD Application automatikusan szinkronizálja a test kívánt állapotát.

A prod-promóció a
[`gitops-promotion.yml`](../../../.github/workflows/gitops-promotion.yml)
workflow kézi `workflow_dispatch` indításával történik. A workflow a
publikált release manifestből frissíti a `values.prod.yaml` fájlt és PR-t
nyit. A kézi workflow-indítás az egyszemélyes projektben az operátori
promóciós döntés; a PR és a Git history adja az auditálható nyomot. A prod
kívánt állapotát a
[`restaurant-prod.yaml`](../../../deploy/gitops/argocd/restaurant-prod.yaml)
Application kezeli. Így a test → prod útvonal auditálható PR- és
promóciós nyomot hagy, miközben mindkét környezet ugyanazt a már ellenőrzött
digestet használja. Ehhez nem szükséges külön GitHub Environment vagy külső
reviewer.

Az image-digest módosítást a
[`update-gitops-values.mjs`](../../../scripts/update-gitops-values.mjs) végzi.
Az eszköz pontosan egy backend- és egy frontend-tag/digest párt vár, és hibával
leáll, ha a manifest formátuma vagy a cél values-fájl szerkezete eltér.

Ez a blokk a GitOps-kívánt állapotot, az immutable release-ből történő
explicit promóciót és az Argo CD általi alkalmazást kapcsolja össze. Rollback
esetén a promóciós PR Git-revertje vagy az előző digestet visszaállító új PR
ugyanazon az Argo CD-útvonalon halad végig.

## Helyi GitOps-ellenőrzés

A helyi `kind-restaurant-dev` klaszterben 2026. december 2-án a repositoryban
deklarált mindhárom Argo CD Application alkalmazva és ellenőrizve lett:

| Application | Sync | Health | Namespace |
|---|---|---|---|
| `restaurant-dev` | `Synced` | `Healthy` | `restaurant-dev` |
| `restaurant-test` | `Synced` | `Healthy` | `restaurant-test` |
| `restaurant-prod` | `Synced` | `Healthy` | `restaurant-prod` |

A test és prod alkalmazási Deploymentek az ellenőrzött release image-eit
futtatták:

- backend:
  `ghcr.io/ocztoskaroly/restaurant-backend@sha256:48b32bddbd82a5460e206f136122ed9d0f54490a5830e5fae118371d6579d162`;
- frontend:
  `ghcr.io/ocztoskaroly/restaurant-frontend@sha256:585f27d959c8713cf83279928988cba49bd8b5290028798ee4c4d01ffe8aac1c`.

A közvetlen backend health-ellenőrzés `kubectl port-forward` útvonalon sikeres
volt:

- test: `{"status":"ok","env":"test"}`;
- prod: `{"status":"ok","env":"production"}`.

A `restaurant-test` backend Deploymenten kontrollált driftet idéztem elő
kézi `replicas=2` skálázással. Az Argo CD `selfHeal` ezt visszaállította a
Gitben deklarált `replicas=1` állapotra, és az Application továbbra is
`Synced/Healthy` maradt.

Ez a bizonyíték helyi, egynode-os kind-klaszterre vonatkozik. A test/prod
NodePortok ebben a klaszterpéldányban nem voltak host-portokra kivezetve, ezért
a health-ellenőrzés célzott, lokális port-forwarddal történt; ez nem felhős
vagy többgépes production-bizonyíték.

## Kapcsolódó tananyag és ellenőrzés

A megoldás a
[7. gyakorlat – Kubernetes kiadáskezelés](../../devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)
GitOps, driftkezelés, release-azonosítás és rollback fogalmait alkalmazza.

Hasznos helyi ellenőrzések:

```powershell
helm lint .\deploy\helm\restaurant
helm template restaurant .\deploy\helm\restaurant `
  --namespace restaurant-dev `
  --values .\deploy\helm\restaurant\values.dev.yaml
kubectl -n argocd get application restaurant-dev
kubectl -n argocd describe application restaurant-dev
```
