# Kubernetes-migráció

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) alábbi területéhez
kapcsolódik:

> **Deklaratív telepítés, elkülönített környezetek, verzióváltás és
> visszaállítás – 9 pont**

A dokumentum a Docker Compose-alapú helyi futtatás Kubernetesre történő
átállását és az ehhez kapcsolódó bizonyítékokat vezeti. A meglévő alkalmazási
komponensek dev környezetben már Kubernetesben futnak; a dokumentum végén
külön szerepelnek a migráció lezárása utáni, hozzáadott kiadáskezelési
feladatok.

## Kiinduló Compose-környezet

A Docker Compose megőrzött, korábbi helyi útvonal és összehasonlítási alap.
Az aktív helyi Kubernetes-útvonalat a gyökérbeli `start`/`stop`/`cleanup`
szkriptek adják. A korábbi fájlok a
[`docs/archiv/programrendszerek-fejlesztese/`](../../archiv/programrendszerek-fejlesztese/)
könyvtárban, `.archived` kiterjesztéssel vannak megőrizve.

A Compose-környezet fő komponensei:

- frontend;
- backend;
- MongoDB;
- backend-feltöltésekhez használt tartós könyvtár;
- hálózati és környezeti változókon alapuló szolgáltatáskapcsolatok.

A Kubernetes-manifestek célja ugyanezen használhatóság biztosítása, nem pedig
a Compose-definíció változtatás nélküli automatikus átvétele.

## Migrációs stratégia

Az átállás lépései:

1. A Compose szolgáltatásainak, portjainak, volume-jainak,
   healthcheckjeinek és konfigurációinak felmérése.
2. A végleges Kubernetes-erőforrások kézi kialakítása, majd Helm chartba
   szervezése és renderelése.
3. A dev-erőforrások telepítése a projekt által definiált `kind` klaszterbe.
4. Rollout-, probe-, szolgáltatás- és perzisztencia-ellenőrzés.

A végleges Kubernetes-manifestek kézi kialakításból származnak, nem automatikus
Kompose-kimenetből. Különösen ellenőrizni kellett a
`depends_on` sorrendjét, mert Kubernetesben ezt readiness- és
liveness-probe-okkal, illetve alkalmazásoldali újrapróbálkozással kell
helyettesíteni.

A `depends_on`, a healthcheckek, a portok, a tartós tárolás és a konfiguráció
kézi összevetése alapján a Kubernetes-erőforrások elkészültek és működésük
ellenőrzött.

## Elkészült dev Kubernetes-alap

A jelenlegi dev-erőforrásokat a
[deploy/helm/restaurant/](../../../deploy/helm/restaurant/) Helm chart kezeli.
A `kind` klaszter porttovábbítási konfigurációja a
[deploy/kubernetes/dev/kind-config.yaml](../../../deploy/kubernetes/dev/kind-config.yaml)
fájlban maradt meg:

- `restaurant-dev` namespace;
- MongoDB StatefulSet headless Service-szel és PVC-vel;
- backend Deployment, Service, ConfigMap, Secret-hivatkozások és health
  probe-ok;
- frontend Deployment és Service;
- backend uploads PVC;
- Helm values-alapú lokális image override;
- Nginx same-origin `/api/` és `/uploads/` proxy.

A helyi klaszter neve `restaurant-dev`, a kubectl context neve
`kind-restaurant-dev`. A dev-overlay a
`restaurant-backend:dev` és `restaurant-frontend:dev` image-eket használja,
ezért a helyi kipróbálás nem függ privát GHCR-hitelesítéstől.

## Ellenőrzött telepítés

A dev-környezetben a következő ellenőrzések sikeresek:

- a két lokális image betöltése a kind node-ba;
- Helm release telepítése és frissítése;
- backend, frontend és MongoDB podok Ready állapota;
- MongoDB és uploads PVC-k Bound állapota;
- backend `/api/health` végpont;
- frontend HTML-kiszolgálás;
- Angular buildből származó frontend tartalom kiszolgálása.

A dev kind-klaszter létrehozásakor a
[`kind-config.yaml`](../../../deploy/kubernetes/dev/kind-config.yaml) a
NodePortokat host-portokra továbbítja:

- frontend és böngészőből használt API: `http://localhost:7400`;
- közvetlen backend health: `http://localhost:7401/api/health`.

Ha a klaszter korábban mapping nélkül jött létre, azt a
gyökérbeli `.\cleanup.ps1 --dev` vagy `./cleanup.sh --dev` paranccsal kell
törölni, majd a `.\start.ps1 --dev` vagy `./start.sh --dev` paranccsal újra
létrehozni.

## A migráció lezárása

A Compose-ról Kubernetesre történő alkalmazási migráció és a Kustomize → Helm
átállás lezártnak tekinthető:

- a Compose szolgáltatásainak megfelelő frontend-, backend- és MongoDB-
  erőforrások elkészültek;
- a perzisztens MongoDB- és uploads-tárolás Kubernetes PVC-ket használ;
- a konfiguráció és a titkok elkülönülnek;
- a dev környezet kind klaszterben telepíthető és ellenőrzött;
- a böngészős frontend, API és feltöltött képek működnek;
- a start, stop és cleanup folyamat egységes gyökérszintű parancsokon keresztül
  használható.
- a korábban használt Kustomize-réteget a Helm váltotta fel, ezért az aktív
  forrásfájlok eltávolításra kerültek;
- a gyökérszintű indítók és a CI nem használnak aktív Kustomize-telepítési
  útvonalat.

Az üzemeltetési és kiadáskezelési hozzáadott értékeket külön a
[README_KUBERNETES.md](./README_KUBERNETES.md) dokumentálja.

