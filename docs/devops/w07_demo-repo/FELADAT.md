# Órai feladat – két kicsi deklaráció, látható következmények

A Python API és a labor-infrastruktúra készen van. Kizárólag az alábbi két fájlt kell elkészíteni. A kész csomagban ezek már rendelkezésre állnak; a start csomagból hiányoznak.

## 1. `chart/templates/workload.yaml`

Egy Deploymentet és Service-t hozz létre ugyanazzal a Helm release-névvel. Elvárások:

- A Deployment a `replicaCount`, `image.repository`, `image.tag`, `image.pullPolicy` és `message` chartértékekből dolgozik. A `MESSAGE` környezeti változó mutatja a célkörnyezetet.
- A konténer a 8080-as porton figyel. Neve `api`, portjának neve `http`. A Service 8080-as portja erre a névre céloz; selector és Pod-label egyezik.
- Readiness: `/readyz`, liveness: `/livez`. A readiness két másodpercenként, a liveness öt másodpercenként ellenőriz.
- RollingUpdate: `maxSurge: 1`, `maxUnavailable: 0`, `progressDeadlineSeconds: 60`, `revisionHistoryLimit: 3`. A hibás új példány mellett a régi kiszolgáló maradjon elérhető.
- A Pod nem root (UID 10001), seccomp RuntimeDefault. A konténer rootfájlrendszere csak olvasható, nincs privilege escalation, minden capability eldobva.
- Kérés: CPU 10m, memória 24Mi; limit: CPU 200m, memória 64Mi.
- A chartot mindkét környezetre linteld, rendereld és ellenőrizd. Az üres chart lintje is lehet sikeres: a saját teszt azt is ellenőrzi, hogy tényleges workload keletkezik.

## 2. `argocd/applications.yaml`

Két Application: `api-staging`, majd `api-production-like`, az `argocd` namespace-ben. Mindkettő:

- Project: `week08`; forrás: `git://git.gitops-system.svc.cluster.local/course.git`.
- Git-revízió: `main`; útvonal: `chart`; Helm release-név: `api`.
- Az értékfájl a charton belül `values-staging.yaml`, illetve `values-production-like.yaml`.
- Cél: `https://kubernetes.default.svc`, a megfelelő `staging`, illetve `production-like` namespace.
- Induláskor nincs automatikus sync. Előbb megfigyeljük az eltérést, aztán az oktató kézzel kezdeményez syncet. A namespace-eket és az AppProjectet a bootstrap már létrehozza.

## Ellenőrzés

```bash
python3 -m unittest discover -s tests -v
helm lint chart -f chart/values-staging.yaml
helm template api chart -n staging -f chart/values-staging.yaml
```

A tesztek kezdetben a hiányzó célfájlok miatt pirosak. Ne lazítsd a teszteket, és ne módosítsd az alkalmazást a feladat megkerülésére. Az élő működés további bizonyítékait az oktatói lépések adják.
