# Étteremfoglalási rendszer – DevOps projekt

Ez a repository egy étteremfoglalási rendszer továbbfejlesztését és az ahhoz
kapcsolódó DevOps-projektmunkát tartalmazza. A rendszer célja, hogy a vendégek
éttermeket és ételeket fedezhessenek fel, majd a nyitvatartás és a szabad
kapacitás figyelembevételével foglalást adhassanak le. Az éttermek
üzemeltetői és a kiemelt adminisztrátori szerepkörök a kapcsolódó adatokat és
foglalásokat kezelhetik.

## A jelenlegi projekt részei

### Vendég- és felhasználói felületek

- **Kezdőoldal:** áttekintés a rendszer fő lehetőségeiről, valamint gyors
  elérés új foglaláshoz, saját foglalásokhoz és a kezelői felületekhez.
- **Étteremlista:** az elérhető éttermek áttekintése és kiválasztása.
- **Étterem részletei:** egy étterem adatainak, nyitvatartásának és kínálatának
  megtekintése.
- **Ételek oldala:** az ételek és azok jellemzőinek böngészése.
- **Foglalás:** étterem, időpont és létszám kiválasztása, majd foglalás
  létrehozása a rendelkezésre álló kapacitás alapján.
- **Foglalás lekérdezése:** vendégként leadott foglalás adatainak
  megtekintése.
- **Saját foglalások:** bejelentkezett felhasználó foglalásainak áttekintése
  és kezelése.
- **Profil:** a felhasználói fiók adatainak megtekintése és módosítása,
  valamint a fiók törlésének kezdeményezése.
- **Beállítások:** a felhasználói preferenciák kezelése.
- **Bejelentkezés és regisztráció:** új fiók létrehozása, belépés és a
  felhasználói jogosultságokhoz kötött hozzáférés.
- **Hibás oldal:** ismeretlen vagy nem elérhető útvonalak kezelése.

### Éttermi kezelői felületek

- **Foglalások kezelése:** az étteremhez tartozó foglalások listázása,
  szűrése és áttekintése.
- **Foglalás részletei:** egy kiválasztott foglalás részletes adatainak
  megtekintése és kezelése.
- **Étterem beállításai:** az étterem működéséhez kapcsolódó adatok,
  nyitvatartás és kapacitás beállítása.
- **Ételek kezelése:** az étterem kínálatának összeállítása, az ételek
  kiválasztása és adatainak kezelése.

### Kiemelt adminisztrátori felületek

- **Adminisztrátori beállítások:** a rendszerhez tartozó adminisztrátori
  hozzáférések és szerepkörök kezelése.
- **Étteremválasztás:** több étterem kezelésekor az aktuálisan kiválasztott
  étterem adatainak és foglalásainak megnyitása.

## Megvalósított működések

- éttermek, éttermi részletek, menük és ételek böngészése;
- felhasználói regisztráció és bejelentkezés;
- szerepkörhöz kötött felületek és műveletek;
- időpont- és kapacitásalapú foglalás;
- foglalások lekérdezése, megtekintése és visszavonása;
- éttermi nyitvatartás és kapacitás kezelése;
- éttermi kínálat és ételadatok kezelése;
- felhasználói profil és preferenciák kezelése;
- adminisztrátori hozzáférések kezelése;
- hibás útvonalak és érvénytelen műveletek visszajelzése.

## A DevOps-projekt célja

Az aktuális projekt az elkészült alkalmazás köré reprodukálható fejlesztési,
ellenőrzési és üzemeltetési folyamatot épít. Az
[PROJEKTKOVETELMENY.md](PROJEKTKOVETELMENY.md) alapján a megoldásnak
ellenőrizhető bizonyítékokat kell adnia többek között az automatizált
ellenőrzésekről, a biztonságról, a kiadásokról, a megfigyelhetőségről és a
helyreállításról. A konkrét megvalósítási döntéseket az aktuális követelmények
és a [TODO.md](TODO.md) feladatai határozzák meg.

## Helyi fejlesztői környezet

A jelenlegi helyi futtatási útvonal Docker Compose-ra épül. A reprodukálható
indításhoz Docker Desktop vagy Docker Engine és a Compose plugin szükséges.
A projekt gyökerében készítsd el a lokális konfigurációt a mintából, majd
ellenőrizd a Compose-konfigurációt:

```powershell
Copy-Item .env.example .env
docker compose config --quiet
```

Ezután az alkalmazás és a MongoDB együtt indítható:

```powershell
docker compose up --build
```

Sikeres indulás után a frontend a
`http://localhost:7400` címen, a backend állapotvégpontja pedig a
`http://localhost:3000/api/health` címen érhető el. A környezet leállítása:

```powershell
docker compose down
```

A `docker compose down -v` parancs a MongoDB-hez tartozó volume-ot is törli,
ezért ezt csak akkor használd, ha a lokális adatokat szándékosan el akarod
távolítani. A `.env` fájl lokális konfiguráció, nem kerülhet a repositoryba.
Ez a helyi Compose-futtatás a jelenlegi fejlesztési és ellenőrzési útvonal;
a későbbi Kubernetes-alapú telepítés külön követelményterület.

## Kiadási verzió és meglévő release kezelése

A kiadás alkalmazásverzióját a gyökérbeli `VERSION` fájl tartalmazza
`MAJOR.MINOR.PATCH` alakban, például `1.0.1`. A CI ebből képezi a `v1.0.1`
Git-tagot, a GHCR image-tagot és a GitHub Release azonosítóját. A verzió
megváltoztatása nélkül nem tekinthető új kiadásnak.

Ha a `VERSION` értékéhez már tartozik release, a normál folyamat nem írhatja
felül, és a végén jeleznie kell, hogy új kiadás nem készült. Szándékos
felülírás csak kézi indítással legyen lehetséges:

1. Nyisd meg a GitHubon az **Actions → Continuous integration → Run
   workflow** felületet.
2. Válaszd a `main` ágat.
3. Állítsd a `force` bemenetet `true` értékre, majd indítsd el a workflow-t.

A `force` kizárólag tudatos újrapublikáláshoz használható, normál `push`
futásból nem aktiválható. Ez a bemenet jelenleg tervezett, még nem
megvalósított workflow-funkció; a jelenlegi CI már létező Git tag esetén a
`Release tag v1.0.1 already exists. Increase VERSION before releasing.`
üzenettel leáll.

## A DevOps órai anyagok szerepe

A [docs/devops/README.md](docs/devops/README.md) alatt jelenleg kilenc heti
mappa található a DevOps-tanórák géppel olvasható jegyzeteivel, eredeti
PDF-jeivel és demonstrációs munkapéldányaival. Ezek órai tananyagok és
útmutató feladatok, nem a restaurant alkalmazás további megoldandó funkciói
vagy futtatási komponensei. A teljes, 14 hetes kurzustematika és a 9. hét
végi projektkészültségi mérföldkő a
[PROJEKTKOVETELMENY.md](PROJEKTKOVETELMENY.md) fájlban található.

Az anyagok a fő projektben felhasználható technológiák és módszerek
kiindulópontjai. A megfelelő tananyag fogalmait a projekt követelményeihez
igazítva kell kiválasztani, indokolni, megvalósítani és ellenőrizni; a heti
gyakorlóprojektek kódját nem szabad változtatás nélkül a rendszerbe
beemelni. A dokumentációs és demonstrációs fájlok a `docs/devops/` alatt
maradnak, nem kerülnek be az Angular- vagy Node.js-alkalmazás futtatási,
build- vagy deploy-útvonalába, így önmagukban nem befolyásolják a program
működését.

## Dokumentáció

- [DevOps projektkövetelmények](PROJEKTKOVETELMENY.md) – az értékelési és
  beadási elvárások;
- [TODO.md](TODO.md) – részfeladatok, függőségek, elfogadási feltételek és a
  kapcsolódó órai tananyag;
- [DevOps órai anyagok](docs/devops/README.md) – a tananyagok szerepe, a heti
  témák és a helyes felhasználási szabályok;
- [Helyi környezet és repository dokumentációja](docs/projectdocuments/02-local-env-and-repository/README.md) –
  a jelenlegi Compose-alapú helyi futtatás, a repository-szerkezet és az
  ellenőrzési bizonyítékok;
- [Automatizált tesztek részletes dokumentációja](docs/projectdocuments/03-automated-tests-and-ci/README_TEST.md) –
  a unit, integrációs és rendszereszt tesztek leltára, a tesztelési számolási
  szabály és a kézi futtatási dokumentáció;
- [Unit tesztek kódlefedettségi riportja](docs/projectdocuments/03-automated-tests-and-ci/README_TEST-COVERAGES.md) –
  a backend és frontend unit tesztfuttatások mérési eredményei és azok
  értelmezési korlátai;
- [Függőségi sérülékenységek vizsgálata és javítása](docs/projectdocuments/03-automated-tests-and-ci/README_VULNERABILITY-FIX.md) –
  az npm-audit eredmények, a javított súlyos jelzések és a fennmaradó
  fejlesztői függőségi jelzések;
- [Folyamatos integráció dokumentációja](docs/projectdocuments/03-automated-tests-and-ci/README_CI.md) –
  a GitHub Actions workflow, a rögzített CI-verziók, a reprodukálható
  függőségtelepítés és a CI-bizonyítékok leírása;
- [Branch-szabályok és fejlesztési folyamat](docs/projectdocuments/03-automated-tests-and-ci/README_BRANCH-RULES.md) –
  a `main` és `dev` ág védelmi szabályai, a commit-, PR- és
  változáskövetési példák;
- [Archivált korábbi projektanyagok](docs/archiv/) – a korábbi projekt
  történeti dokumentációja.

Az archivált anyagok a korábbi tárgy követelményeihez készültek. Az aktuális
projekt szempontjából az új projektkövetelmény, a jelenlegi alkalmazás és a
gyökérben található TODO az irányadó.
