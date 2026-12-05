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
- [x] **Technológiai döntések indoklása**
  - [x] A korábbi Docker Compose- és Docker-konfiguráció, valamint a jelenlegi
    Kubernetes-alapú telepítés határát dokumentálni. A Kubernetes a jelenlegi
    aktív futtatási célplatform.
  - [x] A már nem használt Compose-alapú telepítési elemeket és változatokat
    archiválni, nem törölni. Az archivált fájlok a
    `docs/archiv/programrendszerek-fejlesztese/` könyvtárban, `.archived`
    kiterjesztéssel találhatók.
  - [x] A helyi Kubernetes-dev-klaszterhez a 6. heti tananyaggal összhangban
    a `kind` használatát választani. Ez helyi, egy node-os működési és
    reprodukciós bizonyítékot ad; a projekt nem követel meg többgépes vagy
    felhős prod-klasztert.
  - [x] Az alkalmazás méretéhez illő Kubernetes-, Helm-, GitOps-, OpenTofu- és
    Ansible-scope-ot kijelölni; a szükségtelen összetettséget kerülni.
  - **Tananyag:** [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md),
    [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md),
    [8. gyakorlat – IaC, Felhő alapok](docs/devops/w08_demo-repo/08-iac-felho-alapok.md),
    [9. gyakorlat – Konfigurációkezelés és automatizálás](docs/devops/w09_demo-repo/09-konfiguraciokezels-es-automatizalas.md)

## 1. Reprodukálható helyi környezet és áttekinthető repository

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
  - [x] A README-ben a jelenlegi Kubernetes-futtatási útvonalat és a hozzá
    tartozó gyökérszintű parancsokat rögzíteni.
  - [x] A gyökérben és a részprojektekben lévő `package.json` és lockfile-ok
    szerepét, valamint a szükséges Node.js és npm verzióját rögzíteni.
  - **Elfogadási feltétel:** egy új közreműködő tiszta checkoutból meg tudja
    állapítani, mely fájlok tartoznak az alkalmazáshoz, melyek a projekt saját
    dokumentációjához, melyek tananyagok, és hol kell a módosításokat
    elvégezni. **Állapot:** teljesített.

- [x] **Környezet- és konfigurációkezelés**
  - [x] A Kubernetes ConfigMap- és Secret-stratégiát, valamint a lokális
    runtime Secret automatikus létrehozását dokumentálni.
  - [x] A Kubernetes-konfiguráció használatát és a valódi titkok repositoryból
    való kizárását dokumentálni.
  - [x] A fejlesztői seedadatok, a MongoDB-adat és a feltöltések PVC-életciklusát
    leírni, beleértve a stop, start és cleanup műveleteket.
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

- [x] **Automatizált biztonsági vizsgálatok és döntési kapu**
  - [x] A CI-ban meghatározni és dokumentálni a vizsgálatok hatókörét:
    forráskód és titokkeresés, frontend- és backend-függőségek, valamint a
    kiadási image-ek vizsgálata. A kiválasztott eszközöket és verzióikat
    indokolni; a tananyagban bemutatott Trivy használható, de nem kötelező.
  - [x] A vizsgálati jelentéseket az ellenőrzött commithez, futáshoz és –
    image-vizsgálat esetén – a pontos image-digesthez kötni, és CI-artifactként
    megőrizni. A jelentés ne tartalmazzon kiolvasható titokértéket.
  - [x] A találatokat értékelni, a blokkolási szabályt és az esetleges
    kivétel indoklását dokumentálni. A sikertelen vagy be nem fejezett
    vizsgálat ne számítson sikeres, találatmentes futásnak.
  - [x] Legalább egy találatos vagy hibás vizsgálati esettel igazolni, hogy a
    kapu blokkol, a javítás vagy indokolt kivétel után pedig új vizsgálat
    készül.
  - **Tananyag:** [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md)
- [x] **SBOM és kiadási artifactok**
  - [x] A kiadási artifactok előállításának és tárolásának módját kiválasztani
    és indokolni; a frontend- és backend-image-et a CI-ban azonosítható
    kiadási artifactként létrehozni. A tárolási hely, hozzáférés és
    megőrzési idő igazodjon a projekt méretéhez és a későbbi felhasználáshoz.
  - [x] Minden kiadási image-hez CycloneDX vagy SPDX formátumú SBOM-ot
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

- [x] **Titokkezelés**
  - [x] A helyi fejlesztői mintakonfigurációt, a nem érzékeny tesztértékeket és
    a valódi hozzáférési titkokat elkülöníteni; valódi titok ne kerüljön
    repositoryba, image-be, logba, jelentésbe vagy AI-kérésbe.
  - [x] A titokkeresést CI-ba kötni, a vizsgált tartományt és a riasztás
    kezelését dokumentálni; a teszteléshez kizárólag felismerhetően hamis
    értékeket használni.
  - [x] A CI-hoz szükséges valódi hitelesítő adatokat a platform titokkezelőjében
    tárolni, jogosultságukat a legszükségesebbre korlátozni, és a logokban,
    artifactokban való megjelenésüket elkerülni. Titokszivárgás esetére a
    visszavonás és csere lépéseit is rögzíteni.
  - **Tananyag:** [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md),
    [9. gyakorlat – Konfigurációkezelés és automatizálás](docs/devops/w09_demo-repo/09-konfiguraciokezels-es-automatizalas.md)

- [x] **Artifact-integritás és aláírás**
  - [x] Az artifactokat tartalom szerinti digesttel azonosítani, az átadáskor
    ellenőrizni, és az eredményt a kiadási bizonyítékokhoz kötni.
  - [x] Eldönteni és dokumentálni, hogy a projekt kiadási útvonalán indokolt-e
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

- [x] **Első fejlesztési pont – dev frontend-, backend- és MongoDB-alap**
  - [x] A `restaurant-dev` namespace, a backend ConfigMap és a helyi Secret
    mintája létrejött a `deploy/kubernetes/dev/` alatt.
  - [x] A MongoDB StatefulSet, headless Service, PersistentVolumeClaim és
    readiness/liveness ellenőrzés létrejött.
  - [x] A backend Deployment, Service, konfigurációs Secret-hivatkozások,
    erőforrásigények és `/api/health` probe-ok létrejöttek.
  - [x] A frontend Deployment és Service, valamint a same-origin `/api` és
    `/uploads` proxyútvonal létrejött; a kliens közvetlen `localhost:3000`
    hivatkozásai megszűntek.
  - [x] A backend feltöltési könyvtára külön PersistentVolumeClaimet kapott,
    és a dev-erőforrások Kustomize-ból egyben renderelhetők.
  - [x] A manifesteket valódi dev-klaszterben alkalmazni, a rolloutot és a
    backend health endpointot bizonyítani a `restaurant-dev` kind klaszterben.
    A működési leírás a
    `docs/projectdocuments/05-kubernetes/README_KUBERNETES-MIGRATION.md`
    dokumentumban található.

- [x] **Kubernetes erőforrások**
  - [x] Frontend-, backend- és adatbázis-komponensekhez a szükséges
    Deployment/StatefulSet, Service és konfigurációs erőforrásokat létrehozni.
  - [x] ConfigMap és Secret használatával a konfigurációt és a titkokat
    elkülöníteni.
  - [x] Readiness-, liveness- és szükség esetén startup-probe-okat megadni.
  - [x] Erőforrásigényeket és limiteket beállítani.
  - [x] Security contextet és image policy-t tovább finomítani. A backend
    non-root profilt, az alkalmazási podok seccomp/capability korlátozást,
    a test/prod alkalmazási image-ek pedig kötelező digest-rögzítést kaptak;
    az nginx és MongoDB image-ek szükséges capability-kivételét a chart
    explicit módon tartalmazza.
  - [x] A tartós MongoDB-adat kezelését és a volume-ok életciklusát
    dokumentálni.
  - [x] A Kompose használatát mérlegelni és a kézzel készített manifest mellett
    dönteni. A végleges Kubernetes-erőforrások nem automatikus Kompose-
    kimenetből, hanem a projekt követelményei alapján készültek.
  - [x] A Kompose helyett választott kézi manifesteket rendereléssel,
    klaszteroldali ellenőrzéssel és működési próbával igazolni. A Kompose
    összehasonlító kísérlete nem része a lezárt migráció elfogadási
    feltételeinek.
  - **Tananyag:** [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md)
- [x] **Kubernetes működési bizonyíték**
  - [x] Tiszta dev-klaszterben telepítést, szolgáltatáselérést és probe-okat
    bemutatni.
  - [x] Példánypótlást és a helyi, éleshez hasonló prod-szimuláció működését
    bizonyítani.
  - [x] `kubectl` állapot-, esemény- és naplóvizsgálatot rögzíteni sikeres és
    hibás állapotban is. Az `ImagePullBackOff` hibánál konténernapló még nem
    keletkezik, ezért a Kubernetes eseménynapló a hibabizonyíték.
  - **Tananyag:** [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md)
- [x] A `test` és `prod` Kustomize-környezethez rövid, véges PowerShell- és
  Bash-indító/takarító szkriptek készültek; ezek a saját namespace-t, runtime
  Secretet és szükség esetén a GHCR pull Secretet kezelik.
- [x] A környezetek ideiglenes leállításához közös gyökérszintű `stop.ps1` és
  `stop.sh` parancs készült; ez nem törli a namespace-t vagy a PVC-ket.
- [x] A `test` környezet tényleges klasztertelepítését, smoke- és
  rendszerellenőrzését rögzíteni.
- [x] A `prod` környezet tényleges helyi klasztertelepítését és alap
  smoke-ellenőrzését rögzíteni. Ez nem többgépes vagy felhős prod-bizonyíték.

## 6. Helm, GitOps és kiadáskezelés

- [x] **Helm chart és környezetek**
  - [x] A közös Helm chart szerkezetét, metaadatait és az alkalmazási
    erőforrások sablonjait létrehozni a `deploy/helm/restaurant/` alatt.
  - [x] A `values.dev.yaml`, `values.test.yaml` és `values.prod.yaml`
    bemeneteket létrehozni, a namespace-, image-, konfiguráció-, NodePort-,
    PVC- és erőforrás-eltéréseket láthatóvá tenni.
  - [x] A runtime Secret és a GHCR pull Secret values-fájlokból való kizárását
    rögzíteni.
  - [x] A chartot `helm lint` és mindhárom környezet `helm template`
    renderelésével ellenőrizni.
  - [x] A sikeresen renderelt chartot a gyökérszintű `start.ps1` és `start.sh`
    Helm release-ként használja; a runtime- és GHCR pull Secretek telepítés
    előtt jönnek létre.
  - [x] A gyökérszintű indítók a namespace-ek létrehozását is a Helm
    telepítési folyamatához deklaratívan, `kubectl create namespace
    --dry-run=client -o yaml | kubectl apply -f -` módon kezelik; a korábbi
    Kustomize namespace-manifestek már nem részei az aktív indítási folyamatnak.
  - [x] A megőrzött PVC-k mellett az indítók csak hiányzó runtime Secret esetén
    generálnak új hitelesítési adatokat.
  - [x] A Helm values-séma kötelező mezőkkel, környezet- és portkorlátokkal
    létrejött a chartban.
  - [x] A CI minden futásban Helm lintet és mindhárom környezetre renderelést
    végez, a renderelt manifesteket artifactként megőrzi.
  - [x] A test/prod image-tagjeit és a renderelt Kubernetes
    `app.kubernetes.io/version` címkét a gyökérbeli `VERSION` alapján a
    gyökérszintű indítók és a CI dinamikusan állítják be.
  - [x] A dev Helm-renderelést a korábban használt Kustomize-forrással
    erőforrás- és viselkedésszinten összevetni.
  - [x] A Kustomize aktív alkalmazási fájljait eltávolítani, az aktív
    dokumentációt Helmre aktualizálni, és a `deploy/kubernetes/` alatt csak a
    Helm működéséhez szükséges kind-konfigurációt megtartani.
  - [x] Három elkülönített célkörnyezetet kijelölni: `dev`, `test` és
    `prod`. A Kustomize-előzetes overlayok külön `restaurant-dev`,
    `restaurant-test` és `restaurant-prod` namespace-t használnak; a Helm
    chartban ezt külön values/configuration
    stratégiát és ellenőrzési célt meghatározni; a környezetek ne használjanak
    közös MongoDB-adatot, volume-ot vagy titkot.
  - [x] A dev környezetet fejlesztési próbákra, a test környezetet a
    release-jelölt image-ek és smoke/rendszertesztek ellenőrzésére, a prod
    környezetet pedig a jóváhagyott kiadás futtatására használni. A pontos
    környezetek és a szükséges eltérések legyenek láthatók a
    `values.dev.yaml`, `values.test.yaml` és `values.prod.yaml` bemenetekben,
    nyílt titok tárolása nélkül.
  - [x] A renderelt manifestet és a tényleges klaszterállapotot CI-ban
    ellenőrizni. A `cluster-validation` job sikeresen lefutott, és a
    renderelt manifestet, klaszterállapotot és imageID-ket artifactként
    megőrizte.
  - **Tananyag:** [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)
- [x] **GitOps és Argo CD**
  - [x] A Gitben tárolt kívánt állapothoz dev Argo CD Application-konfigurációt
    készíteni a `deploy/gitops/argocd/restaurant-dev.yaml` fájlban.
  - [x] Az Argo CD komponenseit a helyi kind klaszter `argocd` namespace-ébe
    telepíteni, és az alkalmazás CRD-ket létrehozni.
  - [x] A dev indítókat Argo CD-előfeltétel-ellenőrzéssel kiegészíteni, hogy
    friss kind klaszter esetén automatikusan telepítsék, meglévő klaszternél
    pedig megvárják az Argo CD readiness állapotát.
  - [x] GitHub repository-credentialt biztonságosan létrehozni a helyi Argo CD
    Secretben, majd az Application `Synced` és `Healthy` állapotát bizonyítani.
  - [x] Az Argo CD self-heal működését kontrollált replica-drifttel
    bizonyítani.
  - [x] A prune-ellenőrzést és a kapcsolódó Secret/PVC-védelmet bizonyítani.
  - [x] CI-ból csak ellenőrzött, azonosítható image-verzió kerüljön a
    deployment-forrásba; a futtatást a GitOps folyamat végezze.
  - **Tananyag:** [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)
- [x] **Verzióváltás és rollback**
  - [x] Kontrollált Helm-verzióváltást, visszaállítást és utólagos
    működésellenőrzést végrehajtani a helyi dev klaszterben.
  - [x] Hibás kiadásból történő Helm-visszaállítást és GitOps/Git revert alapú
    helyreállítást is bizonyítani.
  - [x] A kiadásazonosítót, image digestet, Helm-revíziót és bizonyítékot
    összekapcsolni.
  - [x] A verziófogalmakat külön dokumentálni: a gyökérbeli `VERSION`
    alkalmazáskiadási verziója `vMAJOR.MINOR.PATCH` alakban, a Git/GitHub
    azonosítója megegyezik a gyökérbeli `VERSION` `v<major>.<minor>.<patch>`
    értékével, a Helm chart `version`/`appVersion` és az image digest pedig
    külön azonosító. A `VERSION` release-azonosítója
    legyen összekapcsolható, de ne helyettesítse az image digestet vagy a
    Helm-revíziót.
  - [x] Release-előállítás előtt ellenőrizni a Git taget és a GitHub Release-t
    is. Ha a `VERSION` értékéhez már tartozik kiadás, az alapértelmezett
    folyamat ne írja felül, ne töltsön fel újra artifactot, és ne készítsen
    új release-t; a végén egyértelmű, nem hibának álcázott jelzésben közölje,
    hogy a meglévő kiadás miatt nem történt új létrehozás.
  - [x] A release-felülírási útvonalat megszüntetni: meglévő Git tag vagy
    GitHub Release esetén a CI mindig kihagyja a kiadást, és új `VERSION`
    szükséges. Ez az immutable release-ekkel és a reprodukálható
    artifactlánccal összhangban áll.
  - [x] A Kubernetes-kiadás csak a korábban ellenőrzött artifactból és
    digestelt GHCR-image-ből dolgozzon. A Helm/GitOps által használt
    image-digestet a release-manifesthez, a környezethez és a kiadási
    bizonyítékhoz kötni; újrabuildelés ne történjen a biztonsági kapu és a
    telepítés között. A test és a helyi prod ugyanazokat a backend- és
    frontend-digesteket használta.
  - [x] A Kubernetes-bevezetés után a meglévő artifactláncot a deployjal
    összekötni: a release-candidate, security/SBOM, GHCR-publikálás,
    `imagePullSecret`, Helm-renderelés, test-környezetbeli ellenőrzés és
    prod-promóció teljes útját egyetlen visszakereshető
    bizonyítékláncban rögzíteni.
  - **Tananyag:** [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)

## 7. IaC és konfigurációautomatizálás

- [x] **Jelenlegi IaC- és reprodukálhatósági állapot felmérése**
  - [x] A helyi Compose-, mintakonfiguráció- és lockfile-alapú reprodukció
    meglévő bizonyítékait összegyűjteni.
  - [x] A projekt saját OpenTofu- és Ansible-forrásainak hiányát, valamint a
    tananyag és a projekt határát dokumentálni.
  - [x] A további teljesítés réteghatárait és elfogadási feltételeit rögzíteni
    a [07-es IaC- és reprodukálhatósági dokumentációban](docs/projectdocuments/07-iac-and-reproducibility/README_IAC_AND_REPRODUCIBILITY.md).
  - **Állapot:** a felmérés, a réteghatárok és a reprodukciós bizonyítékok
    elkészültek; a részletes bizonyíték a kapcsolódó dokumentációban található.
  - **Tananyag:** [8. gyakorlat – IaC, Felhő alapok](docs/devops/w08_demo-repo/08-iac-felho-alapok.md),
    [9. gyakorlat – Konfigurációkezelés és automatizálás](docs/devops/w09_demo-repo/09-konfiguraciokezels-es-automatizalas.md)

- [x] **5/5 fejlesztési terv és első scope-döntés**
  - [x] A teljesítést mérföldkövekre bontani, minden mérföldkőhöz
    elfogadási bizonyítékot rendelni.
  - [x] Rögzíteni, hogy a Compose helyi környezet, a Kubernetes/Helm/GitOps
    telepítési réteg, az OpenTofu infrastruktúra-életciklus és az Ansible
    csak indokolt host-konfigurációs réteg lehet.
  - [x] A tananyag és az ideiglenes `tmp/`-bizonyíték határát a
    projektforrásoktól elkülöníteni.
  - **Állapot:** elkészült a
    [07-es dokumentáció első scope-része](docs/projectdocuments/07-iac-and-reproducibility/README_IAC_AND_REPRODUCIBILITY.md).

- [x] **OpenTofu infrastruktúra mint kód**
  - [x] A projekt-saját, Compose-tól elkülönített helyi OpenTofu-környezet
    hálózatát, volume-jait, image-eit és konténereit deklarálni.
  - [x] Az OpenTofu- és Docker-provider-verziót, valamint a lokális bemeneti
    fájl és state kizárását rögzíteni.
  - [x] A projekt-saját környezetet sikeresen létrehozni, a backend- és
    frontend-elérést HTTP-ellenőrzéssel igazolni, majd változásmentes plant
    futtatni.
  - [x] A környezetet a lokális, Gitből kizárt változófájllal megszüntetni és
    ugyanabból a deklarációból újralétrehozni.
  - [x] A célkörnyezet felelősségi határát rögzíteni: a helyi Docker-erőforrásokat
    az OpenTofu, a Kubernetes-erőforrásokat a Helm/GitOps réteg kezeli.
  - [x] A `plan`, változás-jóváhagyás, local state-kezelés, párhuzamos futtatási
    korlátozás és state-ben megjelenő érzékeny adatok kezelésének folyamatát
    dokumentálni.
  - [x] Az infrastruktúra létrehozásának és megszüntetésének ismételhetőségét
    ellenőrizni.
  - [x] A GitHub Actions workflow-ban az OpenTofu `init`, `fmt`, `validate` és
    apply nélküli `plan` ellenőrzését automatizálni.
  - [x] A `ci-summary` jobot kötelező aggregate kapuvá tenni: minden szükséges
    job eredményét ellenőrizze, és sikertelen ellenőrzés esetén hibával álljon le.
  - [x] A digestelt Trivy image GHCR-letöltésére hárompróbás, fokozatos várakozású
    retry-t beépíteni az átmeneti registry-hálózati hibák kezelésére.
  - [x] Az OpenTofu CI-jobot a `ci-summary` és a `release-preflight` függőségi
    láncába bekötni, valamint a formázási, validációs és plan-kimeneteket
    titokmentes artifactként megőrizni.
  - [x] Dokumentálni, hogy a CI OpenTofu-plan a Docker provider miatt a
    Docker socketen keresztül éri el a runner Docker daemonját.
  - [x] A test és production release-verziók dokumentációját összehangolni a
    tényleges Helm values állapotával, külön jelölve a promóció előtti stabil
    production release-t.
  - **Tananyag:** [8. gyakorlat – IaC, Felhő alapok](docs/devops/w08_demo-repo/08-iac-felho-alapok.md)
- [x] **Ansible konfigurációkezelési döntés**
  - [x] Az Ansible elhagyását indokolni, mert a projekt célpontja nem saját VM
    vagy host-operációs rendszer, hanem lokális Docker és Kubernetes.
  - [x] Rögzíteni, hogy a konténerek életciklusát az OpenTofu, a Kubernetes
    alkalmazásállapotát pedig a Helm/GitOps réteg kezeli.
  - **Tananyag:** [9. gyakorlat – Konfigurációkezelés és automatizálás](docs/devops/w09_demo-repo/09-konfiguraciokezels-es-automatizalas.md)

## 8. Megfigyelhetőség és szolgáltatási célok

- **Megvalósítási dokumentum:** [08-as megfigyelhetőségi dokumentáció](docs/projectdocuments/08-observability-and-sli-slo/README_OBSERVABILITY_AND_SLI_SLO.md)
- [x] **Metrikák és naplózás**
  - [x] A backend health, kérés, hibaarány, késleltetés és foglalási
    üzleti eseményeihez mérhető jeleket kijelölni.
  - [x] Strukturált, titokmentes és diagnosztikára használható naplózást
    kialakítani.
  - [x] A frontend, backend, Kubernetes és adatbázis releváns állapotát
    összekapcsolhatóan megfigyelni; namespace-szintű kube-state-metrics
    gyűjti a frontend/backend Deployment és Pod állapotát.
  - [x] A helyi fejlesztői monitoring sikeres útját ellenőrizni: Grafana API
    egészséges, dashboard provisionálva, Prometheus-célok elérhetők.
  - [x] A MongoDB-kiesés és helyreállítás monitorozását ellenőrizni:
    readiness, adatbázis-metrika, napló és Prometheus target.
  - **Tananyag:** [10. gyakorlat – Megfigyelhetőség és SRE-alapok](docs/devops/w10_demo-repo/10-megfigyelhetoseg-es-sre-alapok.md),
    [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md)
- [x] **Dashboard, SLI és SLO**
  - [x] Legalább egy rendelkezésre állási, egy késleltetési és egy üzleti
    folyamatra vonatkozó SLI-t definiálni.
  - [x] Az SLO-k célértékét, mérési ablakát, hibaköltségét és riasztási
    értelmezését dokumentálni.
  - [x] Dashboardot és reprodukálható SLI/SLO-lekérdezéseket elkészíteni,
    majd a dashboard és a Prometheus targetek sikeres alapállapotát ellenőrizni.
  - [x] A Grafana dashboardot böngészőben vizuálisan ellenőrizni.
  - [x] A 10. heti tananyaghoz igazodó kérésszám-, p95-késleltetés- és
    5xx-hibaarány-grafikonokat, valamint a scrape-állapotot megjeleníteni.
  - [x] Legalább 20 sikeres API-kéréssel ellenőrizni a rendelkezésreállási
    és késleltetési SLI tényleges Prometheus-értékét.
  - [x] Legalább 20 foglalási művelettel ellenőrizni az üzleti SLI-t:
    az elvárt validációs elutasítások `rejected` kimenetként mérődnek.
  - [x] Integrációs teszttel ellenőrizni, hogy a sikeres foglalás és lemondás
    `success` kimenetként növeli az üzleti metrikát.
  - [x] A 7 napos availability SLI küszöb alatti, 95%-os tesztértékét, valamint
    az 5 percnél `pending` és 5 perc 30 másodpercnél `firing` riasztást a
    `promtool test rules` szintetikus szabálytesztjével ellenőrizni; a frontend-
    replika és a kube-state-metrics hibariasztását is tesztelni, a szabálytesztet
    pedig CI-ban futtatni.
  - [x] Kevés forgalomnál is rögzíteni az első API-kérést: induláskor
    nullaértékű, útvonaltól független kérésszámlálókat regisztrálni, ezekre
    építeni az API-ráta és SLI lekérdezéseit, valamint az összesített
    időtartam-bucketekkel a p95-panelt is; majd a 7400-as frontend-proxyn át
    küldött első `GET` kérés 200-as válaszát, Prometheus mintáját és a szürke
    „Kevés adat” állapotot élőben ellenőrizni. A dev indítóparancs frissíti a
    helyi image-eket futtató backend- és frontend-Podokat is.
  - [x] Helyi forgalomszimulátort készíteni PowerShell- és Bash-változatban:
    alapértelmezett 25, paraméterezhető, legfeljebb 1000 ismétléssel;
    katalógus-GET és validáció előtt elutasított foglalási POST segítségével
    legalább 20 mintát ad az SLI-panelekhez anélkül, hogy foglalást mentene.
    A megvalósítás a 10. heti megfigyelhetőségi anyag tesztforgalom-
    elkülönítési és adatút-ellenőrzési elveit helyi, demonstrációs célra
    alkalmazza; nem teljesítményteszt.
  - [x] A késleltetési SLI számlálóját és nevezőjét ugyanazon jogosult
    időtartam-bucketből számolni; Prometheus-szabályteszttel ellenőrizni a
    4xx forgalom kizárását. Nincs mesterséges felső korlát: 100% fölötti
    eredmény metrika- vagy lekérdezési hibát jelez.
  - **Tananyag:** [10. gyakorlat – Megfigyelhetőség és SRE-alapok](docs/devops/w10_demo-repo/10-megfigyelhetoseg-es-sre-alapok.md)

## 9. Megbízhatóság és helyreállítás

- [x] **Hiba- és helyreállítási folyamat**
  - [x] Legalább egy felhasználói hibaútvonalat (kapacitáshiányos foglalást)
    automatizáltan ellenőrizni; a kapacitástúllépési rendszerteszt a
    visszaállított, izolált alkalmazáson is sikeres.
  - [x] Legalább egy üzemeltetési hibát előidézni, behatárolni, javítani és
    új bizonyítékkal igazolni.
  - [x] A sikertelen kiadásból történő rollbacket és a működő szolgáltatás
    ellenőrzését rögzíteni.
  - **Tananyag:** [4. gyakorlat – Continuous Integration](docs/devops/w04_demo-repo/04-continuous-integration.md),
    [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md),
    [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md),
    [11. gyakorlat – Megbízhatóság, terhelésvizsgálat és incidenselemzés](docs/devops/w11_demo-repo/11-megbizhatosag-terhelesvizsgalat-incidenselemzes.md)
- [x] **MongoDB- és feltöltésmentés, teljes alkalmazás-visszaállítás**
  - [x] A helyi, kézi mentési gyakoriságot, tárolási helyet, adatvédelmi
    határt és felelősséget meghatározni; a mentést Gitből kizárni.
  - [x] MongoDB-t és feltöltéseket menteni; mentés utáni adatvesztést
    szintetikus markerrel szimulálni, izolált scratch tárolókba visszaállítani,
    majd az adatokat és az alkalmazás működését ellenőrizni.
  - [x] A helyi RTO- és RPO-célokat dokumentálni; a PVC-megtartásos MongoDB-
    kiesés service-RTO-ja 87,04 másodperc, a backup-alapú alkalmazás-RTO
    11,714 másodperc, a konzervatív RPO 4,373 másodperc.
  - [x] A MongoDB- és feltöltésarchívum hashét, az adatbázis kollekció- és
    dokumentumszámait, valamint a visszaállított fájlok tartalmát és HTTP-
    kiszolgálását ellenőrizni.
  - **Tananyag:** [11. gyakorlat – Megbízhatóság, terhelésvizsgálat és incidenselemzés](docs/devops/w11_demo-repo/11-megbizhatosag-terhelesvizsgalat-incidenselemzes.md)
- [x] **Terhelésvizsgálat és incidenselemzés**
  - [x] A booking-availability útvonalon reprodukálható, alacsony intenzitású
    terhelésvizsgálatot futtatni, és a kapacitáshiba útvonalat rendszerteszttel
    ellenőrizni; a célértékek és eredmények rögzítettek.
  - [x] Alacsony intenzitású, csak olvasó k6 booking-availability profilt és
    sikeres helyi baseline-mérést készíteni.
  - [x] Ugyanezt a profilt azonos célponttal a kontrollált kiesés és
    helyreállítás alatt, illetve után is lefuttatni és összehasonlítani; az
    eredmény a
    [háromfázisú összehasonlító JSON-ban](docs/projectdocuments/09-reliability-and-recovery/evidence/2026-12-05T12-24-10Z-local-reliability-drill.json)
    és a 09-es dokumentációban szerepel.
  - [x] A helyi MongoDB-kiesési gyakorlatról hibáztatásmentes utóelemzést
    készíteni; a [feljegyzés](docs/projectdocuments/09-reliability-and-recovery/POSTMORTEM_LOCAL_MONGODB_OUTAGE.md)
    a nyitott mérési hiányokat is rögzíti.
  - **Tananyag:** [11. gyakorlat – Megbízhatóság, terhelésvizsgálat és incidenselemzés](docs/devops/w11_demo-repo/11-megbizhatosag-terhelesvizsgalat-incidenselemzes.md)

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
- [x] **AI-használat szakmai dokumentációja**
  - [x] Az AI által támogatott feladatokat, ellenőrzési módszert és a
    jóváhagyott/elutasított javaslatok indokait röviden rögzíteni a
    [központi AI-munkafolyamat-dokumentációban](docs/projectdocuments/10-ai-workflow/README_AI_WORKFLOW.md).
  - [x] Bizonyítani, hogy valódi titok vagy hozzáférési adat nem került
    AI-eszközbe; a dokumentáció a security gate-hez és a konfigurációs
    szabályokhoz kapcsolódó bizonyítékokat is megadja.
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
   reprodukcióra építve; a Kompose-kimenet csak összehasonlítási alap.
6. Helm, a dev/test/prod környezetek, GitOps, az artifactlánc
   Kuberneteshez kapcsolása és rollback kialakítása.
7. OpenTofu- és Ansible-folyamatok bekötése.
8. Megfigyelhetőség, SLI/SLO, mentés és helyreállítás bizonyítása.
9. Dokumentáció, AI-használati összegzés és végső beadási ellenőrzés.
