# Kubernetes prod-környezet

Ez a környezet a jóváhagyott kiadás futtatására szolgál. A `dev` és `test`
környezettől külön namespace-t, konfigurációt, MongoDB-adatot, PVC-ket és
Secret-eket használ.

## Image-ek és kiadási azonosítás

A kezdeti overlay a jelenlegi kiadás tagjából indul:

- `ghcr.io/ocztoskaroly/restaurant-backend:v1.0.1`;
- `ghcr.io/ocztoskaroly/restaurant-frontend:v1.0.1`.

Éles promóció előtt a release-manifestből származó GHCR digestre kell cserélni
mindkét image-hivatkozást. A prod-telepítés nem építhet új image-et, és nem
használhatja a lokális `:dev` image-eket. A digestek végleges bekötése a
release-artifact és Helm/GitOps integráció feladata.

A `restaurant-prod` namespace-ben külön `ghcr-pull-secret` és
`restaurant-runtime-secrets` szükséges. Valódi credential vagy runtime titok
nem kerülhet Gitbe, manifestbe vagy release-artifactba.

## Renderelés és telepítés

Indítás a kiválasztott prod-klaszter kubectl contextében, a repository
gyökeréből:

```powershell
.\start.ps1
```

Git Bashből:

```bash
./start.sh
```

A szkriptek végesek: létrehozzák a namespace-t és a lokális runtime Secretet,
opcionálisan a `GHCR_USERNAME` és `GHCR_TOKEN` környezeti változókból a
`ghcr-pull-secret`-et, telepítik az erőforrásokat és megvárják a podok Ready
állapotát. Privát GHCR esetén mindkét változót be kell állítani.

Takarítás:

```powershell
.\cleanup.ps1
```

vagy:

```bash
./cleanup.sh
```

A cleanup a teljes `restaurant-prod` namespace-t törli a workloadokkal,
Secret-ekkel és PVC-kkel együtt. Prod környezetben ezt csak tudatos
jóváhagyással szabad futtatni.

Kézi renderelés és állapotellenőrzés:

```powershell
kubectl kustomize deploy\kubernetes\prod
kubectl apply -k deploy\kubernetes\prod
kubectl -n restaurant-prod get pods,svc,pvc
kubectl -n restaurant-prod rollout status statefulset/restaurant-mongo
kubectl -n restaurant-prod rollout status deployment/restaurant-backend
kubectl -n restaurant-prod rollout status deployment/restaurant-frontend
```

Az overlay a prod konfigurációt (`NODE_ENV=production`) és a prod
origin-beállítást tartalmazza. A `https://restaurant.example` értéket a
tényleges prod hostnévre kell cserélni a kiadási környezetben.
