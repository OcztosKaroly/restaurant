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
  - [ ] A Docker Compose helyi, a Kubernetes pedig beadási/üzemeltetési
    telepítési célként való használatát dokumentálni.
  - [ ] Az alkalmazás méretéhez illő Kubernetes-, Helm-, GitOps-, OpenTofu- és
    Ansible-scope-ot kijelölni; a szükségtelen összetettséget kerülni.
  - **Tananyag:** [6. gyakorlat – Kubernetes alapok](docs/devops/w06_demo-repo/06-kubernetes-alapok.md),
    [7. gyakorlat – Kubernetes kiadáskezelés](docs/devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md),
    [8. gyakorlat – IaC, Felhő alapok](docs/devops/w08_demo-repo/08-iac-felho-alapok.md),
    [9. gyakorlat – Konfigurációkezelés és automatizálás](docs/devops/w09_demo-repo/09-konfiguraciokezels-es-automatizalas.md)

## 1. Helyi reprodukció és konténerizálás

- [ ] **Docker image-ek ellenőrzése és karbantartása**
  - [ ] A frontend- és backend-image-ek reprodukálható buildjét, verziózását és
    nem root futását ellenőrizni.
  - [ ] A build contextet, rétegeket, függőségeket és szükséges runtime
    fájlokat dokumentálni.
  - [ ] A titkokat és környezetspecifikus értékeket kizárni az image-ből.
  - **Tananyag:** [2. gyakorlat – Docker és Docker Compose](docs/devops/w02_demo-repo/02-docker-es-docker-compose.md),
    [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md)
- [ ] **Compose-alapú fejlesztői környezet**
  - [ ] A frontend, backend és MongoDB indulási sorrendjét, healthcheckjeit,
    hálózatát, volume-jait és portjait ellenőrizni.
  - [ ] `.env.example` és titokmentes indítási dokumentáció készítése.
  - [ ] Tiszta környezetből a build, indítás, healthcheck és leállítás
    bizonyítékát megőrizni.
  - **Tananyag:** [2. gyakorlat – Docker és Docker Compose](docs/devops/w02_demo-repo/02-docker-es-docker-compose.md),
    [3. gyakorlat – Hálózatok DevOps szemmel](docs/devops/w03_demo-repo/03-halzatok-devops-szemmel.md)

## 2. CI és automatizált ellenőrzések

- [ ] **Git-alapú munkafolyamat**
  - [ ] Branch-, commit-, review- és változáskövetési szabályokat kialakítani.
  - [ ] A jelentős változásokhoz kapcsolódó technikai bizonyítékokat a
    repositoryban vagy a CI artifactjaiban megőrizni.
  - [ ] Az AI-javaslatok elfogadását vagy elutasítását ellenőrzéssel
    alátámasztani.
  - **Tananyag:** [1. gyakorlat – Git és AI-támogatott fejlesztés](docs/devops/w01_demo-repo/01-git-es-ai-tamogatott-fejlesztes.md)
- [ ] **GitHub Actions CI workflow**
  - [ ] Frontend- és backend-függőségek reprodukálható telepítése.
  - [ ] Statikus ellenőrzés, build és automatizált tesztek futtatása.
  - [ ] Legalább egy teljes felhasználói folyamat és egy hiba- vagy
    helyreállítási útvonal automatizált ellenőrzése.
  - [ ] A lépések függőségeit, readiness-várakozását és hibakódjait úgy
    beállítani, hogy a hibás futás sikertelen legyen.
  - [ ] Build- és tesztkimeneteket artifactként feltölteni, a logokat
    diagnosztikára használhatóan megőrizni.
  - **Tananyag:** [4. gyakorlat – Continuous Integration](docs/devops/w04_demo-repo/04-continuous-integration.md)

## 3. DevSecOps, artifactok és titokkezelés

- [ ] **Sérülékenységi és titokvizsgálat**
  - [ ] Forrás-, függőség- és konténerimage-vizsgálatot beépíteni a CI-ba.
  - [ ] A Trivy találatait reprodukálható formában, kilépési kóddal és
    artifactként kezelni.
  - [ ] A demonstrációs és valódi titkokat szétválasztani; valódi titok ne
    kerüljön Gitbe, logba, image-be vagy AI-kérésbe.
  - **Tananyag:** [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md)
- [ ] **SBOM és artifact-életciklus**
  - [ ] CycloneDX vagy SPDX formátumú SBOM-ot készíteni a kiadási artifactokhoz.
  - [ ] Az image digestjét, verzióját, SBOM-ját és vizsgálati jelentését
    összekapcsolhatóan megőrizni.
  - [ ] A CI artifactok megőrzési idejét és felhasználási célját dokumentálni.
  - **Tananyag:** [4. gyakorlat – Continuous Integration](docs/devops/w04_demo-repo/04-continuous-integration.md),
    [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md)
- [ ] **Artifact-integritás és digitális aláírás**
  - [ ] A kiadási artifactok integritását ellenőrizhető digesttel és a
    választott kiadási folyamatban digitális aláírással vagy aláírási
    alternatívával biztosítani.
  - [ ] Az aláírás- vagy integritás-ellenőrzést CI-ban reprodukálhatóan
    lefuttatni, a bizonyítékot az artifact verziójához kötni, a privát
    kulcsot pedig titokként kezelni.
  - **Tananyag:** [5. gyakorlat – DevSecOps](docs/devops/w05_demo-repo/05-devsecops.md)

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
2. Docker/Compose és hálózati alapok stabilizálása.
3. Automatizált tesztek és CI elkészítése.
4. DevSecOps-vizsgálatok, artifactok és SBOM hozzáadása.
5. Kubernetes-erőforrások és a tartós adatkezelés létrehozása.
6. Helm, GitOps, környezetek és rollback kialakítása.
7. OpenTofu- és Ansible-folyamatok bekötése.
8. Megfigyelhetőség, SLI/SLO, mentés és helyreállítás bizonyítása.
9. Dokumentáció, AI-használati összegzés és végső beadási ellenőrzés.
