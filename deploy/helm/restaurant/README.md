# Restaurant Helm chart

Ez a chart a Kubernetes alkalmazási erőforrásait és a `dev`, `test`, `prod`
környezeti értékeket foglalja közös sablonba. A runtime Secretet és a GHCR
pull Secretet nem a chart tárolja; ezeket a telepítési környezetnek kell
biztonságosan létrehoznia.

A test és prod release image-tagjeit, valamint a renderelt Kubernetes
`app.kubernetes.io/version` címkét a gyökérbeli `VERSION` alapján a
`start.ps1`, `start.sh` és a CI állítja be. Emiatt új release-nél nem kell a
`values.test.yaml` és `values.prod.yaml` fájlokat kézzel szinkronizálni.
Devben a lokális `dev` image-tag változatlan marad. A `Chart.yaml`
`appVersion` mezője chart-metaadatként fallback érték; a telepített release
verzióját a `VERSION` adja.

A `test` és `prod` values-fájlokban a frontend- és backend-image digestje is
rögzített. A chart digest esetén `repository@sha256:...` formátumot renderel,
így a mozgó image-tag nem az egyetlen kiadási azonosító. A `latest` tag
használatát a values-séma és a CI renderelési ellenőrzése kizárja.

Renderelési ellenőrzés:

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

Az első szakasz után a gyökérszintű indítók ezt a chartot használják Helm
release-ként. A runtime Secretet és a GHCR pull Secretet az indító hozza létre
a release telepítése előtt.

A korábbi Kustomize-alapú telepítési útvonalat a Helm váltotta fel; az aktív
telepítési forrás kizárólag ez a chart.

A gyökérszintű indítók meglévő runtime Secretnél nem generálnak új MongoDB-
jelszót. Így a megőrzött PVC és a hitelesítés újraindítás után összhangban
marad.

## Helyi megfigyelhetőség

A `values.dev.yaml` bekapcsolja a helyi Prometheus/Grafana stack-et és a
namespace-re korlátozott kube-state-metrics példányt. A test és prod
values-fájlok az alapértelmezett `observability.enabled: false` értéket
használják. A Prometheus, Grafana, kube-state-metrics és backend-metrikák
szolgáltatásai `ClusterIP` típusúak; egyik sem kap NodePortot. A dashboard
csak helyi port-forwarddal érhető el. A kube-state-metrics ServiceAccountja
csak a saját namespace Pod és Deployment objektumaira kap `list`/`watch`
jogot; a dashboard a frontend readiness-t és a frontend/backend kívánt,
illetve elérhető példányszámát mutatja.

A repository gyökeréből a dev klaszter indításával együtt is elindíthatók a
port-forwardok:

```powershell
.\start.ps1 --dev --metrics
```

Git Bashből használd a `./start.sh --dev --metrics` parancsot. A
port-forwardok a háttérben futnak; a `stop` és a `cleanup` (`--dev`) leállítja
őket (PID-fájl és naplók: `tmp/`). Mindhárom továbbítás a `127.0.0.1` címre köt.

Ha a klasztert csak `--dev` kapcsolóval indítottad, külön is elindíthatók:

```powershell
kubectl -n restaurant-dev port-forward service/restaurant-grafana 3000:3000
```

Ezután a `http://127.0.0.1:3000` címen megjelenik az előre konfigurált,
csak olvasó jogosultságú dashboard. A Prometheus felület külön továbbítható:

```powershell
kubectl -n restaurant-dev port-forward service/restaurant-prometheus 9090:9090
```

A backend Prometheus-metrikái a podon belüli 9464-es porton érhetők el;
ezeket a `restaurant-backend-metrics` belső Service teszi elérhetővé. A
nyers végpont külön is továbbítható a `kubectl -n restaurant-dev
port-forward service/restaurant-backend-metrics 9464:9464` paranccsal. A
Prometheus 15 napos megőrzésű, 1 GiB-os PVC-t használ. Az idősorok így
Prometheus-pod újraindítása és Helm-frissítés után is megmaradnak. A PVC-t a
Helm release törlése vagy a `cleanup` eltávolítja, és ez a helyi tároló nem
helyettesít biztonsági mentést vagy külső monitoringot. A Prometheus
Deployment `Recreate` stratégiája biztosítja, hogy az új pod csak az előző
leállása után csatlakozzon az egyíróként használt TSDB-kötethez.
