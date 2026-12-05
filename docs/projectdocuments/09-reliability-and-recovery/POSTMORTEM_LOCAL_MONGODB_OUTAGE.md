# Helyi MongoDB-kiesési gyakorlat – utóelemzés

## Állapot és hatókör

Ez a dokumentum egy 2026-12-04-én végzett, szándékos helyi hibagyakorlat
utóelemzése. Nem éles incidens, és nem állít többgépes vagy üzemi
rendelkezésreállást. A leírás a
[08-as megfigyelhetőségi dokumentációban](../08-observability-and-sli-slo/README_OBSERVABILITY_AND_SLI_SLO.md)
már rögzített megfigyelésekre támaszkodik; a pontos falióra-időpontokat és a
teljes időtartamot az eredeti futás nem őrizte meg.

## Összefoglaló

A helyi `restaurant-dev` klaszterben a MongoDB StatefulSetet rövid időre nulla
replikára állítottuk. A backend adatbázis-kapcsolata megszűnt, a readiness
`503`-at adott, miközben a liveness `200` maradt. A PVC-t nem töröltük. A
MongoDB visszaállítása után a StatefulSet újra kész állapotba került, a
readiness `200`-ra váltott, az adatbázis-kapcsolat metrikája `1` lett, és a
katalógus API-kérés sikerült.

## Hatás

- A backend readiness az adatbázis elérhetetlensége alatt sikertelen volt.
- A MongoDB-kapcsolat metrikája `0` lett, és a strukturált
  `mongodb_disconnected` esemény megjelent.
- A backend liveness `200` maradt, a Prometheus backend scrape célpontja
  `up=1` állapotú volt.
- A helyreállítás után a MongoDB PVC `Bound` maradt; a gyakorlat nem törölt
  adatot és nem használt mentést.
- Valós felhasználói forgalmat és a kiesés alatti üzleti kérések számát nem
  mértük, ezért a felhasználói hatás mértéke nem ismert.

## Idővonal

Az események sorrendje rekonstruálható, de az egyes lépések pontos időpontja
és időtartama nem maradt meg.

1. A helyi MongoDB StatefulSet replikaszáma `0` lett állítva; a PVC érintetlen
   maradt.
2. A backend readiness `503`-at adott, a liveness `200` maradt, a
   kapcsolatmetrika `0`-ra váltott, és megjelent a lekapcsolódási logesemény.
3. A MongoDB StatefulSet replikaszáma visszaállt, a pod újra kész állapotba
   került.
4. A backend readiness `200` lett, a kapcsolatmetrika `1`-re váltott,
   megjelent a `mongodb_connected` esemény, és a katalóguskérés `200`-at adott.
5. A PVC a gyakorlat alatt és után is `Bound` maradt.

## Behatarolás és beavatkozás

A backend readiness, liveness, MongoDB-kapcsolatmetrika és strukturált
naplóesemény együtt különítette el az adatbázis-függőség kiesését a
backendfolyamat teljes leállásától. A beavatkozás a MongoDB StatefulSet
visszaállítása volt. A PVC megtartása miatt a gyakorlat a szolgáltatás
függőségi helyreállását, nem az adat-visszaállítási eljárást vizsgálta.

## Mi működött jól?

- A readiness jelezte a felhasználói kérések kiszolgálásához szükséges
  adatbázis-függőség kiesését, miközben a liveness jelezte, hogy a backend
  folyamata még fut.
- A metrika és strukturált log segítette a hiba behatárolását.
- A PVC megtartása elkerülte a tesztadatok elvesztését.
- A helyreállást közvetlen readiness- és katalógus API-ellenőrzés igazolta.

## Közreműködő körülmények és bizonyítékkorlátok

- A próba rövidebb volt a readiness probe dokumentált 60 másodperces
  hibaküszöbénél, ezért nem igazolta, hogy a backend Pod `Ready` állapota
  tartós kiesésnél hogyan változna.
- A 2026-12-04-i próbában nem volt azonos terhelési profilú baseline, kiesés
  alatti és helyreállítás utáni mérés. Egyetlen sikeres katalóguskérés nem
  helyettesítette ezt; a későbbi, 2026-12-05-i összehasonlító mérés külön
  kiegészítésként szerepel alább.
- A 2026-12-04-i próbában nem készült mentés, adatbázis-visszaállítás,
  RTO/RPO-mérés vagy teljes felhasználói folyamatot ellenőrző
  helyreállítási próba.
- Az eredeti próba időbélyegei és helyreállítási időtartama nem maradt meg,
  ezért arra a futásra továbbra sem állítható mérhető RTO.

## Megelőző és követő intézkedések

| Teendő | Ellenőrzési bizonyíték | Állapot |
|---|---|---|
| Gitből kizárt helyi MongoDB-mentés és visszaállítás-ellenőrzés | Hash-manifest és kollekció/dokumentumszám-egyezés egy ideiglenes adatbázisban | Elkészült; a 2026-12-05-i ellenőrzés sikeres |
| RPO és mentési gyakoriság meghatározása | Legfeljebb 24 órás mentéskor-ellenőrzés; napi kézi mentés a helyi fejlesztés során | Meghatározva; a mentési szokás folyamatos betartása kézi |
| Korlátozott terhelési összehasonlítás | Azonos k6-profil, üzleti sikerarány, hibaarány, p95 és elmaradt iterációk | A 2026-12-05-i baseline, outage és recovery mérések összehasonlító JSON-ja elkészült |
| Recovery utáni szolgáltatásellenőrzés | Readiness, booking-availability API és ugyanazon terhelési profil újrafuttatása | A 2026-12-05-i gyakorlatban readiness, booking-availability és recovery-terhelés is sikeresen ellenőrizve; a backup-alapú helyreállítás külön gyakorlatban szintén sikeres |

Az intézkedések technikai kontrollokat és reprodukálható ellenőrzést céloznak;
nem egy személy hibáját tekintik gyökérok-magyarázatnak.

## 2026-12-05-i összehasonlítható helyreállítási gyakorlat

Ez a külön, későbbi kontrollált gyakorlat pótolta az eredeti eseménynél
hiányzó, terhelés alatti és utáni mérést. A helyi MongoDB StatefulSetet
nulla replikára skáláztuk, a PVC-t megtartottuk, majd egy replikára
visszaállítottuk. A teljes idővonal és az összesített, titokmentes fáziseredmény
a [háromfázisú összehasonlító JSON-ban](evidence/2026-12-05T12-24-10Z-local-reliability-drill.json)
található.

Mindhárom fázis ugyanazt a 3 iteráció/másodperc, 60 másodperces, csak olvasó
booking-availability profilt, ugyanazt a kiválasztott étterem/időpont
célpontot és ugyanazt a rögzített k6 image-et használta. A futtató 10
előre kiosztott és legfeljebb 15 VU-val dolgozott.

| Fázis | Iteráció | Üzleti sikerarány | Kérés-hibaarány | p95 | Elmaradt iteráció |
|---|---:|---:|---:|---:|---:|
| Baseline | 180 | 100% | 0% | 3,71 ms | 0 |
| MongoDB-kiesés | 181 | 0% | 100% | 2999,65 ms | 0 |
| Recovery | 181 | 100% | 0% | 3,84 ms | 0 |

A MongoDB leállításának kérésétől a readiness és a kiválasztott
booking-availability végpont HTTP 200 válaszáig mért service-RTO **87,04
másodperc** volt, a helyi 900 másodperces célt elérte. A kiesés alatt a
readiness `503` volt; a MongoDB visszaállítása után a StatefulSet ismét kész
lett, a readiness `200`-ra váltott, és a booking-availability ellenőrzés
sikeres volt.

Ez a mérés csak a meglévő PVC mellett végzett szolgáltatás-helyreállítást
igazolja. Nem törölt adatot, nem állította vissza a tényleges adatbázist
mentésből, így önmagában nem mér backup-alapú helyreállítási RTO-t; azt a
külön, alább dokumentált gyakorlat méri. A rövid, helyi és olvasó terhelésből
nem következik éles rendelkezésreállás vagy termelési kapacitás.

## 2026-12-05-i backup-alapú alkalmazás-helyreállítás

A későbbi, külön gyakorlat a MongoDB-adatbázist és a feltöltéseket helyi
mentésből, izolált scratch adatbázisba és ideiglenes backend Podba állította
vissza. A forrás MongoDB- és feltöltési PVC-k megmaradtak. A gyakorlat egy
szintetikus markert írt a forrásadatbázisba a mentés után, igazolta, hogy az
nem szerepelt a visszaállított adatbázisban, majd a takarításban eltávolította
a marker kollekcióját.

Az alkalmazás indulási útvonaláról kiderült, hogy az korábban minden
induláskor újrafuttatta a destruktív seed műveletet, amely törli az
adatbázis-gyűjteményeket és a seedelt képfájlokat. Ez a viselkedés mentésből
visszaállított adatot is felülírhatott volna. A startup most csak teljesen
üres adatbázis esetén seedel; célzott regressziós teszt igazolja, hogy nem
üres, visszaállított adatbázison nem indul seed és nem törlődik a
feltöltési könyvtár.

Az újabb próba 8 kollekciót és 111 dokumentumot állított vissza. Mind a 25
feltöltött fájl tartalma bájtról bájtra egyezett, és az ideiglenes
alkalmazáspéldány mindegyiket HTTP-n keresztül is helyesen kiszolgálta. A
kapacitástúllépési rendszerteszt a scratch adatbázison sikeresen megtöltötte
az idősávot, majd a következő foglalást `409` válasszal elutasította.

| Mérőszám | Eredmény | Cél |
|---|---:|---:|
| Konzervatív RPO | 4,373 s | legfeljebb 24 óra |
| Backup-alapú alkalmazás-RTO | 11,714 s | legfeljebb 15 perc |
| Visszaállított MongoDB | 8 kollekció, 111 dokumentum | forrással egyező számlálás |
| Visszaállított feltöltések | 25 fájl, 6 616 224 bájt; mind kiszolgálva | tartalom- és HTTP-ellenőrzés |

Az RPO a MongoDB dump és az upload-archívum közül a korábbi rögzítési
kezdethez viszonyít. A két adattároló mentése nem atomi pillanatkép. A
backup-alapú RTO a szimulált adatvesztéstől az alkalmazás readiness-,
feltöltés- és kapacitásellenőrzésének sikeréig tart; ez nem keverendő össze
a korábbi, PVC-megtartásos 87,04 s service-RTO-val. A részletes, titokmentes
mérés a [helyreállítási JSON-ban](evidence/2026-12-05T12-57-05Z-backup-restore-drill.json)
található.
