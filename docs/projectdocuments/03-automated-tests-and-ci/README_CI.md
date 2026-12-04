# Folyamatos integráció

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) értékelési
táblázatának alábbi területét dokumentálja:

> **Automatizált tesztek és folyamatos integráció – 9 pont**

A CI célja, hogy az azonosított forrásváltozást rögzített futtatókörnyezetben,
reprodukálható függőségtelepítéssel, automatikus ellenőrzésekkel és
letölthető futási bizonyítékkal vizsgálja.

## Workflow

A workflow forrása:
[.github/workflows/ci.yml](../../../.github/workflows/ci.yml).

Indítási események:

- `push` a `main` vagy `dev` ágra;
- `pull_request` a `main` vagy `dev` ág ellen.

Azonos ághoz tartozó új futás megszakítja az elavult, még futó CI-futást.
A workflow csak `contents: read` jogosultságot használ.

## Rögzített CI-verziók

| Összetevő | Rögzítés |
|---|---|
| GitHub-hosted runner | `ubuntu-24.04` |
| Node.js | `24.14.0` |
| npm | `11.9.0` |

### Helm chart validáció

A workflow minden futásban külön `helm-validation` jobot indít. Ez a
`deploy/helm/restaurant/` charton `helm lint` ellenőrzést végez, majd a
`values.dev.yaml`, `values.test.yaml` és `values.prod.yaml` értékekkel rendereli
a chartot. A renderelt manifestek a `helm-rendered-manifests-<run-id>`
artifactban maradnak meg.
| MongoDB CI service | `mongo:8.0.17` |
| `actions/checkout` | v6, commit: `d23441a48e516b6c34aea4fa41551a30e30af803` |
| `actions/setup-node` | v6, commit: `249970729cb0ef3589644e2896645e5dc5ba9c38` |
| `actions/upload-artifact` | v6, commit: `b7c566a772e6b6bfb58ed0dc250532a479d7789f` |

Az actionök használata commit-SHA-ra hivatkozik, a megjegyzésben szereplő
főverzió pedig az ember számára olvasható karbantartási információ. Ez
megakadályozza, hogy egy mozgó action-tag észrevétlenül más kódot jelentsen.

## Függőségek reprodukálható telepítése

A frontend és a backend külön npm-projekt. Mindkettőhöz verziókezelt
`package.json` és `package-lock.json` tartozik:

- [server/package.json](../../../server/package.json)
  és [server/package-lock.json](../../../server/package-lock.json);
- [client/package.json](../../../client/package.json)
  és [client/package-lock.json](../../../client/package-lock.json).

A `package-lock.json` fájlok a teljes, tranzitív npm-függőségi feloldást
rögzítik. Az egyes csomagoknál a konkrét verzió, a letöltési `resolved` URL
és az `integrity` hash is szerepel. A `package.json` közvetlen függőségeknél
pontos verziók vannak rögzítve, így a manifest frissítésekor sem nyílik meg
automatikusan egy kompatibilitási tartomány. A CI az `npm ci` paranccsal a
lockfile feloldását telepíti, és eltérés esetén hibával leáll.

A workflow minden jobban:

1. rögzített Node.js-verziót állít be;
2. rögzített npm-verziót telepít;
3. az adott alkalmazási mappában `npm ci` paranccsal telepít;
4. a lockfile alapján futtatja az ellenőrzést.

## Jobok és ellenőrzések

| Job | Ellenőrzés | Megőrzött bizonyíték |
|---|---|---|
| `backend-unit` | Node.js JavaScript-szintaxis-ellenőrzés és `npm test` | szintaxislog, unit tesztlog, CI-metaadat |
| `backend-integration` | 5 integrációs teszt valódi Express- és Mongoose-rétegekkel | integrációs tesztlog, CI-metaadat |
| `frontend-unit` | `npm test -- --watch=false` | frontend unit tesztlog, CI-metaadat |
| `frontend-build` | `npm run build` production konfigurációval | buildlog, CI-metaadat, production build |
| `system-tests` | 11 valódi HTTP-rendszerfolyamat futó backenddel és seedelt MongoDB-vel | backend-log, rendszereszt-log, CI-metaadat |
| `helm-validation` | Helm lint, schema-ellenőrzés és dev/test/prod render | renderelt Helm-manifestek |
| `cluster-validation` | kind klaszterben Helm telepítés, rollout, service és health ellenőrzés | klaszterállapot, imageID és renderelt manifest |

Az integrációs és rendszereszt-job külön MongoDB service-t indít
`mongo:8.0.17` verzióval. Az integrációs teszt a külön
`restaurant_integration`, a rendszereszt pedig a
`restaurant_system` adatbázist használja. Mindkét job service healthcheckje a
`mongosh` segítségével várja meg, hogy a MongoDB kapcsolatra kész legyen.

A `system-tests` job ezen felül elindítja a valódi Node.js backendet, majd
addig vár, amíg a `/api/health/ready` sikeres, és a
`/api/restaurants?limit=50` végpont legalább 10 seedelt éttermet ad vissza. A
backend induló és igény szerinti seedelése közös inicializálási folyamatot
használ, így a readiness-ellenőrzés nem indíthat párhuzamos adatbázis-seedelést.
Csak ezután futtatja a 11 rendszerfolyamatot a
`npm run test:system` paranccsal. A rendszereszt tehát nem mockolt HTTP-
válaszokon vagy in-process Express-alkalmazáson fut, hanem a valódi, külön
processzként indított backend HTTP-határán.

## Jobfüggőségek és hibakezelés

A unit jobok egymástól függetlenül indulnak, ezért párhuzamosan futnak. A
backend integrációs teszt csak a backend unit teszt után, a frontend production
build csak a frontend unit teszt után indul. A system tests mindkettő saját
függőségi láncának sikeres befejezése után indul. A Helm-validáció és a
security-alapellenőrzések a tesztlánccal párhuzamosan futnak. A
cluster-validáció a Helm-render és a frontend build után indul:

```text
backend-unit ───── backend-integration ──┐
                                         ├─ system-tests
frontend-unit ─── frontend-build ────────┘

helm-validation ────────┐
                         ├─ cluster-validation
frontend-build ─────────┘

security-source és security-gate-regression ── párhuzamos ág
```

Egy unit job sikertelensége miatt a backend integration, a frontend build és
ezeken keresztül a system tests nem indulnak el. A backend integration vagy a
frontend build sikertelensége miatt a system tests sem indul el. A hibás job
diagnosztikai artifact-feltöltési lépése `if: always()` feltétellel még
lefut; ez nem új ellenőrzés, hanem a hiba megőrzését szolgálja.

A `ci-summary` jelentéskészítő job, nem további teszt. Az `always()` feltétel
miatt akkor is lefut, ha egy ellenőrző job hibázott vagy a függőségi graf miatt
kimaradt. Ez nem indítja újra és nem pótolja a kimaradt ellenőrzéseket: a job
kizárólag a már elérhető eredményeket összesíti.

## Összesített CI-jelentés

A workflow egy `ci-aggregate-report-<run-id>` nevű artifactet és egyetlen
aggregált GitHub Step Summary-t készít. A `ci-report.md` a következőket
tartalmazza:

- az ellenőrzött commit SHA-ját;
- a GitHub Actions eseményt és futási azonosítót;
- a runner, Node.js, npm és MongoDB verzióját;
- a `server/test-data/init` seedforrás commitját;
- mind a hét fő ellenőrző job eredményét, beleértve a `failure` és `skipped`
  állapotokat is;
- hivatkozást arra, hogy a részletes logok és az elérhető frontend build
  job-specifikus artifactokban találhatók.

Ez az összesítés nem helyettesíti a részletes logokat. A célja, hogy egy
letölthető fájlban egyértelműen összekapcsolja a forrást, a futtatókörnyezetet,
a seedelt tesztadat-forrást és az ellenőrzések eredményét. Ugyanez a jelentés
a `ci-summary` job GitHub-oldali Summary nézetében is megjelenik.

Minden job a tesztelt commitot (`GITHUB_SHA`), az eseményt, a futási
azonosítót, valamint a tényleges Node.js- és npm-verziót CI-metaadatként
megőrzi. A teszt- és buildparancsok `set -o pipefail` és `tee` használatával
írják ki és mentik a kimenetet úgy, hogy a parancs eredeti hibakódja
megmaradjon. Hibás szintaxis, teszt vagy build ezért sikertelen jobot
eredményez.

## CI-artifactok

A workflow futásonként egyedi nevű GitHub Actions-artifactokat tölt fel:

- backend unit bizonyíték;
- backend integrációs bizonyíték;
- frontend unit bizonyíték;
- frontend build bizonyíték;
- sikeres frontend production build;
- renderelt Helm-manifestek;
- Kubernetes klasztervalidációs állapot és imageID-k.

Az artifactok megőrzési ideje 14 nap. Céljuk a CI-futás eredményének,
tesztlogjainak és buildkimenetének utólagos vizsgálata; a cache-től eltérően
ezek a konkrét futás megőrzött kimenetei.

A részletes job-artifactok megmaradnak diagnosztikai célra, de a workflow nem
készít külön Step Summary-t minden ellenőrző jobhoz. Az egyetlen aggregált
Summary a sikeres, hibás és kimaradt ellenőrzések állapotát egy helyen mutatja.

## Helyi reprodukció

A parancsokat a repository gyökeréből kell kiadni. A példák Windows
PowerShellhez készültek; minden külön kódblokk a repository gyökeréből
indul. A futtatáshoz Node.js `24.14.0` vagy újabb, npm `11.9.0` vagy újabb,
valamint a lockfile-oknak megfelelő munkafa szükséges. Az integrációs és
rendszertesztekhez Docker Desktop és Docker Compose is szükséges.

### Backend unit és szintaxis-ellenőrzés

```powershell
Set-Location .\server
npm.cmd ci
npm.cmd test
```

A szintaxis-ellenőrzés manuálisan a workflow-val azonos Node.js-képességgel:

```powershell
Get-ChildItem -Recurse -Filter *.js |
  Where-Object { $_.FullName -notmatch '\\node_modules\\' } |
  ForEach-Object { node --check $_.FullName }
```

### Backend integrációs tesztek

```powershell
.\start.ps1 --dev
Set-Location .\server
npm.cmd ci
npm.cmd run test:integration
```

### Frontend unit teszt és production build

```powershell
Set-Location .\client
npm.cmd ci
npm.cmd test -- --watch=false
npm.cmd run build
```

### Teljes rendszereszt

A rendszereszt a CI-hoz hasonlóan valódi backendet és seedelt MongoDB-t
használ. Helyben a Kubernetes dev-környezet indítja el ezeket:

```powershell
.\start.ps1 --dev
Set-Location .\server
npm.cmd run test:system
```

A GitHub Actions ettől eltérően a `system-tests` jobban külön MongoDB
service-t és külön Node.js backend-processzt indít, majd readiness után futtatja
ugyanezt a tesztparancsot.

## Kapcsolódó dokumentumok

- [Tesztelési dokumentáció](./README_TEST.md)
- [Függőségi sérülékenységek vizsgálata és javítása](./README_VULNERABILITY-FIX.md)
- [Branch-szabályok és fejlesztési folyamat](./README_BRANCH-RULES.md)
- [Projekt TODO](../../../TODO.md)
- [4. gyakorlat – Continuous Integration](../../devops/w04_demo-repo/04-continuous-integration.md)
