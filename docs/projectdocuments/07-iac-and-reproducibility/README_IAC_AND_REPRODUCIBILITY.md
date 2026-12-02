# IaC, konfigurációkezelés és reprodukálhatóság

## Rövid indoklás és összefoglalás

Ez a dokumentum az IaC- és konfigurációkezelési döntések, valamint a
reprodukálhatóság követelményének kezdeményezése. A cél nem önmagában új
eszközök bevezetése, hanem annak bizonyítása, hogy egy környezet kívánt
állapota verziózott bemenetekből, ellenőrizhető változtatással és ismételhető
eljárással létrehozható.

Az első felmérés szerint a helyi fejlesztői környezet reprodukciós útvonala
létezik: a Docker Compose, a `.env.example` fájlok, a Dockerfile-ok és a
lockfile-ok együtt használhatók. Ez a dokumentum a projekt saját IaC-,
konfigurációkezelési és reprodukciós döntéseit, valamint az ellenőrzött
bizonyítékokat rögzíti.

### Első rész: alapállapot és scope

Az első rész elkészült felmérése alapján:

- a Compose kizárólag helyi fejlesztési és ellenőrzési környezet marad;
- a Kubernetes/Helm/GitOps az alkalmazás telepítési kívánt állapotát kezeli;
- az OpenTofu csak a választott infrastruktúra-erőforrások életciklusáért
  felelhet;
- Ansible csak akkor kerül be, ha a célkörnyezetben saját gép- vagy
  host-konfiguráció ténylegesen szükséges;
- a `docs/devops/` tananyag és a `tmp/` ideiglenes bizonyíték nem projekt-IaC
  forrás, ezért ezeket nem jelöljük teljesítésként;
- titkok nem kerülhetnek Gitbe, OpenTofu változófájlba vagy Ansible
  változófájlba; a bemutatóértékeket és a futási titkokat külön kell kezelni.

Az első rész eredménye a végleges munkahatár: a projekt-saját, verziózott
OpenTofu-forrás nem a heti demonstrációs példát másolja át. A helyi Docker-
erőforrásokat az OpenTofu, a Kubernetes-alkalmazásállapotot a Helm/GitOps
réteg kezeli.

### Megvalósított első IaC-inkrementum

Az `infrastructure/opentofu/` könyvtár projekt-saját OpenTofu-forrást
tartalmaz. A deklaráció külön `restaurant-iac-*` névteret használ, ezért nem
veszi át a `docker-compose.yml` erőforrásainak kezelését. A konfiguráció:

- a backend- és frontend-image-et a repository saját production Dockerfile-jából
  építi;
- MongoDB-t, backend- és frontend-konténert deklarál;
- külön Docker-hálózatot, MongoDB-adatvolume-ot és upload-volume-ot hoz létre;
- loopbackre kötött, külön portokat használ (`3001`, `7401`, `27018`);
- healthcheckeket és backend-függőséget állít be;
- local state-et és kizárt lokális változófájlt használ;
- a Docker provider `4.6.0`, az OpenTofu `1.13.11` verzióját rögzíti.

Az első `tofu plan` sikeresen elkészült, és **8 létrehozandó erőforrást**
mutatott: 2 image-et, 1 hálózatot, 2 volume-ot és 3 konténert. A Docker
Desktop Linux engine futása után az `apply`, a HTTP-ellenőrzés, a második,
változásmentes `plan`, valamint a működő állapotból végzett `destroy` és
újralétrehozás is sikeres lett.

### Megőrzött futási bizonyíték

| Ellenőrzés | Eredmény |
|---|---|
| `tofu fmt -check` | sikeres |
| `tofu validate` | sikeres |
| `tofu destroy -auto-approve` | sikeres, a kezelt erőforrások eltávolítva |
| `tofu apply -auto-approve` | sikeres, a környezet újralétrejött |
| tiszta checkoutos `init`, `fmt`, `validate`, `plan` | sikeres, 8 létrehozandó erőforrás |
| GitHub Actions OpenTofu-ellenőrzés | `init`, `fmt -check`, `validate` és apply nélküli `plan` automatizálva |
| MongoDB, backend, frontend healthcheck | mindhárom `healthy` |
| `http://127.0.0.1:3001/api/health` | HTTP 200, `status: ok` |
| `http://127.0.0.1:7402` | HTTP 200 |
| második `tofu plan -detailed-exitcode` | nincs változás, exit code `0` |

A futtatás a Gitből kizárt `terraform.tfvars` lokális, véletlenszerű értékeivel
történt. A fájl nem része a verziózott bizonyítéknak; a reprodukcióhoz a
`terraform.tfvars.example` biztosít titokmentes bemenetet.

A GitHub Actions ugyanazokat az ellenőrzéseket CI-ben is lefuttatja, és az
OpenTofu-job eredménye a `ci-summary` és a `release-preflight` függőségi láncának
része. A formázás, validáció és terv kimenete külön, titokmentes CI-artifactként
megmarad. A job a Docker socketet azért csatolja, mert a projekt OpenTofu
Docker providere a runner Docker daemonján keresztül ellenőrzi a Docker
erőforrásokat és image-eket; a job csak `plan` műveletet futtat, `apply` nélkül.

### State- és konfigurációkezelési döntés

Az egyfejlesztős, lokális Docker-célpont miatt a state local backendben, az
`infrastructure/.local/` könyvtárban marad. Ez a könyvtár és a lokális
változófájl nem verziózott. A `plan` eredményét alkalmazás előtt át kell
tekinteni, a mentett plan fájlt pedig csak ideiglenesen szabad tárolni.

A local backend nem ad megosztott, CI- vagy csapatszintű state-lockinget.
Ezért párhuzamos OpenTofu-futtatás nem megengedett; közös vagy CI-s használat
esetén remote backend, hozzáférés-szabályozás és támogatott locking szükséges.
Az OpenTofu state érzékeny változókat is tartalmazhat, ezért state fájl,
plan fájl és valódi `terraform.tfvars` nem kerülhet Gitbe.

Ansible nem kerül be a projektbe: nincs saját VM vagy host-operációs rendszer,
amelynek konfigurációját kezelni kellene. A lokális konténerek életciklusát az
OpenTofu, a Kubernetes-alkalmazásállapotot pedig a Helm/GitOps réteg kezeli.

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) értékelési
táblázatának alábbi területéhez kapcsolódik:

> **IaC- és konfigurációkezelési döntések, reprodukálhatóság – 5 pont**

Az értékelési területhez a választott rétegek indoklása, a verziózott kívánt
állapot, a változtatás megtervezése, a biztonságos konfigurációkezelés és a
megismételt ellenőrzés bizonyítéka szükséges.

## Jelenlegi állapot felmérése

| Terület | Jelenleg meglévő bizonyíték | Állapot |
|---|---|---|
| Helyi környezet | `docker-compose.yml`, MongoDB healthcheck, backend healthcheck és dokumentált indítási útvonal | részben teljesített |
| Helyi konfiguráció | `.env.example`, `.env.production.example`, dokumentált `.env`-létrehozás és titkok repositoryból kizárása | részben teljesített |
| Függőségek | `client/package-lock.json` és `server/package-lock.json`, Dockerben `npm ci` | teljesített a helyi útvonalhoz |
| Alkalmazási image-ek | `client/Dockerfile`, `client/Dockerfile.dev`, `server/Dockerfile` és `server/Dockerfile.production` | meglévő, külön reprodukciós bizonyíték szükséges |
| Kubernetes/Helm | A Kubernetes-alkalmazásállapot külön telepítési és GitOps-rétegben marad; az OpenTofu nem kezeli párhuzamosan | réteghatár rögzítve |
| OpenTofu | Projekt-saját, verziózott konfiguráció, lockfile, local state és ismételt futtatási bizonyíték | teljesített a helyi IaC-scope-ban |
| Ansible | Nincs saját VM- vagy host-operációs rendszer; az elhagyás indoklása rögzítve | indokoltan elhagyva |
| Reprodukciós bizonyíték | Compose-tiszta-checkout és OpenTofu-tiszta-checkout ellenőrzés | meglévő, a helyi rétegekre vonatkozik |

### Ami már megvan

- A helyi Compose-útvonal és annak határa dokumentált: ez fejlesztési és
  ellenőrzési környezet, nem a későbbi telepítési célplatform.
- A konfiguráció mintafájlokból hozható létre, a tényleges titkokat nem kell
  commitolni.
- A frontend és backend függőségeinek feloldott változatai lockfile-ban vannak.
- A CI futtatókörnyezetének és több külső függőségének rögzítése külön
  dokumentált.

### Hatókör és korlátok

- Az OpenTofu-bizonyíték a lokális Docker-célpont reprodukciójára vonatkozik.
- A Kubernetes- és GitOps-réteg külön kezeli az alkalmazás telepítési kívánt
  állapotát.
- A local backend nem helyettesít megosztott CI- vagy csapatszintű state
  backendet; ehhez külön remote backend és támogatott locking szükséges.

## Réteghatárok és döntések

| Réteg | Felelős bemenet | Előzetes döntés |
|---|---|---|
| Helyi fejlesztés | `docker-compose.yml`, Dockerfile-ok, `.env.example` | Compose marad a helyi reprodukció eszköze |
| Alkalmazás artifactja | lockfile-ok és Dockerfile-ok | a build bemenetei legyenek verziózottak és ellenőrizhetők |
| Infrastruktúra | projekt-specifikus OpenTofu-konfiguráció | csak a ténylegesen választott külső erőforrásokat kezelje |
| Kubernetes-telepítés | verziózott manifest vagy Helm chart | ne kezelje ugyanazt az állapotot párhuzamosan az OpenTofu-val |
| Gép- vagy host-konfiguráció | inventory és Ansible playbook | csak akkor szükséges, ha a választott célpont saját gépkonfigurációt igényel |
| Titkok | CI- és deploy-oldali secret-kezelés | ne kerüljenek OpenTofu változófájlba, Ansible változóba vagy Gitbe |

Az OpenTofu, a Helm/GitOps és az Ansible feladatait külön kell tartani. Az
OpenTofu erőforrás-életciklust, a Helm vagy GitOps az alkalmazás Kubernetes
állapotát, az Ansible pedig egy már elérhető gép kívánt konfigurációját kezelje.
Ha a választott platform managed Kubernetes és nincs saját host-konfiguráció,
az Ansible elhagyása indokolható; nem cél egy réteg bevezetése csak a
technológia kedvéért.

## Elfogadási feltételek

A követelmény akkor tekinthető teljesítettnek, ha:

- a választott IaC- és konfigurációkezelési rétegek, valamint az elutasított
  alternatívák indoklása visszakereshető;
- a szükséges infrastruktúra és konfiguráció Gitben tárolt, verziózott kívánt
  állapotból létrehozható;
- a tool-, provider-, image- és függőségverziók, valamint a környezeti
  bemenetek azonosíthatók;
- a változtatás `plan` vagy megfelelő ellenőrzési eredmény alapján
  felülvizsgálható, és a state hozzáférése nem tesz közzé titkokat;
- az első futtatás után egy második futtatás nem jelez nem kívánt változást;
- a létrehozott környezet vagy konfiguráció működése közvetlen ellenőrzéssel
  is igazolt, nem csak az automatizáló eszköz sikeres kilépési kódjával.

## Kapcsolódó források és tananyag

- [TODO.md – IaC és konfigurációautomatizálás](../../../TODO.md)
- [02-es dokumentáció – helyi környezet és repository](../02-local-env-and-repository/README.md)
- [8. gyakorlat – IaC és felhőalapok](../../devops/w08_demo-repo/08-iac-felho-alapok.md)
- [9. gyakorlat – konfigurációkezelés és automatizálás](../../devops/w09_demo-repo/09-konfiguraciokezels-es-automatizalas.md)
- [docs/devops/README.md – a tananyag felhasználási szabályai](../../devops/README.md)
- [Projekt-saját OpenTofu-futtatási útmutató](../../../infrastructure/opentofu/README.md)

## Korlátok

Ez a kezdemény nem tekinti a heti demonstrációs munkapéldányokat a
restaurant alkalmazás IaC- vagy deploy-forrásának. A `docs/devops/w08_demo-repo`
és `docs/devops/w09_demo-repo` anyagai módszertani kiindulópontok; a projekt
saját megoldását a repository megfelelő alkalmazási és üzemeltetési
könyvtáraiban kell kialakítani.
