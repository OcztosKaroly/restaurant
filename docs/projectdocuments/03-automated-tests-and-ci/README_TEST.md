# Automatizált tesztek és folyamatos integráció – részletes tesztdokumentáció

## Rövid indoklás és összefoglalás

Az étteremfoglalási rendszer automatizált ellenőrzéseit a rendszer
kockázataihoz igazítjuk. A backend unit tesztjei a hitelesítés, a foglalási
kapacitás, a katalógus-leképezés és a korlátozó middleware-ek alkalmazási
szerződéseit ellenőrzik. A frontend unit tesztjei a munkamenet-kezelést, az
API-hibák feldolgozását, a backend-erőforrások URL-feloldását és az
alkalmazási shellt vizsgálják.

A folyamatos integráció célja nem az, hogy minden funkciót minden
teszttípussal lefedjünk. A cél az, hogy egy azonosított változtatásból
reprodukálható ellenőrzési eredmény és később kiadható artifact jöjjön létre.
Ebben a dokumentumban közös unit tesztblokkban, külön backend- és frontend-
alfejezetben szerepelnek a unit tesztek. Az integrációs és rendszereszt-
folyamatok külön rétegként vannak dokumentálva.

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) értékelési táblázatának
következő sorát bontja ki:

> **Automatizált tesztek és folyamatos integráció – 9 pont**

A 9 pont hivatalosan nincs további részpontokra bontva. Az itt szereplő
teszt- és CI-részek ezért a teljesítés igazolási területei, nem hivatalos
részpontok.

## A követelmény értelmezése

A követelmény három egymásra épülő képességet jelent:

1. **Automatizált ellenőrzés:** a rendszer fontos alkalmazási viselkedései
   ismételhető tesztekkel vizsgálhatók.
2. **Folyamatos integráció:** a változtatásokat azonosított forrásból,
   reprodukálható környezetben, automatikus build- és tesztlépésekkel
   ellenőrizzük.
3. **Értelmezhető bizonyíték:** a teszteredmény visszaköthető a forrás
   változatához, a függőségekhez és később a kiadási artifactokhoz.

Az oktatói iránymutatás alapján nem cél minden alkalmazási elemet minden
teszttípussal lefedni. A projektben a unit tesztek mellett legalább tíz,
teljes folyamatot ellenőrző rendszertesztet alakítunk ki; jelenleg 11 ilyen
folyamat készült el.

## Tesztszámolási szabály

Ebben a dokumentációban egy unit tesztnek egy tesztelt alkalmazási elem
számít. Ha ugyanahhoz a metódushoz vagy függvényhez több helyes, helytelen
vagy hibás bemenetet vizsgálunk, az továbbra is egy tesztelt elem.

Például a jelszó-ellenőrzés egyetlen tesztelt elem, amelyen belül ellenőrizzük:

- a helyes jelszó elfogadását;
- a helytelen jelszó elutasítását;
- a hibás hash-formátum elutasítását.

Ez a számolási szabály elválasztja a tesztelt alkalmazási elemek számát a
tesztfuttató által kiírt konkrét `test(...)` vagy `it(...)` blokkok számától.

## Közös unit tesztblokk

A backend- és frontend-unit tesztek külön futtatókörnyezetben, de egy közös
unit tesztstratégia részeként szerepelnek. A unit tesztek külső szolgáltatás
nélkül, mockolt vagy izolált függőségekkel futnak.

### Unit tesztek kézi futtatása

Backend unit tesztek futtatása a repository gyökeréből, a `server/` mappára
váltva:

```powershell
Set-Location .\server
npm.cmd test
```

Ez a [server/package.json](../../../server/package.json) alapján csak a
`server/test/*.test.js` fájlokat futtatja, a rendszereszteket nem.

Frontend unit tesztek futtatása a repository gyökeréből, a `client/` mappára
váltva:

```powershell
Set-Location .\client
npm.cmd ci
npm.cmd test -- --watch=false
```

A `npm.cmd` forma Windows PowerShell alatt használható az npm
execution-policy problémáinak elkerülésére.

### Backend unit tesztek

A backend tesztek a Node.js beépített `node:test` futtatóját használják. A
tesztek adatbázis nélkül, mockolt modell- és middleware-függőségekkel futnak.

| Terület | Tesztelt alkalmazási elemek | Bizonyíték |
|---|---:|---|
| Auth service | 4 | [auth.service.test.js](../../../server/test/auth.service.test.js) |
| Booking service | 3 | [booking.service.test.js](../../../server/test/booking.service.test.js) |
| Catalog mapping | 2 | [catalog-mapping.service.test.js](../../../server/test/catalog-mapping.service.test.js) |
| Korlátozó middleware-ek | 2 | [middleware.test.js](../../../server/test/middleware.test.js) |
| **Összesen** | **11** | |

A backendben lefedett alkalmazási elemek:

- jelszó-ellenőrzési szerződés;
- access session létrehozása és felhasználói DTO-leképezés;
- refresh cookie törlése proxy mögötti HTTPS esetén;
- refresh token alapján történő felhasználókeresés;
- kapacitás és szabad helyek leképezése;
- kapacitás atomikus lefoglalásának feltételei;
- óránkénti kapacitássávok tömeges upsertelése;
- dietetikai jelölések indexelése;
- ingredient–flag kapcsolatok leképezése;
- login rate limit;
- aktív foglalási limit.

A jelszóteszt nem a `bcryptjs` algoritmust próbálja újratesztelni. A hash
előállítása tesztfixture-ként szolgál; a lényegi alkalmazási állítás az, hogy a
`verifyPassword` a helyes jelszót elfogadja, a helytelent és a hibás hash-t
pedig elutasítja.

### Frontend unit tesztek

A frontend tesztek Angular unit-test környezetben, Vitest futtatóval készültek.
Az auth- és API-service tesztek közvetlenül példányosított service-ekkel,
mockolt `fetch` hívásokkal és böngésző-tárolókkal futnak. Nem indítanak valódi
backend szolgáltatást vagy adatbázist.

| Terület | Tesztelt alkalmazási elemek | Bizonyíték |
|---|---:|---|
| `AuthService` | 4 | [auth.service.spec.ts](../../../client/src/app/services/auth.service.spec.ts) |
| `ApiAuthService` és URL-segéd | 2 | [api-auth.service.spec.ts](../../../client/src/app/services/api-auth.service.spec.ts) |
| `App` komponens | 1 | [app.spec.ts](../../../client/src/app/app.spec.ts) |
| **Összesen** | **7** | |

A frontendben lefedett alkalmazási elemek:

- tartós és nem tartós auth session mentése;
- authorization header előállítása;
- logout utáni lokális állapottörlés hálózati hiba esetén;
- session refresh sikeres és hibás válasz esetén;
- relatív és abszolút backend asset URL-ek feloldása;
- sikertelen API-válasz `ApiRequestError` típusú hibává alakítása;
- az alkalmazási shell és a fő tartalmi terület renderelése.

Az `App` teszt Angular komponens-unit teszt. A `TestBed` a routert és a
standalone komponens függőségeit biztosítja, de a teszt nem indít böngészős
felhasználói folyamatot, nem kommunikál a backenddel és nem használ MongoDB-t.

### Összesített unit állapot

| Réteg | Tesztelt alkalmazási elemek |
|---|---:|
| Backend | 11 |
| Frontend | 7 |
| **Összesen** | **18** |

A tesztfuttatók konkrét teszteseteinek száma ettől eltérhet. A projekt
követésében az alkalmazási elem szerinti, **18 unit szinten ellenőrzött elem**
a mérvadó összesítés.

## Integrációs tesztek

Az integrációs tesztek a unit és a rendszereszt közötti réteget ellenőrzik.
Valódi Express alkalmazást, route-okat, middleware-eket, kontrollereket,
service-eket és Mongoose modelleket kapcsolnak össze, de nem egy külső,
hosszú ideig futó backend szolgáltatáson keresztül tesztelnek teljes
felhasználói folyamatokat. Az alkalmazás a tesztfolyamatban in-process
HTTP-szerverként indul el.

A tesztek a
[server/test-data/init](../../../server/test-data/init) adatkészletét a
[server/services/init-data.service.js](../../../server/services/init-data.service.js)
szolgáltatáson keresztül egy elkülönített `restaurant_integration` MongoDB-
adatbázisba töltik. A tesztadatbázis inicializálása szándékosan destruktív,
de a fejlesztői `restaurant` adatbázist nem érinti; a futás végén az
integrációs adatbázis törlődik.

### Integrációs tesztek leltára

| # | Tesztelt integráció | Bizonyíték |
|---:|---|---|
| 1 | Express alkalmazás, API-router, seedelt étteremlista és Mongoose perzisztencia együttműködése | [backend.integration.test.js](../../../server/test/integration/backend.integration.test.js) |
| 2 | Regisztráció, jelszó-perzisztencia és bejelentkezés közös `User` modellel és auth service-szel | [backend.integration.test.js](../../../server/test/integration/backend.integration.test.js) |
| 3 | Preferencia route-ok, étterem- és étrendi jelölések, valamint felhasználói perzisztencia együttműködése | [backend.integration.test.js](../../../server/test/integration/backend.integration.test.js) |
| 4 | Foglalási controller, kapacitáskezelés és foglalás-perzisztencia, beleértve a kapacitás felszabadítását | [backend.integration.test.js](../../../server/test/integration/backend.integration.test.js) |
| 5 | Adminisztrátori kapacitáskezelés, szerepkör- és étteremhatókör-ellenőrzés, valamint `CapacitySlot` perzisztencia | [backend.integration.test.js](../../../server/test/integration/backend.integration.test.js) |

### Integrációs tesztek kézi futtatása

Az integrációs tesztek a MongoDB-t közvetlenül a host gépről érik el, ezért
először a repository gyökeréből csak a MongoDB szolgáltatást kell elindítani:

```powershell
docker compose up -d mongo
```

Ezután a parancsot a `server/` mappából kell kiadni:

```powershell
Set-Location .\server
npm.cmd run test:integration
```

A parancs a [server/package.json](../../../server/package.json) alapján fut:

```json
"test:integration": "node --test --test-concurrency=1 test/integration/backend.integration.test.js"
```

Az alapértelmezett MongoDB-kapcsolat:

```text
mongodb://root:example@localhost:27017/restaurant_integration?authSource=admin
```

Más, elkülönített MongoDB-adatbázis a repository gyökeréből kiadott
PowerShell-változóval adható meg:

```powershell
$env:INTEGRATION_TEST_MONGO_URI = "mongodb://root:example@localhost:27017/restaurant_integration_custom?authSource=admin"
Set-Location .\server
npm.cmd run test:integration
```

Az `INTEGRATION_TEST_MONGO_URI` értéke csak olyan adatbázis lehet, amely
tesztcélra használható, mert a `initializeDatabase()` induláskor üríti a
tesztadatbázis releváns kollekcióit, a futás végén pedig a teszt teljes
adatbázist törli.

Rögzített futási eredmény:

```text
tests 5
pass 5
fail 0
```

## Unit tesztek futási bizonyítéka

### Backend

```powershell
Set-Location .\server
npm.cmd test
```

A backend tesztparancsot a
[server/package.json](../../../server/package.json) tartalmazza:

```json
"test": "node --test test/*.test.js"
```

A dokumentáció elkészítésekor rögzített futás eredménye:

```text
tests 14
pass 14
fail 0
```

A 14 konkrét futtatott teszteset 11 tesztelt alkalmazási elemhez tartozik a
fenti számolási szabály szerint.

### Frontend

```powershell
Set-Location .\client
npm.cmd ci
npm.cmd test -- --watch=false
```

A dokumentáció elkészítésekor rögzített futás eredménye:

```text
Test Files  3 passed
Tests       12 passed
```

A 12 konkrét futtatott teszteset 7 tesztelt frontend-elemhez tartozik.

A frontend függőségeinek reprodukálható telepítéséhez a
[client/package.json](../../../client/package.json) és a
[client/package-lock.json](../../../client/package-lock.json) együtt
szükséges. A Vitest futtatásához egy célzott npm `override` rögzíti a
`tinyexec` kompatibilis `1.0.2` verzióját.

## Unit teszt és rendszereszt határa

Az unit tesztek egy service-t, middleware-t, segédfüggvényt vagy komponenst
vizsgálnak. A külső függőségeket mockolják vagy tesztfixture-rel helyettesítik,
nem indítanak teljes alkalmazási környezetet és nem használnak MongoDB
seed/init adatbázist.

A rendszereszt ezzel szemben a valódi HTTP API-n, valódi Express
middleware-ekkel és valódi MongoDB-perzisztenciával fut. A kiinduló állapotot
a [server/test-data/init](../../../server/test-data/init) adatkészlete és a
[server/services/init-data.service.js](../../../server/services/init-data.service.js)
szolgáltatja a backend indulásakor. A tesztekhez nem kerülnek mockolt HTTP
válaszok vagy mockolt adatbázisok felhasználásra.

## Megvalósított rendszertesztek

A rendszereszt-csomag jelenleg **11 külön rendszerfolyamatot** tartalmaz. A
tesztelt alkalmazási folyamat számít egy rendszeresztnek; egy folyamaton belül
természetesen a sikeres és sikertelen válaszok, valamint a perzisztált állapot
ellenőrzése is szerepelhet.

| # | Rendszerfolyamat | Bizonyíték |
|---:|---|---|
| 1 | Regisztráció → bejelentkezés → étterem → foglalás → saját foglalás → lemondás | [reservation-flow.system.test.js](../../../server/test/system/reservation-flow.system.test.js) |
| 2 | Seedelt étterem, részlet, étlap és étel katalógus böngészése | [additional-flows.system.test.js](../../../server/test/system/additional-flows.system.test.js) |
| 3 | Vendégfoglalás létrehozása, aktív foglalás lekérdezése és adminisztrátori takarítás | [additional-flows.system.test.js](../../../server/test/system/additional-flows.system.test.js) |
| 4 | Profiladatok és jelszó módosítása, majd új jelszavas bejelentkezés | [additional-flows.system.test.js](../../../server/test/system/additional-flows.system.test.js) |
| 5 | Felhasználói étterem- és étrendi preferenciák mentése és újbóli lekérése | [additional-flows.system.test.js](../../../server/test/system/additional-flows.system.test.js) |
| 6 | Hibás bejelentkezés elutasítása, majd sikeres helyreállító bejelentkezés | [additional-flows.system.test.js](../../../server/test/system/additional-flows.system.test.js) |
| 7 | Hibás foglalási dátum elutasítása és érvényes szabad idősáv lekérése | [additional-flows.system.test.js](../../../server/test/system/additional-flows.system.test.js) |
| 8 | Kapacitást túllépő foglalás elutasítása és a kapacitás változatlanságának ellenőrzése | [additional-flows.system.test.js](../../../server/test/system/additional-flows.system.test.js) |
| 9 | Három aktív foglalás létrehozása, majd a negyedik szabályos elutasítása | [additional-flows.system.test.js](../../../server/test/system/additional-flows.system.test.js) |
| 10 | Normál felhasználó adminisztrátori végponthoz való hozzáférésének elutasítása | [additional-flows.system.test.js](../../../server/test/system/additional-flows.system.test.js) |
| 11 | Adminisztrátori kapacitássávok létrehozása és visszaolvasása | [additional-flows.system.test.js](../../../server/test/system/additional-flows.system.test.js) |

### Rendszertesztek kézi futtatása

A rendszereszt előtt a repository gyökeréből kell elindítani a MongoDB-t és a
backendet:

```powershell
docker compose up -d --build
```

Ezután a rendszereszt parancsot a `server/` mappából kell kiadni:

```powershell
Set-Location .\server
npm.cmd run test:system
```

A parancs a [server/package.json](../../../server/package.json) alapján
mindkét rendszereszt-fájlt, összesen 11 tesztet futtatja, egyidejűségi
korlátozással:

```json
"test:system": "node --test --test-concurrency=1 test/system/reservation-flow.system.test.js test/system/additional-flows.system.test.js"
```

Alapértelmezésben a rendszereszt a `http://localhost:3000/api` címen futó
backendet használja. Más tesztkörnyezethez:

```powershell
$env:SYSTEM_TEST_BASE_URL = "http://localhost:3000/api"
Set-Location .\server
npm.cmd run test:system
```

A seedelt adminisztrátori folyamatokhoz a teszt az alábbi változókkal
felülírható adatokat használ:

```powershell
$env:SYSTEM_TEST_ADMIN_EMAIL = "admin@restauranthub.com"
$env:SYSTEM_TEST_ADMIN_PASSWORD = "Admin123"
```

A rendszereszt-futtatás minden egyedi felhasználóhoz egyedi email címet
generál. A létrehozott felhasználói foglalásokat a teszt lemondja; a vendég-
foglalást a seedelt adminisztrátor takarító lemondása zárja le.

## Folyamatos integráció jelenlegi állapota

### Már elkészült

- backend `npm test` parancs;
- 11 backend alkalmazási elem unit tesztje;
- 7 frontend alkalmazási elem unit tesztje;
- 5 integrációs teszt;
- lockfile-alapú frontend függőségtelepítés;
- frontend production build;
- angol JSDoc-dokumentáció a tesztekben;
- a Vitest telepítéséhez szükséges tranzitív függőségi override.
- 11 valódi HTTP API-n futó, seedelt MongoDB-adatokkal végrehajtott
  rendszereszt.
- a [GitHub Actions CI workflow](../../../.github/workflows/ci.yml) első
  forrásból futó szelete;
- backend unit-, backend integrációs-, frontend unit- és frontend build jobok;
- Node.js beépített JavaScript-szintaxis-ellenőrzés a backend forrásaira és
  tesztjeire;
- a Node.js `24.14.0` és az npm `11.9.0` workflow-szintű rögzítése;
- lockfile-alapú `npm ci` telepítés mindkét alkalmazási részhez;
- MongoDB `8.0.17` service az integrációs tesztekhez readiness healthcheckkel;
- futási azonosítót és forráscommitot tartalmazó CI-metaadat;
- tesztlogok, buildlogok és a frontend production build
  GitHub Actions-artifactként való megőrzése.

### A CI-workflow felépítése

A workflow `push`, célágra irányuló `pull_request` és kézi
`workflow_dispatch` eseményekre indul a `main` és `dev` ágakon. A workflow
csak olvasási jogosultságot kap a repository tartalmához, és azonos ágra
érkező új futáskor megszakítja az elavult, még futó ellenőrzést.

Az ellenőrzések külön jobokban futnak:

| Job | Ellenőrzés | Átadott bizonyíték |
|---|---|---|
| `backend-unit` | Backend JavaScript-szintaxis és `npm test` | szintaxislog, unit tesztlog és CI-metaadat |
| `backend-integration` | 5 integrációs teszt elkülönített MongoDB-adatbázissal | integrációs tesztlog és CI-metaadat |
| `frontend-unit` | Frontend `npm test -- --watch=false` | unit tesztlog és CI-metaadat |
| `frontend-build` | Frontend `npm run build` | buildlog, CI-metaadat és production build |

Az integrációs job MongoDB service-e csak a CI-futtatáshoz szükséges
tesztadatbázist használja. A `JWT_SECRET` és
`REFRESH_TOKEN_PEPPER` értékei nem valódi titkok, hanem a tesztkód által
használt, repositoryban is nem érzékeny tesztértékek. A valódi titokkezelés,
registry-hitelesítés és secret scanning a következő DevSecOps-blokk feladata.

Minden job a ténylegesen ellenőrzött `$GITHUB_SHA`, a workflow futási
azonosítója, valamint a Node.js- és npm-verzió rögzítésével kezdi a
bizonylatolást. A `set -o pipefail` és a `tee` együtt biztosítja, hogy a
teszt vagy build eredeti hibakódja megmaradjon, miközben a kimenet letölthető
CI-artifactként is.

Ez a workflow még nem a GHCR-ben tárolt, digesttel azonosított image-ek
artifact-alapú kiadási kapuja. Az image-ek egyszeri buildje, a digestekhez
kapcsolt rendszereszt, az image-alapú SBOM és a közös release manifest a
következő DevSecOps/artifact-szelet része.

### A CI-szelet helyi reprodukciója

A GitHub Actions ugyanazokat a projektparancsokat használja, amelyek
manuálisan is futtathatók. A repository gyökeréből:

```powershell
Set-Location .\server
npm.cmd ci
npm.cmd test
```

Az integrációs teszthez MongoDB szükséges:

```powershell
Set-Location ..
docker compose up -d mongo
Set-Location .\server
npm.cmd ci
npm.cmd run test:integration
```

A frontend unit teszt és production build:

```powershell
Set-Location ..\client
npm.cmd ci
npm.cmd test -- --watch=false
npm.cmd run build
```

A GitHub Actions futásának első, repositoryban visszakereshető eredménye
külön CI-bizonyíték lesz. A workflow-fájl létrehozása önmagában nem
helyettesíti a tényleges futás ellenőrzését.

## Kapcsolódó források

- [Projektkövetelmények](../../../PROJEKTKOVETELMENY.md)
- [Projekt TODO](../../../TODO.md)
- [4. gyakorlat – Continuous Integration](../../devops/w04_demo-repo/04-continuous-integration.md)
- [5. gyakorlat – DevSecOps](../../devops/w05_demo-repo/05-devsecops.md)
- [01 – Egy főre méretezett architektúra](../01-single-person-architecture/README.md)
- [02 – Reprodukálható helyi környezet](../02-local-env-and-repository/README.md)
