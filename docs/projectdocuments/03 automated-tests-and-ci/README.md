# Automatizált tesztek és folyamatos integráció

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
Ebben a dokumentumban különválasztjuk a már elkészült unit teszteket, a még
hiányzó rendszerteszteket és a GitHub Actions-alapú CI következő lépéseit.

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
teszttípussal lefedni. A projektben a unit tesztek mellett körülbelül tíz,
teljes folyamatot ellenőrző rendszertesztet tervezünk.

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

## Elkészült unit tesztek

### Backend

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

### Frontend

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

## Futtatási parancsok és ellenőrzési bizonyíték

### Backend

```powershell
Set-Location server
npm test
```

A backend tesztparancsot a
[server/package.json](../../../server/package.json) tartalmazza:

```json
"test": "node --test"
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
Set-Location client
npm ci
npm test -- --watch=false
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

## Unit teszt és rendszerteszt határa

Az elkészült tesztek unit tesztek:

- egy service-t, middleware-t, segédfüggvényt vagy komponenst vizsgálnak;
- a külső függőségeket mockolják vagy tesztfixture-rel helyettesítik;
- nem indítanak teljes alkalmazási környezetet;
- nem használnak MongoDB seed/init adatbázist;
- nem ellenőrzik végig a regisztráció → bejelentkezés → foglalás folyamatot.

A következő réteg a rendszerteszt lesz. Annak már ugyanazon buildelt
artifactokból kell futnia, reprodukálható seed/init MongoDB-adatbázissal, és
legalább az alábbiakat kell ellenőriznie:

- egy teljes sikeres felhasználói folyamat;
- kapacitáshiányos foglalás elutasítása;
- a válasz mellett az adatbázis állapota és a kliensnek adott hiba is;
- később a tesztelt frontend- és backend-image digestje.

## Folyamatos integráció jelenlegi állapota

### Már elkészült

- backend `npm test` parancs;
- 11 backend alkalmazási elem unit tesztje;
- 7 frontend alkalmazási elem unit tesztje;
- lockfile-alapú frontend függőségtelepítés;
- frontend production build;
- angol JSDoc-dokumentáció a tesztekben;
- a Vitest telepítéséhez szükséges tranzitív függőségi override.

### Még hiányzik

- GitHub Actions workflow;
- frontend- és backend-függőségek CI-ban történő telepítése;
- statikus ellenőrzések CI-ba kötése;
- rendszertesztek;
- MongoDB seed/init tesztkörnyezet automatizálása;
- buildelt image-ekből futtatott tesztkapu;
- tesztjelentések és buildkimenetek CI-artifactként történő megőrzése;
- a tesztelt image digest és a későbbi release manifest összekapcsolása.

Az SBOM, a sérülékenységvizsgálat, a secret scanning, a registry-
hitelesítő adatok és a digitális aláírás nem ennek az első CI-lépésnek a
része. Ezeket a következő DevSecOps-blokkban kell kidolgozni.

## Következő megvalósítási lépések

1. A rendszerteszt-keretrendszer és a tesztadatbázis indításának kialakítása.
2. A sikeres regisztráció–bejelentkezés–foglalás folyamat automatizálása.
3. A kapacitáshiányos foglalás hibafolyamatának automatizálása.
4. GitHub Actions workflow létrehozása unit tesztekkel és builddel.
5. Frontend- és backend-artifactok előállítása, majd ugyanazon artifactok
   rendszertesztelése újrabuildelés nélkül.
6. A tesztjelentések és a kiadási azonosítók megőrzése.
7. Később a komponensenkénti image-eket, SBOM-okat, teszteredményeket és
   deploy-forrást összekapcsoló közös release manifest bevezetése.

## Kapcsolódó források

- [Projektkövetelmények](../../../PROJEKTKOVETELMENY.md)
- [Projekt TODO](../../../TODO.md)
- [4. gyakorlat – Continuous Integration](../../devops/w04_demo-repo/04-continuous-integration.md)
- [5. gyakorlat – DevSecOps](../../devops/w05_demo-repo/05-devsecops.md)
- [01 – Egy főre méretezett architektúra](../01-single-person-architecture/README.md)
- [02 – Reprodukálható helyi környezet](../02-local-env-and-repository/README.md)
