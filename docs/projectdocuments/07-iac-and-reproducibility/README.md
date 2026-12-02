# IaC, konfigurációkezelés és reprodukálhatóság

## Rövid indoklás és összefoglalás

Ez a dokumentum az IaC- és konfigurációkezelési döntések, valamint a
reprodukálhatóság követelményének kezdeményezése. A cél nem önmagában új
eszközök bevezetése, hanem annak bizonyítása, hogy egy környezet kívánt
állapota verziózott bemenetekből, ellenőrizhető változtatással és ismételhető
eljárással létrehozható.

Az első felmérés szerint a helyi fejlesztői környezet reprodukciós útvonala
létezik: a Docker Compose, a `.env.example` fájlok, a Dockerfile-ok és a
lockfile-ok együtt használhatók. A projekt-IaC és a konfigurációautomatizálás
viszont még nincs kialakítva, ezért ez a dokumentum jelenleg részállapotot,
választási szempontokat és teljesítési tervet rögzít; nem állítja a követelmény
teljesítését.

## Fejlesztési terv az 5/5 ponthoz

Az alábbi mérföldkövek egymásra épülnek. Minden mérföldkőhöz tartozik
verziózott forrás, futtatási ellenőrzés és megőrzött bizonyíték. Egy mérföldkő
csak akkor tekinthető késznek, ha a dokumentáció és a futási eredmény ugyanazt
a célállapotot írja le.

| Mérföldkő | Cél és kézzelfogható eredmény | Elfogadási bizonyíték | Állapot |
|---|---|---|---|
| 0. Alapállapot és scope | A jelenlegi források, környezetek és felelősségi határok leltára; az eszközválasztás indoklása | döntési táblázat, forrásleltár, követelmény–bizonyíték térkép | folyamatban, első része elkészült |
| 1. Verziózott kívánt állapot | Projekt-saját `infrastructure/opentofu/` forrás, rögzített OpenTofu/provider-verzió és biztonságos bemenetek | `fmt`, validáció, commitban áttekinthető diff, titokmentes példa-konfiguráció | részben elkészült |
| 2. State és változáskezelés | State-backend, locking, state-hozzáférés, `plan`-felülvizsgálat és jóváhagyás | inicializálási és `plan`-napló, state-kezelési leírás, érzékeny értékek ellenőrzése | következő |
| 3. Reprodukálható infrastruktúra | A kiválasztott célkörnyezet létrehozása, módosítása és megszüntetése ugyanazon verziózott bemenetből | első futás, második változásmentes futás, célzott működésellenőrzés | következő |
| 4. Konfigurációkezelési döntés | A konfiguráció kezelőjének kijelölése; indokolt esetben idempotens Ansible-réteg, egyébként dokumentált elhagyás | lint/ellenőrzés, két egymást követő futás vagy indokolt alternatív bizonyíték | következő |
| 5. Integrált reprodukciós bizonyíték | A Compose, image, Kubernetes/Helm/GitOps és IaC/config rétegek bemeneteinek és határainak összekapcsolása | tiszta checkoutos végrehajtási napló, verzió- és digestlista, működési próba | következő |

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

Az első rész eredménye a következő munkahatár: a következő változtatás már
projekt-saját, verziózott infrastruktúra-forrást hoz létre, és nem a heti
demonstrációs példát másolja át. A konkrét provider és célplatform kiválasztása
az infrastruktúra követelményeinek, a költségnek, a hozzáférésnek és a
reprodukálható helyi ellenőrzésnek az összevetése után történik.

### Megvalósított első IaC-inkrementum

Az `infrastructure/opentofu/` könyvtár projekt-saját OpenTofu-forrást
tartalmaz. A deklaráció külön `restaurant-iac-*` névteret használ, ezért nem
veszi át a `docker-compose.yml` erőforrásainak kezelését. A konfiguráció:

- a backend- és frontend-image-et a repository saját production Dockerfile-jából
  építi;
- MongoDB-t, backend- és frontend-konténert deklarál;
- külön belső hálózatot, MongoDB-adatvolume-ot és upload-volume-ot hoz létre;
- loopbackre kötött, külön portokat használ (`3001`, `7401`, `27018`);
- healthcheckeket és backend-függőséget állít be;
- local state-et és kizárt lokális változófájlt használ;
- a Docker provider `4.6.0`, az OpenTofu `1.13.11` verzióját rögzíti.

Az első `tofu plan` sikeresen elkészült, és **8 létrehozandó erőforrást**
mutatott: 2 image-et, 1 hálózatot, 2 volume-ot és 3 konténert. Az `apply`,
a HTTP-ellenőrzés, a második változásmentes `plan` és a `destroy` még a Docker
Desktop Linux engine futásától függő következő lépés.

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
| Kubernetes/Helm | A tananyagban és a korábbi dokumentált munkában vannak példák, de a projekt saját, verziózott IaC-forrása ebben a felmérésben nem azonosítható | hiányzik |
| OpenTofu | A projekt saját infrastruktúráját leíró konfiguráció nem található; csak a `docs/devops/w08_demo-repo/` demonstrációs anyaga áll rendelkezésre | hiányzik |
| Ansible | A projekt saját inventory-ja és playbookja nem található; a `docs/devops/w09_demo-repo/` kizárólag tananyag-munkapéldány | hiányzik |
| Reprodukciós bizonyíték | A helyi Compose-tiszta-checkout ellenőrzés a [02-es dokumentumban](../02-local-env-and-repository/README.md) szerepel | meglévő, de csak a helyi fejlesztési rétegre vonatkozik |

### Ami már megvan

- A helyi Compose-útvonal és annak határa dokumentált: ez fejlesztési és
  ellenőrzési környezet, nem a későbbi telepítési célplatform.
- A konfiguráció mintafájlokból hozható létre, a tényleges titkokat nem kell
  commitolni.
- A frontend és backend függőségeinek feloldott változatai lockfile-ban vannak.
- A CI futtatókörnyezetének és több külső függőségének rögzítése külön
  dokumentált.

### Ami még nincs meg

- A projekt saját infrastruktúra-célpontjának és felelősségi határának
  kiválasztása.
- Verziózott OpenTofu-konfiguráció, provider- és state-kezelési döntés.
- A `plan` eredményének felülvizsgálati és jóváhagyási folyamata.
- A konfigurációs réteg deklaratív, idempotens leírása és annak ellenőrzése.
- Legalább egy ismételt, változásmentes futás és a tényleges működés
  ellenőrzésének megőrzött bizonyítéka.

## Réteghatárok és előzetes döntési irány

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

## Tervezett teljesítési lépések

1. A célkörnyezet, a provider, a régió és az adatkezelési felelősségi határ
   rögzítése.
2. A projekt saját OpenTofu-struktúrájának létrehozása rögzített
   tool- és provider-verzióval, titokmentes bemeneti példával.
3. A state tárolási, locking- és hozzáférési szabályainak dokumentálása,
   beleértve a state-ben esetleg megjelenő érzékeny értékek kezelését.
4. `fmt`/validáció és `plan` futtatása, majd a tervezett változás
   felülvizsgálható bizonyítékának megőrzése.
5. A szükséges konfigurációs lépések felelősének kiválasztása. Ha Ansible
   indokolt, inventory, playbook, változók és idempotencia-ellenőrzés
   kialakítása; ellenkező esetben az elhagyás indoklása.
6. Első alkalmazás- és második, változásmentes futtatás végrehajtása, majd
   közvetlen működésellenőrzés és a környezet reprodukciójának rögzítése.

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
