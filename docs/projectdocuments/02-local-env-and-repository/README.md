# Reprodukálható helyi környezet és áttekinthető repository

## Rövid indoklás és összefoglalás

Az alkalmazás reprodukálható helyi futtatását Docker Compose, a lockfile-ok és
a dokumentált környezeti konfiguráció biztosítja. A MongoDB, az Express
backend és az Angular frontend rögzített portokkal, függőségekkel, volume-okkal
és healthcheckekkel indul. A repository elkülöníti az alkalmazás forrását, a
projekt dokumentációját és a tananyagot, így az új közreműködő gyorsan
megtalálja a szükséges fájlokat és parancsokat. A Compose-validálás,
image-build, healthcheck, HTTP-ellenőrzés és tiszta Git checkoutos indítás
bizonyítja a követelmény teljesítését.

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) alábbi értékelési
területét bontja ki:

> **Reprodukálható helyi környezet és áttekinthető repository – 5 pont**

A dokumentum kizárólag ehhez a területhez tartozó feladatokat kezeli. Nem
része a részletes sérülékenységvizsgálat, SBOM- és titokkezelés,
Kubernetes/Helm/GitOps, IaC, megfigyelhetőség vagy helyreállítás; ezek a
projekt követelményeinek külön értékelési területei.

## Az értékelési terület értelmezése

A követelmény akkor teljesíthető, ha egy új fejlesztő a repositoryból és a
README-ből meg tudja állapítani:

1. milyen előfeltételek szükségesek;
2. hogyan jön létre a helyi konfiguráció;
3. hogyan épül fel és indul el a három szolgáltatás;
4. mely portokon és útvonalakon ellenőrizhető a működés;
5. hogyan kezelhetők a helyi MongoDB-adatok és a feltöltések;
6. hogyan állítható le és indítható újra a környezet;
7. hol található az alkalmazás forrása, a saját dokumentáció és a tananyag.

Ez a reprodukciós útvonal a jelenlegi fejlesztési és ellenőrzési környezetet
írja le. Nem tekinti a Compose-t a későbbi telepítési célállapotnak.

## Repository-szerkezet

| Útvonal | Felelősség |
|---|---|
| `client/` | Angular kliens, oldalak, komponensek, kliensoldali szolgáltatások és frontend build |
| `server/` | Node.js/Express API, üzleti logika, Mongoose modellek, middleware-ek és szerveroldali build |
| `server/uploads/` | A futó backend lokális feltöltési könyvtára |
| `docs/projectdocuments/` | A projekt saját, értékelési területekhez kapcsolódó dokumentációja |
| `docs/devops/` | Kötelező órai tananyag és útmutató; nem runtime-, build- vagy deploy-forrás |
| `docs/archiv/` | Korábbi projekt- és történeti dokumentáció |
| `deploy/helm/` | A dev/test/prod aktív Kubernetes-telepítés közös Helm chartja |
| `deploy/kubernetes/dev/kind-config.yaml` | A helyi kind klaszter porttovábbítási konfigurációja |
| `start.ps1`, `start.sh` | A kiválasztott Kubernetes-környezet indítása |
| `stop.ps1`, `stop.sh` | A workloadok ideiglenes leállítása |
| `cleanup.ps1`, `cleanup.sh` | A kiválasztott Kubernetes-környezet felszámolása |

A `client/` és `server/` saját `package.json` és lockfile fájlt tartalmaz.
Ezek a részprojektek közvetlen függőségeit és telepítési bemeneteit rögzítik.

## Helyi szolgáltatás-architektúra

```mermaid
flowchart LR
    Browser[Host böngésző] -->|localhost:7400| Frontend[Angular frontend]
    Frontend -->|backend elérés| Backend
    Backend[Express backend] -->|restaurant-mongo:27017| Mongo[(MongoDB)]
    Backend --> Uploads[server/uploads volume]
```

### Szolgáltatások és elérések

| Szolgáltatás | Image vagy build | Host-oldali elérés | Belső kapcsolat | Állapotellenőrzés |
|---|---|---|---|---|
| MongoDB StatefulSet | `mongo:8.0.17` | belső Service | `restaurant-mongo:27017` | `mongosh` ping az admin adatbázison |
| Backend Deployment | `server/Dockerfile.production` | `localhost:7401` health | MongoDB: `restaurant-mongo:27017` | `GET /api/health` |
| Frontend Deployment | `client/Dockerfile` | `localhost:7400` | same-origin `/api` és `/uploads` | HTTP `200` válasz |

Az indítási függőségi sorrendet a Kubernetes init container és a probe-ok
kezelik:

```text
mongo healthy -> backend healthy -> frontend started
```

A MongoDB adatai és a backend feltöltései külön Kubernetes PVC-ben maradnak
meg a podok újraindítása után.

## Build és függőségek

### Backend

A [server/Dockerfile](../../../server/Dockerfile):

- `node:24-alpine` image-re épül;
- a `package.json` és `package-lock.json` fájlokat külön másolja;
- `npm ci` paranccsal telepít;
- a `tzdata` csomagot hozzáadja a konfigurált időzóna kezeléséhez;
- ezt követően másolja az alkalmazás forrását;
- a backend a 3000-es konténerporton figyel.

A [server/package.json](../../../server/package.json) legalább Node.js 24-et
ír elő. A backend lockfile-ja a függőségek feloldott változatait rögzíti.

### Frontend

A [client/package.json](../../../client/package.json) az Angular build- és
tesztscripteket, valamint az `npm@11.9.0` csomagkezelő-elvárást rögzíti.

A [client/Dockerfile](../../../client/Dockerfile) többfázisú production image-et
készít Angular builddel és nginx kiszolgálással; ezt használja a Kubernetes
dev-környezet is.

Mindkét Dockerfile a lockfile jelenlétére épít, ezért új függőség telepítése
után a megfelelő lockfile-t is frissíteni kell.

## Helyi konfiguráció

A Kubernetes-konfigurációból többek között a következőket használja:

- MongoDB-felhasználó, jelszó és adatbázis;
- backend port és futási mód;
- MongoDB-kapcsolati URI;
- frontend eredet;
- token-élettartamok és rate-limit értékek;
- seedfelhasználók fejlesztői adatai.

A nem titkos konfiguráció ConfigMapben, a runtime titkok Secretben vannak.
Titkot nem szabad repositoryba írni.

## Reprodukálható helyi futtatás

### Előfeltételek

- Docker Desktop/Docker Engine 24.0.0 vagy újabb;
- kind 0.20.0 vagy újabb;
- kubectl 1.28.0 vagy újabb;
- Helm 3.14.0 vagy újabb;
- Git Bash használatakor Bash 5.0 vagy újabb és OpenSSL 3.0 vagy újabb;
- működő internetkapcsolat az alap image-ek első letöltéséhez;
- szabad host oldali 7400 és 7401 port;
- a repository gyökérkönyvtára legyen az aktuális munkakönyvtár.

A `start.ps1` és a `start.sh` indítás előtt automatikusan ellenőrzi a Docker,
kind, kubectl és Helm meglétét, valamint a minimumverziókat. A Bash-indító
ezen felül a Bash 5.0 és az OpenSSL 3.0 minimumverzióját is ellenőrzi. A
PowerShell-indító nem igényel OpenSSL-t; az csak a Bash-indító
titokgenerálásához szükséges. A jelenlegi PowerShell-környezetben ellenőrzött
verziók: Docker 29.10.1, kind 0.33.0, kubectl 1.36.1 és Helm 4.3.2; Bashből
5.3.9 volt elérhető.

### Indítás

```powershell
.\start.ps1 --dev
```

A `start.ps1 --dev` létrehozza vagy ellenőrzi a kind klasztert, felépíti és
betölti a lokális image-eket, majd megvárja a MongoDB, backend és frontend podok
Ready állapotát.

### Működés ellenőrzése

Az ellenőrzéseket csak az indítás után végezd el. Először várd meg, hogy a
MongoDB és a backend állapota `healthy` legyen, a frontend pedig fusson. A
frontendhez nincs Compose healthcheck, ezért a `Started` állapot önmagában
nem igazolja, hogy az Angular fejlesztői szerver már válaszol. A frontend
HTTP-ellenőrzését csak az indulás befejezése után futtasd; ha túl korán fut,
átmeneti kapcsolódási hiba vagy üres válasz jelenhet meg, ilyenkor várj, majd
ismételd meg az ellenőrzést.

Backend healthcheck:

```powershell
curl.exe --fail --silent --show-error http://localhost:7400/api/health
```

Elvárt válasz:

```json
{"status":"ok","env":"development"}
```

Frontend HTTP-ellenőrzés:

```powershell
curl.exe --fail --silent --show-error --head http://localhost:7400
```

Elvárt eredmény a `200 OK` HTTP-válasz.

### Naplók és hibakeresés

```powershell
kubectl -n restaurant-dev get pods,svc,pvc
kubectl -n restaurant-dev logs deployment/restaurant-backend --tail=100
kubectl -n restaurant-dev logs statefulset/restaurant-mongo --tail=100
```

Hibakereséskor először a podok állapotát, a probe-okat, a portok elérhetőségét,
majd a podnaplókat kell ellenőrizni. A 200-as frontend-válasz önmagában nem
bizonyítja az API vagy a MongoDB teljes üzemképességét; ehhez a backend
healthcheckje és a Kubernetes állapota is szükséges.

### Leállítás és helyi adatok törlése

```powershell
.\stop.ps1 --dev
```

Ez a workloadokat állítja le, de a namespace-t és a PVC-ket meghagyja.
Teljes környezet- és adat-törléshez:

```powershell
.\cleanup.ps1 --dev
```

## Dokumentált ellenőrzési bizonyíték

2026. november 11-én az aktuális checkoutban az alábbi ellenőrzések sikeresek
voltak:

| Ellenőrzés | Eredmény |
|---|---|
| `.\start.ps1 --dev` | kind klaszter, image-ek, podok és PVC-k sikeresen létrejöttek |
| `.\stop.ps1 --dev` majd `.\start.ps1 --dev` | a workloadok leálltak, majd PVC-törlés nélkül újraindultak |
| tiszta dev-klaszterből `.\start.ps1 --dev` | konfiguráció, build, indítás, probe és HTTP-ellenőrzés sikeres |
| `kubectl -n restaurant-dev get pods` | MongoDB, backend és frontend `1/1 Ready` |
| `curl.exe http://localhost:7400/api/health` | `{"status":"ok","env":"development"}` |
| `curl.exe --head http://localhost:7400` | `HTTP/1.1 200 OK` |
| Backend image | `restaurant-backend:dev`, kind node-ba betöltve |
| Frontend image | `restaurant-frontend:dev`, kind node-ba betöltve |
| MongoDB image | `mongo:8.0.17`, Linux/amd64 |

Az ellenőrzés tiszta kind-klaszter létrehozásával, lokális image-builddel,
Kubernetes-erőforrások alkalmazásával és HTTP-ellenőrzéssel történt.

## Kapcsolat a tananyaggal

A dokumentáció a [2. gyakorlat – Docker és Docker Compose](../../devops/w02_demo-repo/02-docker-es-docker-compose.md)
fogalmait alkalmazza a projekt saját többkomponensű rendszerére: build,
futtatás, szolgáltatásfüggőség, megőrzött adat és ellenőrizhető bizonyíték.

A [3. gyakorlat – Hálózatok DevOps szemmel](../../devops/w03_demo-repo/03-halzatok-devops-szemmel.md)
alapján különválasztja a host oldali portot, a Compose szolgáltatásnevet, a
belső portot és a HTTP-útvonalat. A heti tananyagfájlokat nem módosítja és nem
emeli be az alkalmazás runtime- vagy buildforrásai közé.
