# Megbízhatóság és helyreállítás

## Rövid indoklás és összefoglalás

Ez a dokumentum a megbízhatósági és helyreállítási bizonyítékok
összefoglalója. A projekt egy fejlesztő helyi gépén fut; nem cél a többgépes,
felhős vagy éles rendelkezésreállás. A cél néhány, ehhez a hatókörhöz illő,
megismételhető és ellenőrizhető helyreállítási folyamat bemutatása.

Már van bizonyíték a hibás kiadás visszaállítására, egy korlátozott
MongoDB-kiesés utáni szolgáltatás-helyreállásra és a kapacitástúllépés
rendszertesztjének kódjára. Ehhez helyi, Gitből kizárt MongoDB- és
feltöltésimentés, izolált alkalmazásszintű visszaállítási próba, valamint egy
kis, csak olvasó terhelési próba készült.
2026-12-05-én a MongoDB kontrollált, PVC-megtartásos leállítása alatt és
visszaállítása után ugyanaz a k6 profil futott le; az eredmény 87,04
másodperces, a foglalási elérhetőség helyreállásáig mért helyi service-RTO.
A backup-alapú, elkülönített alkalmazás-helyreállítás RTO-ja 11,714 s, a
konzervatív RPO-ja 4,373 s lett. Ezek helyi demonstrációs eredmények, nem
bizonyítanak éles vagy többgépes helyreállítást.

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) értékelési
táblázatának alábbi területéhez kapcsolódik:

> **Megbízhatósági és helyreállítási bizonyítékok – 4 pont**

A beadási követelmény kipróbált helyreállítási és terhelésvizsgálati eljárást,
valamint hibáztatásmentes incidenselemzést kér. Egy működő health endpoint,
egy sikeres rollback vagy egy szintetikus teszt önmagában nem bizonyítja
mindhárom képességet.

## Jelenlegi állapot felmérése

| Terület | Már meglévő bizonyíték | Állapot |
|---|---|---|
| Kiadás visszaállítása | A [06-os GitOps-dokumentáció](../06-gitops/README_GITOPS.md) és a TODO kontrollált Helm-rollbacket, Git-revert alapú helyreállítást és utólagos működésellenőrzést rögzít. | Külön kiadási bizonyíték már van; ez nem állítja vissza az adatbázist. |
| MongoDB-kiesés | A helyi gyakorlat 0-ra skálázta a MongoDB StatefulSetet, megtartotta a PVC-t, majd visszaállította az egy replikát. A baseline, kiesés alatti és recovery k6-fázis azonos profillal és célponttal futott; readiness és booking-availability ellenőrzés is készült. | A 2026-12-05-i összehasonlító mérés sikeres; 87,04 s service-RTO. Nem törölt adatot és nem használt mentésből visszaállítást. |
| MongoDB-adattárolás | A Helm StatefulSet `ReadWriteOnce` PVC-t csatol a `/data/db` útvonalhoz. | Tartós tárolás van; önmagában nem mentés és nem visszaállítási bizonyíték. |
| Mentés és adat-visszaállítás | A [helyi recovery eszköz](../../../scripts/recovery-drill.mjs) MongoDB-mentést és hash-manifestet készít; a [teljes recovery drill](../../../scripts/run-backup-recovery-drill.ps1) a feltöltéseket is menti, mindkettőt elkülönített alkalmazás-példányban ellenőrzi. | A 2026-12-05-i próba 8 kollekciót és 111 dokumentumot állított vissza scratch adatbázisba. A 25 feltöltött fájl tartalma egyezett és mind a 25 fájlt az alkalmazás is kiszolgálta. A fejlesztői adatbázist és PVC-ket nem állítottuk vissza vagy töröltük. |
| Felhasználói hibaútvonal | A [kapacitástúllépési rendszerteszt](../../../server/test/system/additional-flows.system.test.js) megtölti a valós foglalási idősávot, ellenőrzi a következő foglalás `409` elutasítását, az elérhetetlenné vált idősávot és a foglaltságot, majd takarít. | A teszt a visszaállított adatbázisú ideiglenes alkalmazáspéldányon sikeres volt; a scratch adatbázis a teszt után törlődött. |
| Terhelésvizsgálat | A [k6-profil](../../../scripts/reliability-load.js) 3 booking-availability iteráció/s terhelést futtat 60 másodpercig, 10 előre kiosztott és legfeljebb 15 VU-val. | A baseline, outage és recovery összehasonlító JSON-ja rögzíti az azonos profilt, célt, hibaarányt, p95-öt és elmaradt iterációkat. |
| Incidenselemzés | A [helyi MongoDB-kiesési gyakorlat utóelemzése](POSTMORTEM_LOCAL_MONGODB_OUTAGE.md) megőrzi a 2026-12-04-i korábbi próbát, és külön kiegészítést ad a 2026-12-05-i méréshez. | A kontrollált, helyi gyakorlat tényalapú és hibáztatásmentes utóelemzése frissült; nem éles incidens. |

Ez az első felmérés a TODO-t iránymutatásként kezeli: a jelölések állapotát
összeveti a tényleges projektforrásokkal. Például a felhasználói
kapacitáshiba-teszt már az első felméréskor is létezett; a mostani teljes
recovery drill ezt a visszaállított, izolált alkalmazáson is lefuttatta és
eredményét bizonyítékként rögzítette. A TODO jelölései az elvégzett
ellenőrzések alapján frissültek.

## Helyi mentési és visszaállítás-ellenőrzési eljárás

A teljes alkalmazásmentés (MongoDB és feltöltések) manuálisan készül a helyi
`restaurant-dev` kind klaszterről, legalább minden aktív fejlesztési nap
elején és minden kockázatos adatbázis-változtatás előtt. A teljes alkalmazásra
vonatkozó cél az **RPO legfeljebb 24 óra**; a teljes drill a két mentés közül
a régebbi rögzítési kezdethez méri az RPO-t. Az archívumok a fejlesztői gép
`.local/reliability-backups/` könyvtárába kerül. Ez a gép elvesztése ellen nem
véd, és nincs automatikus ütemezés vagy külső másolat. A helyi megőrzési cél
7 nap; a régi archívumokat csak egy újabb mentés sikeres ellenőrzése után,
kézzel szabad törölni. Automatikus rotáció nincs.

```powershell
.\scripts\run-backup-recovery-drill.ps1
```

Ez a teljes alkalmazásmentési és helyreállítási gyakorlat: MongoDB- és
feltöltésarchívumot készít, majd az alkalmazás szintjén is ellenőrzi a
visszaállítást. A csak MongoDB-adatbázist mentő, alacsonyabb szintű ellenőrzés
külön is futtatható:

```powershell
node .\scripts\recovery-drill.mjs backup
$backup = Get-ChildItem .\.local\reliability-backups\*.archive.gz |
    Sort-Object LastWriteTimeUtc -Descending |
    Select-Object -First 1
node .\scripts\recovery-drill.mjs verify $backup.FullName
```

A `verify` parancs ellenőrzi a hash-t és a mentés frissességét, majd
visszaállítja a `restaurant` adatbázist egy névvel ellátott, ideiglenes
`restaurant_recovery_check_*` adatbázisba. Összeveti az egyes kollekciók
dokumentumszámát, majd csak az általa létrehozott ideiglenes adatbázist törli.
Az eredeti adatbázist nem állítja le, nem törli és nem módosítja. A mentés
érzékeny helyi fejlesztői adatot tartalmazhat: nem kerülhet Gitbe, megosztott
artifactba vagy külső szolgáltatásba.

A helyi **service-RTO-cél legfeljebb 15 perc** a kontrollált MongoDB-függőség
kiesésének kezdetétől a readiness és a booking-availability működésének
ellenőrzéséig, a PVC megtartásával. A mentés `verify` futása 1,24
másodperc alatt igazolta az egyező adatbázis-kollekciókat; ez önmagában nem
teljes alkalmazás-RTO.

### Teljes, izolált alkalmazás-helyreállítási próba

A [futtató](../../../scripts/run-backup-recovery-drill.ps1) kizárólag a
`kind-restaurant-dev` kontextusban dolgozik. MongoDB-archívumot és
feltöltésarchívumot készít a Gitből kizárt `.local/reliability-backups/`
mappába, majd a MongoDB-mentést egy egyedi nevű scratch adatbázisba állítja
vissza. Egy ideiglenes backend Pod az új képből, külön `emptyDir` feltöltési
kötettel indul; readiness után a rendszertesztet ezen a scratch adatbázison
futtatja. A forrás MongoDB- és feltöltési PVC-k megmaradnak.

A próba egy szintetikus markert ír a forrásadatbázisba a mentés után, és
igazolja, hogy a marker nincs a visszaállított adatbázisban. A marker külön
kollekcióját a futtató a `finally` takarításában törli. A visszaállított
feltöltési könyvtárat az alkalmazás minden statikus HTTP-útvonalán végig
ellenőrzi: fájlszám, bájtszám és tartalom-ujjlenyomat egyezik az eredetivel.
Az újraindítás adatbiztonsága miatt a backend induláskor csak teljesen üres
adatbázist seedel; a visszaállított adatot nem törli és nem seedeli felül.

A 2026-12-05-i [teljes recovery bizonyíték](evidence/2026-12-05T12-57-05Z-backup-restore-drill.json)
8 kollekció és 111 dokumentum visszaállítását, 25 fájl (6 616 224 bájt)
egyezését és alkalmazásszintű kiszolgálását, valamint a kapacitástúllépési
rendszerteszt sikerét rögzíti. A konzervatív RPO 4,373 s: a mentés utáni
marker jelen volt a forrásban, de hiányzott a visszaállításból. A backup-alapú
RTO 11,714 s a szimulált adatvesztéstől az alkalmazás readiness- és
kapacitásellenőrzésének sikeréig. Ez külön mérés a PVC-megtartásos
87,04 s service-RTO-tól. Az adatbázis és a feltöltések külön műveletben
mentődnek, ezért ez nem atomi, többtárolós pillanatkép.

Új próba indítása:

```powershell
.\scripts\run-backup-recovery-drill.ps1
```

## Terhelési profil és jelenlegi eredmény

A k6-profil a booking-availability API-t vizsgálja, csak olvasó kérésekkel.
A fix terhelési szerződés 3 iteráció/másodperc 60 másodpercig, előre
kiosztott 10 és legfeljebb 15 VU-val. A küszöbök a helyi SLO értékeihez
igazodnak: üzleti sikerarány `>99%`, p95 `<1 s`, hibaarány `<1%` és nulla
elmaradt iteráció. Ez rövid helyi mérés, nem hosszú távú SLO vagy termelési
kapacitásígéret.

```powershell
.\scripts\run-local-recovery-drill.ps1
```

Az orchestrator csak a `kind-restaurant-dev` kontextust és az egy replikás,
Bound PVC-vel rendelkező `restaurant-dev` MongoDB-t fogadja el. Baseline-ban
kiválasztott étterem és dátum változatlanul szerepel a kiesés alatti és
recovery futásban. Hiba esetén a PowerShell `finally` ág visszaállítja a
StatefulSetet egy replikára, majd megvárja a MongoDB rolloutot. Az eredmények
összesített JSON-ként a `tmp/reliability/` könyvtárba kerülnek; az egyes
fázisok érzékeny adatot nem tartalmaznak.

A korábbi, 5/8 VU-val készült [baseline](evidence/2026-12-05-booking-availability-baseline.json)
180 iterációt teljesített. A végső összehasonlító gyakorlat új, 10/15 VU-s
profilt használt mindhárom fázisban: [2026-12-05-i baseline–outage–recovery
JSON](evidence/2026-12-05T12-24-10Z-local-reliability-drill.json). A baseline
180 iterációval, 100% üzleti sikerrel, 0% hibával, 3,71 ms p95-tel és 0
elmaradt iterációval zárult. A MongoDB-kiesés alatt 181 iterációból 0% volt
sikeres, a hibaarány 100%, a p95 2999,65 ms, az elmaradt iterációk száma 0.
A recovery 181 iterációt teljesített, 100% üzleti sikerrel, 0% hibával,
3,84 ms p95-tel és 0 elmaradt iterációval.

A MongoDB leállításának kérésétől a readiness és a baseline-célpont
booking-availability válaszának HTTP 200-ra visszatéréséig mért service-RTO
87,04 másodperc volt; a helyi, 900 másodperces cél teljesült. A measurement a
PVC megtartásával, adatvesztés és mentésből visszaállítás nélkül történt, ezért
nem bizonyítja a backup-alapú teljes adat-helyreállítás RTO-ját. A baseline
és recovery összesítője egy-egy setup kérést is tartalmaz; a fázisonkénti
üzleti és HTTP metrikák a terhelési fázist mérik.

## A feladat határai

- A helyi MongoDB-kiesési próba nem azonos a PVC elvesztésével vagy egy
  mentésből történő visszaállítással.
- A Kubernetes Deployment vagy Helm rollback alkalmazásverziót állíthat
  vissza; nem állítja vissza automatikusan a MongoDB-adatokat vagy a
  visszafordíthatatlan külső mellékhatásokat.
- A kisméretű, helyi futtatás eredménye nem tekinthető éles rendelkezésreállási
  vagy termelési kapacitásígéretnek.
- A mentés tárolási helyét, hozzáférését, megőrzési idejét és adatvédelmi
  kezelését a tényleges helyi célkörnyezethez kell igazítani. Valódi titok,
  személyes adat vagy éles adat nem kerülhet a dokumentációba vagy a
  bizonyítékokba.

## Tervezett bizonyítékok és elfogadási feltételek

| Bizonyíték | Elfogadási feltétel |
|---|---|
| Hiba- és helyreállítási eljárás | A hiba biztonságosan és visszafordíthatóan előidézhető; a tünet, a beavatkozás és az ellenőrzés rögzített. A helyreállást az érintett szolgáltatási vagy felhasználói művelet újbóli ellenőrzése igazolja. | MongoDB-függőségi kiesés, backup-alapú adat- és feltöltés-visszaállítás, readiness, statikus fájlok és kapacitástúllépési útvonal ellenőrizve. |
| MongoDB-mentés és -visszaállítás | A helyi `mongodump` mentés hash-manifesttel készül; a visszaállítást elkülönített ideiglenes adatbázisba végzi, és összeveti a kollekciók dokumentumszámát. | A 8 kollekció/111 dokumentum és az alkalmazásműködés helyreállítása sikeres; a fejlesztői adatbázis felülírása nem része a tesztnek. |
| Feltöltések helyreállítása | A fájlmentés integritását, az alkalmazás általi kiszolgálását és az adatbázissal együtt történő visszaállítását ellenőrizni kell. | 25 fájl tartalom-ujjlenyomata és HTTP-válasza egyezett a scratch alkalmazásban. |
| RTO és RPO | RPO legfeljebb 24 óra; helyi service-RTO-cél legfeljebb 15 perc. | PVC-megtartásos service-RTO: 87,04 s. Backup-alapú alkalmazás-RTO: 11,714 s; konzervatív RPO: 4,373 s. |
| Reprodukálható terhelésvizsgálat | Rögzített k6-image digest, 3 iteráció/s, 60 s, olvasó booking-availability művelet; baseline, outage és recovery azonos profillal és célponttal. | A három fázis összehasonlító eredménye és a service-RTO megőrzött JSON-ban szerepel. |
| Incidenselemzés | Tényalapú idővonal, felhasználói hatás, tünet, kiváltó és hozzájáruló tényezők, beavatkozás, recovery-ellenőrzés, bizonytalanságok és ellenőrizhető megelőző feladatok szerepelnek benne. A megfogalmazás nem személyhibáztatásra épül. | A 2026-12-04-i próba eredeti korlátai és a 2026-12-05-i összehasonlító gyakorlat külön szakaszban dokumentáltak. |

## Tananyag és kapcsolódó források

- [TODO.md – megbízhatóság és helyreállítás](../../../TODO.md)
- [08-as dokumentáció – megfigyelhetőség és SLI/SLO](../08-observability-and-sli-slo/README_OBSERVABILITY_AND_SLI_SLO.md)
- [05-ös dokumentáció – Kubernetes](../05-kubernetes/README_KUBERNETES.md)
- [06-os dokumentáció – GitOps és kiadás-visszaállítás](../06-gitops/README_GITOPS.md)
- [MongoDB StatefulSet és PVC](../../../deploy/helm/restaurant/templates/mongo.yaml)
- [Helyi mentés és visszaállítás-ellenőrzés](../../../scripts/recovery-drill.mjs)
- [Teljes backup-alapú recovery drill](../../../scripts/run-backup-recovery-drill.ps1)
- [Visszaállított feltöltések HTTP- és tartalomellenőrzése](../../../scripts/verify-restored-uploads.mjs)
- [Helyi k6-terhelési profil](../../../scripts/reliability-load.js)
- [Teljes helyi recovery drill futtató](../../../scripts/run-local-recovery-drill.ps1)
- [MongoDB-kiesési gyakorlat utóelemzése](POSTMORTEM_LOCAL_MONGODB_OUTAGE.md)
- [2026-12-05-i visszaállítás-ellenőrzés eredménye](evidence/2026-12-05-mongodb-restore-verification.json)
- [2026-12-05-i teljes backup-restore bizonyíték](evidence/2026-12-05T12-57-05Z-backup-restore-drill.json)
- [2026-12-05-i terhelési baseline eredménye](evidence/2026-12-05-booking-availability-baseline.json)
- [2026-12-05-i baseline–outage–recovery összehasonlító JSON](evidence/2026-12-05T12-24-10Z-local-reliability-drill.json)
- [Kapacitástúllépési rendszerteszt](../../../server/test/system/additional-flows.system.test.js)
- [11. heti tananyag – megbízhatóság, terhelésvizsgálat és incidenselemzés](../../devops/w11_demo-repo/11-megbizhatosag-terhelesvizsgalat-incidenselemzes.md)
- [docs/devops/README.md – a tananyag projektbeli felhasználása](../../devops/README.md)

A feladat sorszáma szerinti 09-es dokumentáció a 11. heti, témájában
közvetlenül kapcsolódó tananyagra támaszkodik. Különösen a mérési szerződés,
az összehasonlítható recovery-mérés, a rollback határai és a konkrét,
ellenőrizhető postmortem-feladatok elveit alkalmazza. A tananyag demóprojektje
módszertani forrás marad, nem kerül a restaurant alkalmazás futtatási vagy
deploy-folyamatába.

## AI-támogatott munkavégzés

A helyi mentés-ellenőrző eszköz, a recovery futtató, az újraindítási
seed-viselkedés korrekciója, a k6-profil és a dokumentáció AI-támogatott
fejlesztéssel készültek. A seed-viselkedés célzott Node.js-teszttel, a
MongoDB-adatok és feltöltések visszaállítása izolált alkalmazáspéldánnyal, a
kapacitáshiba pedig rendszerteszttel lett ellenőrizve.

## Korlátok

Az eredeti fejlesztői adatbázist és PVC-ket a gyakorlatok alatt nem töröltük
vagy írtuk felül. A backup-alapú adat-visszaállítást külön scratch
adatbázisba és ideiglenes alkalmazáspodba végeztük; a forrásadatbázisban csak
egy szintetikus, utólag törölt RPO-marker jelent meg. A külön MongoDB- és
feltöltésmentés nem atomi pillanatkép. A helyi egygépes kind nem bizonyít
host-/lemezvesztés elleni vagy off-site védelmet, automatikus mentést,
többgépes rendelkezésreállást vagy éles helyreállítást.
