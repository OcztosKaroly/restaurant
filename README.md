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

## Helyi Kubernetes-környezet

A közös Kubernetes-belépési pont alapértelmezésben a `prod` környezetet
indítja vagy takarítja:

```powershell
.\start.ps1
.\cleanup.ps1
```

Fejlesztési vagy tesztkörnyezethez használd a kapcsolót:

```powershell
.\start.ps1 --dev
.\start.ps1 --test
.\cleanup.ps1 --dev
.\cleanup.ps1 --test
```

Git Bashből ugyanez:

```bash
./start.sh [--dev|--test|--prod] [--metrics]
./cleanup.sh [--dev|--test|--prod]
```

A megfigyelhetőségi felületeket a fejlesztői környezettel együtt is
elindíthatod:

```powershell
.\start.ps1 --dev --metrics
```

Git Bashből: `./start.sh --dev --metrics`. A parancs a Grafana, Prometheus és
backend-metrikák port-forwardját is elindítja a csak helyi `127.0.0.1`
címeken, a háttérben. A parancs visszatér, a terminál szabadon használható.
A port-forwardokat `./stop.sh --dev` vagy `./cleanup.sh --dev` állítja le
(PID-fájl és naplók: `tmp/`).

A `--dev` indítás mindkét helyi image-et újraépíti és betölti a Kind
klaszterbe, majd újraindítja a backend- és frontend-Deploymenteket. Ez
biztosítja, hogy az új, változatlan `:dev` címkéjű image-ek a már létező
klaszterben is ténylegesen fusson; az adatbázis PVC-je ettől nem törlődik.

A megfigyelhetőségi panelek bemutatásához korlátozott, helyi szimulált
forgalom indítható:

```powershell
.\scripts\simulate-traffic.ps1
.\scripts\simulate-traffic.ps1 -Count 50
```

Git Bashből:

```bash
bash ./scripts/simulate-traffic.sh
bash ./scripts/simulate-traffic.sh 50
```

Alapértelmezésben 25 ismétlés fut. Mindegyik egy katalógus-GET kérést és egy
szándékosan érvénytelen foglalási POST-ot küld a `127.0.0.1:7400` helyi
alkalmazásnak; az utóbbit a szerver 400-as validációs válasszal visszautasítja,
nem hoz létre foglalást. A darabszám 1 és 1000 közé állítható. A szimulátor
nem teljesítményteszt, és az általa generált mintákat a dashboard az egyéb
helyi forgalommal együtt mutatja.

A futó környezet ideiglenes leállításához használd a `stop` parancsot. Ez nem
törli a namespace-t, a PVC-ket vagy a Secret-eket:

```powershell
.\stop.ps1 [--dev|--test|--prod]
```

```bash
./stop.sh [--dev|--test|--prod]
```

A `cleanup --dev` ettől eltérően törli a teljes `restaurant-dev` Kind
klasztert. Ezzel együtt eltűnik a restaurant Helm release, az alkalmazás,
MongoDB, Argo CD, Prometheus, Grafana, kube-state-metrics és a klaszteren belüli
PVC-adatok is. A cleanup ezt a törlési hatókört a parancs kimenetében is jelzi.

## Kiadási verzió és meglévő release kezelése

Helyes új release készítéséhez módosítani kell:<br>
- [VERSION](VERSION) fájlt

A kiadás alkalmazásverzióját a gyökérbeli `VERSION` fájl tartalmazza
`vMAJOR.MINOR.PATCH` alakban, például `v1.0.1`. A CI ezt használja
Git-tagként, GHCR image-tagként és GitHub Release azonosítóként. A verzió
megváltoztatása nélkül nem tekinthető új kiadásnak.

Ha a `VERSION` értékéhez már tartozik Git tag vagy GitHub Release, a CI nem
írja felül, nem tölti fel újra az artifactokat, és `Release skipped` jelzést
ad. Ilyenkor növeld a `VERSION` értékét, például `v1.2.1` értékre, majd indíts
új kiadást. A projektben nincs release-felülírási vagy `force` funkció.

## Dokumentáció

Az egyes feladatrészek megoldási menete, döntései és ellenőrzési
bizonyítékai a `docs/projectdocuments/` megfelelő részterületein találhatók:

| Feladatrész | Dokumentáció |
|---|---|
| Előkészítés és projekttervezés | [00-preparations](docs/projectdocuments/00-preparations/README.md) |
| Architektúra és egy főre méretezés | [01-single-person-architecture](docs/projectdocuments/01-single-person-architecture/README.md) |
| Helyi környezet és repository | [02-local-env-and-repository](docs/projectdocuments/02-local-env-and-repository/README.md) |
| Tesztek és CI | [03-automated-tests-and-ci](docs/projectdocuments/03-automated-tests-and-ci/) |
| Artifactok, biztonság és SBOM | [04-artifacts-and-security](docs/projectdocuments/04-artifacts-and-security/) |
| Kubernetes és Helm | [05-kubernetes](docs/projectdocuments/05-kubernetes/README_KUBERNETES.md) |
| GitOps és kiadáskezelés | [06-gitops](docs/projectdocuments/06-gitops/README_GITOPS.md) |
| IaC és reprodukálhatóság | [07-iac-and-reproducibility](docs/projectdocuments/07-iac-and-reproducibility/README_IAC_AND_REPRODUCIBILITY.md) |
| Megfigyelhetőség és SLI/SLO | [08-observability-and-sli-slo](docs/projectdocuments/08-observability-and-sli-slo/README_OBSERVABILITY_AND_SLI_SLO.md) |
| Megbízhatóság és helyreállítás | [09-reliability-and-recovery](docs/projectdocuments/09-reliability-and-recovery/README_RELIABILITY_AND_RECOVERY.md) |
| AI-támogatott munkafolyamat | [10-ai-workflow](docs/projectdocuments/10-ai-workflow/README_AI_WORKFLOW.md) |

- [DevOps projektkövetelmények](PROJEKTKOVETELMENY.md) – az értékelési és
  beadási elvárások;
- [TODO.md](TODO.md) – részfeladatok, függőségek és elfogadási feltételek;
- [Helyi környezet és repository dokumentációja](docs/projectdocuments/02-local-env-and-repository/README.md) –
  a jelenlegi Kubernetes-alapú helyi futtatás, a repository-szerkezet és az
  ellenőrzési bizonyítékok;
- [Kubernetes-üzemeltetés és kiadáskezelés dokumentációja](docs/projectdocuments/05-kubernetes/README_KUBERNETES.md) –
  környezetek, Helm, Argo CD/GitOps, digest- és rollback-bizonyítékok;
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
- [IaC, konfigurációkezelés és reprodukálhatóság](docs/projectdocuments/07-iac-and-reproducibility/README_IAC_AND_REPRODUCIBILITY.md) –
  a jelenlegi állapotfelmérés, a réteghatárok és az 5 pontos követelmény
  teljesítésének kezdeménye;
- [Archivált korábbi projektanyagok](docs/archiv/) – a korábbi projekt
  történeti dokumentációja.

Az archivált anyagok a korábbi tárgy követelményeihez készültek. Az aktuális
projekt szempontjából az új projektkövetelmény, a jelenlegi alkalmazás és a
gyökérben található TODO az irányadó.
