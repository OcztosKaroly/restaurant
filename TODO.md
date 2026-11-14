# DevOps projekt – TODO

Ez a lista az [PROJEKTKOVETELMENY.md](PROJEKTKOVETELMENY.md) teljesítéséhez
szükséges munkát bontja végrehajtható részfeladatokra. A feladatoknál a
`Tananyag` hivatkozás jelzi, hogy a szükséges fogalmak és eljárások melyik
órai anyagban találhatók meg. A géppel olvasható kivonat és az eredeti PDF a
hozzátartozó heti mappában található; ezek tananyagok és útmutató feladatok,
nem külön megoldandó projektfeladatok. A használati szabályokat a
[docs/devops/README.md](docs/devops/README.md) rögzíti.

## Projektütemezési szabály

A TODO minden pontozott területe a projekt része, nem csak az adott heti
tananyag gyakorlata. Az összes feladatnak legkésőbb a **9. oktatási hét
végére** működő első teljes változatban kell elkészülnie, és a működést
ellenőrizhető bizonyítéknak kell alátámasztania. A 10–13. hét a később érkező
tananyag beépítésére, a bizonyítékok megerősítésére, a terhelési és
helyreállítási próbákra, valamint a végső dokumentációra szolgál. A 14. héten
nincs új tananyag; ekkor challenge-védés és csak külön engedélyezett javítás
lehetséges.

## 0. Kiindulási állapot és döntések

- [x] **A PRF-alapú alkalmazás hatókörének és architektúrájának igazolása**
  - [x] A jelenlegi rendszer érdemi funkcionalitását és határait rögzíteni:
    étterem- és ételkatalógus, felhasználói fiók, szerepkörök, foglalás,
    nyitvatartás- és kapacitáskezelés, valamint adminisztráció.
  - [x] A tényleges komponenseket és felelősségeiket architektúraábrán
    bemutatni: Angular kliens, Express REST API, Mongoose/MongoDB
    perzisztencia, hitelesítési és jogosultsági middleware, valamint a
    képfeltöltési tárhely.
  - [x] A kliens–API–adatbázis adatfolyamát és legalább három felhasználói
    folyamatot dokumentálni: böngészés és étteremrészletek megtekintése,
    foglalás létrehozása/lemondása, valamint adminisztrátori kapacitás- vagy
    menükezelés.
  - [x] Legalább egy érdemi hibafolyamatot dokumentálni, például a
    kapacitáshiányos foglalás elutasítását és a kliens visszajelzését.
  - [x] Az Angular, Node.js/Express és MongoDB választását a rendszer
    funkcióival, az egy fő általi fejleszthetőséggel és a komponensek
    felelősségi szétválasztásával indokolni; szükségtelen mikroszolgáltatások
    bevezetése nem cél.
  - [x] A leírást a jelenlegi forrással egyeztetni, különösen a három
    szerepkörrel (`user`, `admin`, `superadmin`), a foglalási kapacitás
    kezelésével és a tényleges route/controller/service/model felosztással.
  - [x] Az ehhez tartozó részletes dokumentációt a
    [projektkövetelmény-dokumentációban](docs/projektkovetelmenyek/01-egy-fo-architektura/README.md)
    elkészíteni és a forráskód-hivatkozásokat naprakészen tartani.
  - **Elfogadási feltétel:** a dokumentációból megállapítható, hogy a PRF-ből
    származó rendszer nem statikus oldal és nem kizárólagos CRUD-alkalmazás,
    az architektúra indokolt egy fő számára, és a fő adat- és vezérlési
    útvonalak visszakereshetők a forráskódban.
  - **Forrásalap:** [PRF projektdokumentáció](docs/archiv/programrendszerek-fejlesztese/PROJEKTDOKUMENTACIO.md),
    [részletes architektúra-dokumentáció](docs/projektkovetelmenyek/01-egy-fo-architektura/README.md),
    [Angular alkalmazás](client/src/app), [Express API](server) és
    [Mongoose modellek](server/models)
  - **Tananyag:** [1. gyakorlat – Git és AI-támogatott fejlesztés](docs/devops/w01_demo-repo/01-git-es-ai-tamogatott-fejlesztes.md),
    [3. gyakorlat – Hálózatok DevOps szemmel](docs/devops/w03_demo-repo/03-halzatok-devops-szemmel.md)
- [ ] **Technológiai döntések indoklása**
  - [ ] A helyi Docker Compose- és Docker-konfiguráció, valamint a későbbi
    telepítési megoldás határát dokumentálni. A Compose a helyi fejlesztési
    és ellenőrzési környezet része, nem a későbbi telepítési célplatform.
  - [ ] Az alkalmazás méretéhez illő Kubernetes-, Helm-, GitOps-, OpenTofu- és
    Ansible-scope-ot kijelölni; a szükségtelen összetettséget kerülni.
  - **Tananyag:** [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md),
    [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md),
    [8. gyakorlat – IaC, Felhő alapok](docs/devops/w08_demo-repo/08-iac-felho-alapok.md),
    [9. gyakorlat – Konfigurációkezelés és automatizálás](docs/devops/w09_demo-repo/09-konfiguraciokezels-es-automatizalas.md)

## 1. Reprodukálható helyi környezet és áttekinthető repository

Ez a szakasz közvetlenül a
**„Reprodukálható helyi környezet és áttekinthető repository – 5 pont”**
értékelési területhez tartozik. A jelenlegi kiindulópont az alkalmazás,
repository és helyi futtatási környezet. A `docker-compose.yml`,
a Dockerfile-ok és a hozzájuk tartozó konfiguráció ebben a szakaszban
felmérendő és ellenőrzendő helyi környezetet alkotnak. A Kubernetes, Helm,
GitOps és a deklaratív telepítés nem ennek az 5 pontos területnek a feladata,
hanem a későbbi telepítési és kiadáskezelési szakaszoké.

- [x] **A helyi környezet felmérése**
  - [x] A `docker-compose.yml`, a frontend- és backend-Dockerfile-ok, a
    `.env.example` fájlok, a lockfile-ok, a volume-ok, a portok, a
    healthcheckek és a szolgáltatási függőségek szerepét rögzíteni.
  - [x] A helyi környezet reprodukciós útvonalát tiszta checkoutból
    ellenőrizni, de nem állítani, hogy a Compose önmagában teljesíti a
    későbbi DevOps-beadási célokat.
  - [x] A helyi környezet esetleges hiányait és javítási igényeit
    dokumentálni, különösen a konfigurációs minták és a tiszta indítás
    szempontjából.
  - **Tananyag:** [2. gyakorlat – Docker és Docker Compose](docs/devops/w02_demo-repo/02-docker-es-docker-compose.md),
    [3. gyakorlat – Hálózatok DevOps szemmel](docs/devops/w03_demo-repo/03-halzatok-devops-szemmel.md)

- [x] **Áttekinthető repository-szerkezet és projektleírás**
  - [x] A gyökérkönyvtár és a fő könyvtárak felelősségét dokumentálni:
    `client/` Angular kliens, `server/` Express API és perzisztenciahatár,
    `docs/` projekt- és tananyag-dokumentáció.
  - [x] Egyértelműen elkülöníteni az alkalmazás forrását, a projekt saját
    dokumentációját, az archivált anyagokat és a `docs/devops/` alatt
    található gyakorlati tananyagokat.
  - [x] A README-ben külön megjelölni a jelenlegi helyi Compose-futtatás és
    a későbbi DevOps-célállapot határát.
  - [x] A gyökérben és a részprojektekben lévő `package.json` és lockfile-ok
    szerepét, valamint a szükséges Node.js és npm verzióját rögzíteni.
  - **Elfogadási feltétel:** egy új közreműködő tiszta checkoutból meg tudja
    állapítani, mely fájlok tartoznak az alkalmazáshoz, melyek a projekt saját
    dokumentációjához, melyek tananyagok, és hol kell a módosításokat
    elvégezni. **Állapot:** teljesített.

- [x] **Környezet- és konfigurációkezelés**
  - [x] Érvényes, futtatható `.env.example` készítése a helyi futtatáshoz
    szükséges változókhoz; a mintafájlban ne maradjon hibás URI vagy
    hiányzó érték.
  - [x] A helyi konfiguráció létrehozásának és használatának módját
    dokumentálni.
  - [x] A fejlesztői seedadatok, a MongoDB-adat és a lokális feltöltések
    életciklusát leírni, beleértve a tiszta újraindítás módját is.
  - **Elfogadási feltétel:** a helyi környezet indításához nincs szükség
    személyhez vagy géphez kötött, nem dokumentált konfigurációra vagy
    kézi forráskód-módosításra. **Állapot:** teljesített.
  - **Tananyag:** [2. gyakorlat – Docker és Docker Compose](docs/devops/w02_demo-repo/02-docker-es-docker-compose.md)

- [x] **Függőségek, image-ek és helyi reprodukció**
  - [x] A frontend- és backend-függőségek lockfile-alapú telepítését, a
    build contextet és a szükséges runtime-fájlokat dokumentálni.
  - [x] A Dockerfile-ok és `.dockerignore` fájlok alapján ellenőrizni, hogy
    a buildhez szükséges fájlok bekerülnek, a lokális cache-ek és a futás
    közben keletkező feltöltések pedig nem kerülnek fölöslegesen az image-be.
  - [x] A tiszta checkoutból végrehajtott függőségtelepítés, build, helyi
    indítás, healthcheck és leállítás parancsait és eredményét rögzíteni.
  - [x] A helyi reprodukcióhoz szükséges verziókat és környezeti
    előfeltételeket összekapcsolhatóan megőrizni.
  - **Elfogadási feltétel:** a helyi futtatás egy másik gépen is megismételhető
    a dokumentált lépésekkel, és a sikertelen lépések diagnosztikai kimenete
    értelmezhető. **Állapot:** teljesített a dokumentált tiszta checkoutos
    próbával.
  - **Tananyag:** [2. gyakorlat – Docker és Docker Compose](docs/devops/w02_demo-repo/02-docker-es-docker-compose.md),
    [3. gyakorlat – Hálózatok DevOps szemmel](docs/devops/w03_demo-repo/03-halzatok-devops-szemmel.md)

## 2. CI és automatizált ellenőrzések

- [x] **Git-alapú munkafolyamat**
  - [x] Branch-, commit-, PR- és változáskövetési szabályokat kialakítani
    a [README_BRANCH-RULES.md](docs/projectdocuments/03-automated-tests-and-ci/README_BRANCH-RULES.md)
    dokumentumban; a `main` és `dev` ágak GitHub-védelmi szabályai be vannak
    állítva és ellenőrizve, beleértve az öt required CI-checket, az
    adminisztrátori megkerülés tiltását, a kötelező PR-t, a naprakész
    branch-követelményt, a force push tiltását és a branch-törlés tiltását.
    A kötelező review és approval elhagyása dokumentált döntés, mert az
    egyedüli fejlesztői munkamodellben a fejlesztőcsapat mérete (1 fő) nem indokolja.
  - [x] A jelentős változásokhoz kapcsolódó technikai bizonyítékokat a
    repositoryban vagy a CI artifactjaiban megőrizni.
  - [x] Az AI-javaslatok elfogadását vagy elutasítását ellenőrzéssel
    alátámasztani.
  - **Tananyag:** [1. gyakorlat – Git és AI-támogatott fejlesztés](docs/devops/w01_demo-repo/01-git-es-ai-tamogatott-fejlesztes.md)
- [x] **GitHub Actions CI workflow**
  - [x] Frontend- és backend-függőségek reprodukálható telepítése a
    workflow-ban rögzített Node.js/npm-verzióval és a két lockfile alapján
    futó `npm ci` paranccsal.
  - [x] A CI futtatókörnyezetének és külső action-függőségeinek rögzítése:
    `ubuntu-24.04`, Node.js `24.14.0`, npm `11.9.0`, MongoDB `8.0.17`,
    valamint action commit-SHA-k; a részletes lista a
    [README_CI.md](docs/projectdocuments/03-automated-tests-and-ci/README_CI.md)
    fájlban található.
  - [x] A backendhez Node.js beépített tesztfuttatóval `npm test` parancsot
    kialakítani, és külső adatbázist nem igénylő autentikációs unit tesztekkel
    ellenőrizni a jelszóellenőrzés alkalmazási szerződését.
  - [x] A frontendhez az auth állapot, a munkamenet-frissítés, az API-hiba,
    a backend-erőforrás URL-feloldás és az alkalmazási shell unit tesztjeit
    kialakítani; a teszteket Angular/Vitest környezetben futtathatóvá tenni.
  - [x] Öt integrációs tesztet kialakítani a valódi Express alkalmazás,
    middleware-ek, szolgáltatások és Mongoose perzisztencia együttműködésének
    ellenőrzésére, elkülönített `restaurant_integration` adatbázissal.
    Bizonyíték:
    [backend.integration.test.js](server/test/integration/backend.integration.test.js).
  - [x] A unit tesztek számát tesztelt alkalmazási elem szerint összesíteni:
    ugyanazon metódus vagy függvény több bemeneti és hibás esete egy tesztelt
    elemnek számít, nem külön tesztnek.
  - [x] Statikus ellenőrzés, build és automatizált tesztek futtatása a
    workflow-ban: backend JavaScript-szintaxis-ellenőrzés, backend unit- és
    integrációs tesztek, frontend unit tesztek és frontend production build.
    A backend- és frontend-unit job párhuzamosan indul; sikerük után a backend
    integration és a frontend build közös kapuról, párhuzamosan fut.
  - [x] A workflow tényleges GitHub Actions-futását ellenőrizni; a futásban
    mind az öt required ellenőrző job megjelenik: backend unit, backend
    integration, frontend unit, frontend production build és system tests.
  - [x] A tesztstratégiát a rendszer kockázataihoz igazítva rögzíteni:
    célként körülbelül 10–15 unit tesztet és körülbelül 10, teljes
    felhasználói folyamatot végigjáró rendszertesztet kialakítani; nem cél
    minden funkciót minden teszttípussal lefedni.
  - [x] A rendszertesztek konkrét céljait rögzíteni:
    1. a publikus étteremlista, étteremrészlet és étlap lekérése;
    2. új felhasználó regisztrációja, bejelentkezése és azonosított
       profil-lekérése;
    3. bejelentkezett felhasználó foglalása, a foglalás megjelenése a saját
       foglalások között, majd lemondása;
    4. vendégfoglalás létrehozása és az aktív foglalás lekérdezése;
    5. foglalási időpontok és kapacitás lekérése nyitvatartási szabályok
       mellett;
    6. kapacitáshiányos foglalás elutasítása, változatlan kapacitással és
       létre nem jött foglalással;
    7. a foglalási korlát elérése után egy további foglalás szabályos
       elutasítása;
    8. jogosulatlan vagy nem megfelelő szerepkörű kérés elutasítása;
    9. felhasználói preferenciák mentése, majd újbóli lekérése;
    10. adminisztrátori kapacitáskezelés és az érintett étteremre korlátozott
        hozzáférés ellenőrzése.
  - [x] A tíz rendszerfolyamat közül legalább egy teljes sikeres folyamatot
    és legalább egy hibautat automatizáltan végrehajtani. A sikeres folyamat
    több komponensen haladjon át, például regisztráció → bejelentkezés →
    étterem kiválasztása → foglalás → saját foglalás ellenőrzése. A hibautat
    például a kapacitáshiányos foglalás elutasítása jelentheti; ilyenkor a
    HTTP-válasz mellett az adatbázis állapotát és a kliens számára adott
    visszajelzést is ellenőrizni kell.
  - [x] Az első teljes sikeres felhasználói folyamatot valódi HTTP API-n és
    seedelt MongoDB-adatokon végrehajtani: regisztráció, bejelentkezés,
    étterem- és szabad idősáv lekérése, foglalás, saját foglalás ellenőrzése
    és lemondás. Bizonyíték:
    [reservation-flow.system.test.js](server/test/system/reservation-flow.system.test.js).
  - [x] A rendszertesztek között legalább egy teljes sikeres felhasználói
    folyamatot és egy hiba- vagy helyreállítási útvonalat automatizáltan
    ellenőrizni (például regisztráció/bejelentkezés/foglalás, illetve
    kapacitáshiányos foglalás elutasítása).
  - [x] A lépések függőségeit, readiness-várakozását és hibakódjait úgy
    beállítani, hogy a hibás futás sikertelen legyen.
  - [x] A 11 rendszeresztet külön `System tests` GitHub Actions-jobban
    futtatni valódi MongoDB service-szel, seedelt adattal, indított backenddel
    és readiness-ellenőrzéssel.
  - [ ] A kiadási ellenőrzéshez a buildelt, azonosított artifactokat
    felhasználni: az image-ek elkészítése után ugyanazokat az image-eket
    indítani, majd azokon a rendszerteszteket és a szükséges smoke/
    health-ellenőrzéseket futtatni; újrabuildelés ne történjen a teszt és a
    későbbi deploy között.
  - [ ] A rendszertesztek minden artifact-ellenőrzését reprodukálható,
    kiinduló MongoDB seed/init tesztadatbázisból indítani; a tesztadatok
    betöltését és szükség esetén a tiszta visszaállítást automatizálni, hogy
    a tesztek ne függjenek korábbi futások sorrendjétől vagy maradványadataitól.
  - [ ] A tesztjelentésben rögzíteni a használt seed/init adatkészlet
    verzióját vagy forráscommitját, valamint az image-digesteket, amelyekkel
    az adott kiadás ellenőrzése történt.
  - [x] A tesztjelentéseket, buildnaplókat és az artifact-azonosítókat
    CI-artifactként feltölteni, valamint sikeres teljes futáskor összesített
    CI-jelentést készíteni; coverage-mérés ebben a projektfázisban nincs
    bevezetve.
  - [ ] A workflow-ban különválasztani a gyors, forrásból futó unit
    visszajelzést és a kiadáskaput jelentő, artifactból futó rendszer-
    ellenőrzést; sikertelen kiadási teszt esetén a deploy ne indulhasson.
  - [x] A 4. gyakorlati anyag módszerét követni: azonosított forrás,
    reprodukálható függőségtelepítés, automatikus ellenőrzési lépések,
    értelmezett hibakód és megőrzött artifact. Az ott bemutatott Python-,
    Ruff- és `unittest`-példákat nem kell átvenni; a restaurant projektben
    ezek megfelelői a meglévő npm-, Angular- és Node.js-eszközök.
  - [x] A CI teszt- és buildkimeneteit futásonként egyedi nevű artifactként,
    14 napos megőrzéssel feltölteni, egyetlen aggregált Step Summary-t és
    összesített CI-jelentést készíteni, valamint a felhasználási céljukat a
    [README_CI.md](docs/projectdocuments/03-automated-tests-and-ci/README_CI.md)
    fájlban dokumentálni.
  - **Tananyag:** [4. gyakorlat – Continuous Integration](docs/devops/w04_demo-repo/04-continuous-integration.md)

## 3. DevSecOps, artifactok és titokkezelés

> Ez a következő fejlesztési blokk. A mostani automatizált tesztelési és CI
> feladatban nem kell a titokkezelést, a secret scanninget, a registry-
> hitelesítő adatok kialakítását vagy a digitális aláírást megvalósítani.
> Ezeket a kapcsolódó artifact- és CI-interfészek fenntartása mellett a
> DevSecOps-blokkban kell kidolgozni. A CI-ban már megőrzött tesztlogok és
> buildkimenetek diagnosztikai artifactok; önmagukban nem jelentenek
> kiadási image-et, biztonsági vizsgálatot, SBOM-ot vagy ellenőrzött
> kiadási láncot. A már elkészült részfeladatok jelölése `[x]`, a még
> ellenőrzésre vagy manuális beállításra váró feladatok jelölése `[ ]`.

- [x] **Automatizált biztonsági vizsgálatok és döntési kapu**
  - [x] A CI-ban meghatározni és dokumentálni a vizsgálatok hatókörét:
    forráskód és titokkeresés, frontend- és backend-függőségek, valamint a
    kiadási image-ek vizsgálata. A kiválasztott eszközöket és verzióikat
    indokolni; a tananyagban bemutatott Trivy használható, de nem kötelező.
  - [ ] A vizsgálati jelentéseket az ellenőrzött commithez, futáshoz és –
    image-vizsgálat esetén – a pontos image-digesthez kötni, és CI-artifactként
    megőrizni. A jelentés ne tartalmazzon kiolvasható titokértéket.
  - [x] A találatokat értékelni, a blokkolási szabályt és az esetleges
    kivétel indoklását dokumentálni. A sikertelen vagy be nem fejezett
    vizsgálat ne számítson sikeres, találatmentes futásnak.
  - [ ] Legalább egy találatos vagy hibás vizsgálati esettel igazolni, hogy a
    kapu blokkol, a javítás vagy indokolt kivétel után pedig új vizsgálat
    készül.
  - **Tananyag:** [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md)
- [x] **SBOM és kiadási artifactok**
  - [x] A kiadási artifactok előállításának és tárolásának módját kiválasztani
    és indokolni; a frontend- és backend-image-et a CI-ban azonosítható
    kiadási artifactként létrehozni. A tárolási hely, hozzáférés és
    megőrzési idő igazodjon a projekt méretéhez és a későbbi felhasználáshoz.
  - [ ] Minden kiadási image-hez CycloneDX vagy SPDX formátumú SBOM-ot
    készíteni az elkészült image tényleges tartalmából, és azt az image
    digestjéhez kötni. A manifest- vagy lockfile-alapú leltár kiegészítő
    bizonyíték lehet, de ne helyettesítse az image SBOM-ját.
  - [x] A kiadási image-et egyszer előállítani, majd ugyanazon az artifacton
    futtatni a hozzá tartozó vizsgálatokat és kiadási ellenőrzéseket; a
    forrás commitját, CI-futását, image-digestjét, SBOM-ját és vizsgálati
    eredményeit visszakereshetően összekapcsolni.
  - [x] Dokumentálni az artifactok célját, azonosítását, hozzáférését,
    megőrzési idejét és azt, hogy az ellenőrzések után mely artifact vihető
    tovább. A mozgó tag önmagában ne legyen elegendő kiadási azonosító.
  - **Tananyag:** [4. gyakorlat – Continuous Integration](docs/devops/w04_demo-repo/04-continuous-integration.md),
    [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md),
    [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)

- [ ] **Titokkezelés**
  - [x] A helyi fejlesztői mintakonfigurációt, a nem érzékeny tesztértékeket és
    a valódi hozzáférési titkokat elkülöníteni; valódi titok ne kerüljön
    repositoryba, image-be, logba, jelentésbe vagy AI-kérésbe.
  - [x] A titokkeresést CI-ba kötni, a vizsgált tartományt és a riasztás
    kezelését dokumentálni; a teszteléshez kizárólag felismerhetően hamis
    értékeket használni.
  - [ ] A CI-hoz szükséges valódi hitelesítő adatokat a platform titokkezelőjében
    tárolni, jogosultságukat a legszükségesebbre korlátozni, és a logokban,
    artifactokban való megjelenésüket elkerülni. Titokszivárgás esetére a
    visszavonás és csere lépéseit is rögzíteni.
  - **Tananyag:** [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md),
    [9. gyakorlat – Konfigurációkezelés és automatizálás](docs/devops/w09_demo-repo/09-konfiguraciokezels-es-automatizalas.md)

- [ ] **Artifact-integritás és aláírás**
  - [x] Az artifactokat tartalom szerinti digesttel azonosítani, az átadáskor
    ellenőrizni, és az eredményt a kiadási bizonyítékokhoz kötni.
  - [ ] Eldönteni és dokumentálni, hogy a projekt kiadási útvonalán indokolt-e
    digitális aláírás. Ha igen, az aláírást CI-ban ellenőrizhetően elkészíteni,
    az ellenőrzést reprodukálni, a kulcsot vagy aláíró identitást pedig
    biztonságosan kezelni; ha nem, az indoklást és az alkalmazott
    integritás-ellenőrzést rögzíteni.
  - **Tananyag:** [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md)

- [x] **A 04-es értékelési dokumentáció és bizonyíték**
  - [x] A döntéseket, hatókört, reprodukciós lépéseket, korlátokat és
    ellenőrizhető eredményeket a
    [04-artifacts-and-security dokumentációban](docs/projectdocuments/04-artifacts-and-security/)
    rögzíteni, a többi értékelési terület dokumentációjához igazodó
    szerkezettel.
  - **Elfogadási feltétel:** a CI a megfelelő forrásra és kiadási artifactra
    futtatja a biztonsági vizsgálatokat; a sikertelen vizsgálat nem ad
    sikeres kiadási eredményt; az image SBOM-ja és a vizsgálati jelentések
    azonosítható artifacthoz kapcsolódnak; a titkok kezelése és az
    integritás-ellenőrzés bizonyítható; az esetleges aláírásról indokolt
    döntés születik.
  - **Tananyag:** [4. gyakorlat – Continuous Integration](docs/devops/w04_demo-repo/04-continuous-integration.md),
    [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md),
    [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)

## 4. Hálózat és szolgáltatáselérés

- [ ] **Alkalmazási útvonal dokumentálása**
  - [ ] A kliens, reverse proxy, backend és MongoDB közötti névfeloldást,
    portokat, protokollokat és forgalmi irányokat rögzíteni.
  - [ ] A publikus és belső végpontokat, valamint a health/readiness útvonalakat
    elkülöníteni.
  - [ ] A hibás DNS-, port-, proxy- és TLS-helyzetekhez diagnosztikai eljárást
    és bizonyítékot készíteni.
  - **Tananyag:** [3. gyakorlat – Hálózatok DevOps szemmel](docs/devops/w03_demo-repo/03-halzatok-devops-szemmel.md)

## 5. Kubernetes-alapú deklaratív telepítés

- [ ] **Kubernetes erőforrások**
  - [ ] Frontend-, backend- és adatbázis-komponensekhez a szükséges
    Deployment/StatefulSet, Service és konfigurációs erőforrásokat létrehozni.
  - [ ] ConfigMap és Secret használatával a konfigurációt és a titkokat
    elkülöníteni.
  - [ ] Readiness-, liveness- és szükség esetén startup-probe-okat megadni.
  - [ ] Erőforrásigényeket, limiteket, security contextet és image policy-t
    beállítani.
  - [ ] A tartós MongoDB-adat kezelését és a volume-ok életciklusát
    dokumentálni.
  - **Tananyag:** [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md)
- [ ] **Kubernetes működési bizonyíték**
  - [ ] Tiszta klaszterben telepítést, szolgáltatáselérést, probe-okat és
    példánypótlást bemutatni.
  - [ ] `kubectl` állapot-, esemény- és naplóvizsgálatot rögzíteni sikeres és
    hibás állapotban is.
  - **Tananyag:** [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md)

## 6. Helm, GitOps és kiadáskezelés

- [ ] **Helm chart és környezetek**
  - [ ] A Kubernetes-erőforrásokat Helm chartba szervezni.
  - [ ] Fejlesztői és éles jellegű környezethez külön values- és konfigurációs
    stratégiát készíteni, titkok megosztása nélkül.
  - [ ] A renderelt manifestet és a tényleges klaszterállapotot CI-ban
    ellenőrizni.
  - **Tananyag:** [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)
- [ ] **GitOps és Argo CD**
  - [ ] A Gitben tárolt kívánt állapothoz Argo CD Application-konfigurációt
    készíteni.
  - [ ] Sync, self-heal, prune, health és drift-ellenőrzési viselkedést
    tudatosan beállítani és dokumentálni.
  - [ ] CI-ból csak ellenőrzött, azonosítható image-verzió kerüljön a
    deployment-forrásba; a futtatást a GitOps folyamat végezze.
  - **Tananyag:** [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)
- [ ] **Verzióváltás és rollback**
  - [ ] Sikeres kiadást, hibás kiadást, visszaállítást és utólagos
    működésellenőrzést végrehajtani.
  - [ ] A kiadásazonosítót, image digestet, Helm-revíziót és bizonyítékot
    összekapcsolni.
  - **Tananyag:** [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)

## 7. IaC és konfigurációautomatizálás

- [ ] **OpenTofu infrastruktúra mint kód**
  - [ ] A választott klaszter-, hálózati-, tárolási- és környezeti erőforrásokat
    deklarálni.
  - [ ] `plan`, változás-jóváhagyás, state-kezelés, locking és state-ben
    megjelenő érzékeny adatok kezelésének folyamatát dokumentálni.
  - [ ] Az infrastruktúra létrehozásának és megszüntetésének ismételhetőségét
    ellenőrizni.
  - **Tananyag:** [8. gyakorlat – IaC, Felhő alapok](docs/devops/w08_demo-repo/08-iac-felho-alapok.md)
- [ ] **Ansible konfigurációkezelés**
  - [ ] A vezérlőgép, célpontok, inventory, playbookok és változók szerkezetét
    kialakítani.
  - [ ] A szükséges konfigurációs lépéseket idempotens modulokkal leírni.
  - [ ] Ansible Lintet, ellenőrző futást és második, változásmentes futást
    bizonyítékként megőrizni.
  - [ ] Érzékeny változókat Ansible Vaulttal vagy a választott biztonságos
    titokkezelővel kezelni.
  - **Tananyag:** [9. gyakorlat – Konfigurációkezelés és automatizálás](docs/devops/w09_demo-repo/09-konfiguraciokezels-es-automatizalas.md)

## 8. Megfigyelhetőség és szolgáltatási célok

- [ ] **Metrikák és naplózás**
  - [ ] A backend health, kérés, hibaarány, késleltetés és foglalási
    üzleti eseményeihez mérhető jeleket kijelölni.
  - [ ] Strukturált, titokmentes és diagnosztikára használható naplózást
    kialakítani.
  - [ ] A frontend, backend, Kubernetes és adatbázis releváns állapotát
    összekapcsolhatóan megfigyelni.
  - [ ] A választott Prometheus- és Grafana-alapú, vagy azzal egyenértékű
    metrika- és dashboardmegoldást működő és hibás állapotban is ellenőrizni.
  - **Tananyag:** [3. gyakorlat – Hálózatok DevOps szemmel](docs/devops/w03_demo-repo/03-halzatok-devops-szemmel.md),
    [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md)
- [ ] **Dashboard, SLI és SLO**
  - [ ] Legalább egy rendelkezésre állási, egy késleltetési és egy üzleti
    folyamatra vonatkozó SLI-t definiálni.
  - [ ] Az SLO-k célértékét, mérési ablakát, hibaköltségét és riasztási
    értelmezését dokumentálni.
  - [ ] Dashboardot és reprodukálható lekérdezéseket készíteni, majd
    működő és hibás állapotban is bizonyítékot gyűjteni.
  - **Tananyag:** [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md),
    [8. gyakorlat – IaC, Felhő alapok](docs/devops/w08_demo-repo/08-iac-felho-alapok.md)

## 9. Megbízhatóság és helyreállítás

- [ ] **Hiba- és helyreállítási folyamat**
  - [ ] Legalább egy felhasználói hibaútvonalat (például kapacitáshiányos
    foglalást) automatizáltan ellenőrizni.
  - [ ] Legalább egy üzemeltetési hibát előidézni, behatárolni, javítani és
    új bizonyítékkal igazolni.
  - [ ] A sikertelen kiadásból történő rollbacket és a működő szolgáltatás
    ellenőrzését rögzíteni.
  - **Tananyag:** [4. gyakorlat – Continuous Integration](docs/devops/w04_demo-repo/04-continuous-integration.md),
    [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md),
    [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)
- [ ] **MongoDB mentés és visszaállítás**
  - [ ] A mentési gyakoriságot, tárolási helyet, adatvédelmi szempontokat és
    felelősségi határt meghatározni.
  - [ ] Tesztadatot menteni, sérült vagy elveszett állapotot szimulálni,
    visszaállítani, majd az adatok és az alkalmazás működését ellenőrizni.
  - [ ] A helyreállítási idő- és adatvesztési célokat (RTO/RPO) dokumentálni.
  - **Tananyag:** [8. gyakorlat – IaC, Felhő alapok](docs/devops/w08_demo-repo/08-iac-felho-alapok.md)
- [ ] **Terhelésvizsgálat és incidenselemzés**
  - [ ] A kritikus foglalási és szolgáltatáselérési útvonalakon reprodukálható
    terhelésvizsgálatot futtatni, a terhelési célértékeket és eredményeket
    rögzíteni.
  - [ ] Egy incidensről hibáztatásmentes utóelemzést készíteni, amely a
    tünetet, hatást, behatárolást, helyreállítást és megelőző intézkedéseket
    is tartalmazza.
  - **Tananyag:** [12. hét – Megbízhatóság, terhelésvizsgálat és helyreállítás](docs/devops/README.md)

## 10. Dokumentáció és beadási bizonyítékok

- [ ] **Architektúra- és döntési dokumentáció**
  - [ ] Az alkalmazás, CI, registry, Kubernetes, GitOps, IaC,
    konfigurációkezelés és megfigyelhetőség kapcsolatát leírni.
  - [ ] Minden technológiai választást a rendszer igényeivel, költségével és
    fenntarthatóságával indokolni.
  - [ ] A kész és a még hiányzó követelményeket bizonyíték alapján
    megkülönböztetni.
  - **Tananyag:** [1. gyakorlat – Git és AI-támogatott fejlesztés](docs/devops/w01_demo-repo/01-git-es-ai-tamogatott-fejlesztes.md),
    [8. gyakorlat – IaC, Felhő alapok](docs/devops/w08_demo-repo/08-iac-felho-alapok.md)
- [ ] **AI-használat szakmai dokumentációja**
  - [ ] Az AI által támogatott feladatokat, ellenőrzési módszert és a
    jóváhagyott/elutasított javaslatok indokait röviden rögzíteni.
  - [ ] Bizonyítani, hogy valódi titok vagy hozzáférési adat nem került
    AI-eszközbe.
  - **Tananyag:** [1. gyakorlat – Git és AI-támogatott fejlesztés](docs/devops/w01_demo-repo/01-git-es-ai-tamogatott-fejlesztes.md)
- [ ] **Beadási ellenőrző lista**
  - [ ] A README tiszta környezetből követhető reprodukciós útmutatót tartalmaz.
  - [ ] A CI, security, SBOM, deployment, observability és recovery
    bizonyítékai elérhetők és visszakereshetők.
  - [ ] A repository nem tartalmaz valódi titkokat.
  - [ ] Legalább 30 pontnyi követelmény teljesítése bizonyítható.
  - [ ] A beadási határidő és a végső ellenőrzés megtörtént.
  - **Tananyag:** valamennyi, a feladathoz kapcsolódó [DevOps órai anyag](docs/devops/README.md)

## Függőségi sorrend

1. A hatókör, architektúra és technológiai döntések rögzítése.
2. A helyi környezet felmérése, a repository áttekinthetőségének és a helyi
   reprodukció dokumentációjának stabilizálása.
3. Automatizált tesztek és CI elkészítése.
4. DevSecOps-vizsgálatok, artifactok és SBOM hozzáadása.
5. Kubernetes-erőforrások és a tartós adatkezelés létrehozása, a helyi
   reprodukcióra építve.
6. Helm, GitOps, környezetek és rollback kialakítása.
7. OpenTofu- és Ansible-folyamatok bekötése.
8. Megfigyelhetőség, SLI/SLO, mentés és helyreállítás bizonyítása.
9. Dokumentáció, AI-használati összegzés és végső beadási ellenőrzés.
