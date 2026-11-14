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
| `docker-compose.yml` | A helyi MongoDB-, backend- és frontend-szolgáltatás összeállítása |
| `.env.example` | Helyi Compose-futtatáshoz használható konfigurációs minta |

A `client/` és `server/` saját `package.json` és lockfile fájlt tartalmaz.
Ezek a részprojektek közvetlen függőségeit és telepítési bemeneteit rögzítik.

## Helyi szolgáltatás-architektúra

```mermaid
flowchart LR
    Browser[Host böngésző] -->|localhost:7400| Frontend[Angular frontend]
    Browser -->|localhost:3000| Backend[Express backend]
    Frontend -->|backend elérés| Backend
    Backend -->|mongo:27017| Mongo[(MongoDB)]
    Backend --> Uploads[server/uploads volume]
```

### Szolgáltatások és elérések

| Szolgáltatás | Image vagy build | Host-oldali elérés | Belső kapcsolat | Állapotellenőrzés |
|---|---|---|---|---|
| `mongo` | `mongo:8.0.17` | `127.0.0.1:27017` | `mongo:27017` | `mongosh` ping az admin adatbázison |
| `backend` | `./server/Dockerfile` | `localhost:3000` | MongoDB: `mongo:27017` | `GET /api/health` |
| `frontend` | `./client/Dockerfile.dev` | `localhost:7400` | API: a kliens konfigurációja szerint | HTTP `200` válasz |

Az indítási függőségi sorrendet a Compose a healthcheckekkel együtt kezeli:

```text
mongo healthy -> backend healthy -> frontend started
```

A MongoDB adatai a `mongo_data` named volume-ban maradnak meg a konténerek
újraindítása után. A backend feltöltései a
`./server/uploads:/usr/src/app/uploads` bind mounton keresztül maradnak a
host fájlrendszerén.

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

A [client/Dockerfile.dev](../../../client/Dockerfile.dev):

- `node:24-alpine` image-re épül;
- a frontend `package.json` és lockfile fájljai alapján futtat `npm ci`
  telepítést;
- a forrást az `/app` munkakönyvtárba másolja;
- az Angular fejlesztői szervert a 7400-as porton indítja.

A [client/package.json](../../../client/package.json) az Angular build- és
tesztscripteket, valamint az `npm@11.9.0` csomagkezelő-elvárást rögzíti.

A [client/Dockerfile](../../../client/Dockerfile) külön, többfázisú production
image-et készít Angular builddel és nginx kiszolgálással. A jelenlegi
Compose-futtatás a fejlesztői [client/Dockerfile.dev](../../../client/Dockerfile.dev)
fájlt használja, ezért a production Dockerfile nem része ennek a helyi
indítási útvonalnak.

Mindkét Dockerfile a lockfile jelenlétére épít, ezért új függőség telepítése
után a megfelelő lockfile-t is frissíteni kell.

## Helyi konfiguráció

A helyi konfiguráció létrehozása:

```powershell
Copy-Item .env.example .env
```

A Compose a konfigurációból többek között a következőket használja:

- MongoDB-felhasználó, jelszó és adatbázis;
- backend port és futási mód;
- MongoDB-kapcsolati URI;
- frontend eredet;
- token-élettartamok és rate-limit értékek;
- seedfelhasználók fejlesztői adatai.

A mintafájlban szereplő értékek a helyi fejlesztési környezethez tartoznak.
Az aktuális helyi konfiguráció ellenőrzésére a Compose konfigurációs
ellenőrzése használható:

```powershell
docker compose config --quiet
```

## Reprodukálható helyi futtatás

### Előfeltételek

- Docker Desktop vagy Docker Engine;
- a `docker compose` parancsot biztosító Compose plugin;
- működő internetkapcsolat az alap image-ek első letöltéséhez;
- szabad host oldali 27017, 3000 és 7400 port;
- a repository gyökérkönyvtára legyen az aktuális munkakönyvtár.

### Indítás

```powershell
Copy-Item .env.example .env
docker compose config --quiet
docker compose up --build -d
docker compose ps
```

A `docker compose up --build -d` újraépíti a frontend- és backend-image-et,
majd elindítja a MongoDB-t, a backendet és a frontendet. A `docker compose ps`
parancsban a MongoDB és a backend healthcheckjeinek `healthy` állapotát kell
ellenőrizni. A parancs sikeres visszatérése önmagában még nem jelenti azt,
hogy minden szolgáltatás már HTTP-kérések fogadására kész.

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
curl.exe --fail --silent --show-error http://localhost:3000/api/health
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
docker compose logs --no-color --tail=100 backend mongo frontend
docker compose ps
```

Hibakereséskor először a szolgáltatások állapotát, a healthchecket, a portok
elérhetőségét, majd a szolgáltatási naplókat kell ellenőrizni. A 200-as
frontend-válasz önmagában nem bizonyítja az API vagy a MongoDB teljes
üzemképességét; ehhez a backend healthcheckje és a Compose állapota is
szükséges.

### Leállítás és helyi adatok törlése

```powershell
docker compose down
```

Ez leállítja és törli a Compose-konténereket, de a `mongo_data` volume-ot
meghagyja.

Teljesen tiszta lokális adatállapothoz:

```powershell
docker compose down -v
```

Ez a MongoDB helyi adatait is törli, ezért csak szándékos újraindításkor
használható. A `server/uploads/` könyvtár bind mountként kezelt tartalma
külön, a host fájlrendszerén marad.

## Dokumentált ellenőrzési bizonyíték

2026. november 11-én az aktuális checkoutban az alábbi ellenőrzések sikeresek
voltak:

| Ellenőrzés | Eredmény |
|---|---|
| `docker compose config --quiet` | sikeres |
| `docker compose up --build -d` | frontend- és backend-image sikeresen felépült, a szolgáltatások elindultak |
| `docker compose down` majd `docker compose up -d` | a környezet leállt, majd a MongoDB volume törlése nélkül újraindult |
| tiszta checkoutból `docker compose up --build -d` | a konfiguráció, build, indítás, healthcheck és leállítás sikeres |
| `docker compose ps` | MongoDB és backend `healthy`, frontend fut |
| `curl.exe http://localhost:3000/api/health` | `{"status":"ok","env":"development"}` |
| `curl.exe --head http://localhost:7400` | `HTTP/1.1 200 OK` |
| Backend image | `restaurant-backend:latest`, Linux/amd64, az ellenőrzéskor `2f8ef499d8e1` image ID |
| Frontend image | `restaurant-frontend:latest`, Linux/amd64, az ellenőrzéskor `232065b9bc3f` image ID |
| MongoDB image | `mongo:8.0.17`, Linux/amd64 |

Az ellenőrzés két lépésben történt: a jelenlegi checkoutban külön build- és
életciklus-ellenőrzéssel, majd a Git `HEAD` állapotából létrehozott tiszta
checkoutban önálló Compose-builddel és HTTP-ellenőrzéssel. A tiszta checkout
ideiglenes könyvtárát a próba után eltávolítottuk; az aktuális környezetet
visszaállítottuk.

## Kapcsolat a tananyaggal

A dokumentáció a [2. gyakorlat – Docker és Docker Compose](../../devops/w02_demo-repo/02-docker-es-docker-compose.md)
fogalmait alkalmazza a projekt saját többkomponensű rendszerére: build,
futtatás, szolgáltatásfüggőség, megőrzött adat és ellenőrizhető bizonyíték.

A [3. gyakorlat – Hálózatok DevOps szemmel](../../devops/w03_demo-repo/03-halzatok-devops-szemmel.md)
alapján különválasztja a host oldali portot, a Compose szolgáltatásnevet, a
belső portot és a HTTP-útvonalat. A heti tananyagfájlokat nem módosítja és nem
emeli be az alkalmazás runtime- vagy buildforrásai közé.
