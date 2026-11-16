# Kubernetes test-környezet

Ez a környezet a release-jelölt image-ek és a smoke-/rendszertesztek
ellenőrzésére szolgál. A dev-környezettől külön namespace-t, konfigurációt,
MongoDB-adatot, PVC-ket és Secret-eket használ.

## Image-ek

A konfiguráció a gyökérbeli `VERSION` értékével megegyező `v1.0.1`
release-tagelt GHCR-image-eket használja:

- `ghcr.io/ocztoskaroly/restaurant-backend:v1.0.1`;
- `ghcr.io/ocztoskaroly/restaurant-frontend:v1.0.1`.

A privát GHCR-csomagokhoz a `ghcr-pull-secret` Secretet a klaszterben, a
`restaurant-test` namespace-ben kell létrehozni. A runtime Secret neve:
`restaurant-runtime-secrets`. Egyik Secret értéke sem kerülhet Gitbe.

## Indítás és takarítás

A kiválasztott kubectl contextben, a repository gyökeréből:

```powershell
.\start.ps1 --test
```

Git Bashből:

```bash
./start.sh --test
```

A szkriptek végesek: létrehozzák a namespace-t és a lokális runtime Secretet,
opcionálisan a `GHCR_USERNAME` és `GHCR_TOKEN` környezeti változókból a
`ghcr-pull-secret`-et, telepítik az erőforrásokat és megvárják a podok Ready
állapotát. Privát GHCR esetén mindkét változót be kell állítani.

Takarítás:

```powershell
.\cleanup.ps1 --test
```

vagy:

```bash
./cleanup.sh --test
```

A cleanup a teljes `restaurant-test` namespace-t törli a workloadokkal,
Secret-ekkel és PVC-kkel együtt.

## Kézi renderelés és állapotellenőrzés

```powershell
kubectl kustomize deploy\kubernetes\test
kubectl apply -k deploy\kubernetes\test
kubectl -n restaurant-test get pods,svc,pvc
kubectl -n restaurant-test rollout status statefulset/restaurant-mongo
kubectl -n restaurant-test rollout status deployment/restaurant-backend
kubectl -n restaurant-test rollout status deployment/restaurant-frontend
```

A tényleges test-klaszter és a smoke-teszt végpontja környezetfüggő; ez a
környezet nem használja a lokális `:dev` image-eket.
