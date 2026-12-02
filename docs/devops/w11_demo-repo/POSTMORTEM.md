# Kapacitáscsökkenés terhelés alatt – referencia-postmortem

Ez tanári mintamegoldás. A saját órai futás időpontjait és számait a `.lab/runs` alapján kell behelyettesíteni; az alábbi okfejtés a demó ismert, mérhető szerződésére épül. A szállított tiszta audit tényleges eredményei a közös `verification/report.json` fájlban találhatók.

## Hatás

A quote olvasási művelet adott érkezési profil mellett megnövekedett várakozással, 503-as válaszokkal és küszöb fölötti p95-tel működött. Az API folyamata és scrape-végpontja elérhető maradt. A művelet csak olvas, így nincs megismételt írás miatti adatjavítási feladat.

## Idővonal és bizonyíték

1. Baseline: jó konfiguráció, friss k6-riport és sikeres ready ellenőrzés.
2. Változás: v1/work80ms → v2-slow/work350ms, a kapacitás továbbra is4.
3. Incidens: azonos20/s profil, növekvő várakozás és capacity_wait_timeout; a k6 99-cel zárul.
4. Mitigation: a korábbi jó konfiguráció visszaállítása.
5. Recovery: új terhelés és sikeres ready ellenőrzés.
6. Kontrollpróba: jó jelölt elfogadva, lassú jelölt elutasítva és előző konfiguráció visszaállítva.

A futási kezdő/befejező Unix-idő UTC-re alakítható; a logok ISO UTC-időbélyeget tartalmaznak. A fájlnevek run_id-t használnak. A baseline és incident egyező script-hash-e segít igazolni az azonos tesztet.

## Tény és hipotézis

Az egyik hipotézis szerint nagyobb lett az érkező terhelés; ezt azonos k6-profilt, kb.600 indított kérést és dropped0 értéket mutató riport gyengíti. A másik szerint csökkent a feldolgozási kapacitás; ezt a work_ms változása, a mért várakozás és a capacity_wait_timeout támogatja. A jó profil visszaállítása után azonos terhelés mellett visszatérő siker további oksági bizonyíték.

## Kiváltó esemény és hozzájáruló tényező

A kiváltó változás a munkánkénti foglalási idő80-ról350ms-ra növelése. Négy munkakerettel a durva kapacitás50/s-ról11,4/s környékére esik, ami a célzott20/s alá kerül. A várakozás200ms-nál véget ér, ezért a lassúság egy része503-ként jelenik meg. Ez nem bizonyított CPU-throttling: a modell sleep-pel tartja foglalva a helyeket.

A hozzájáruló hiányosság az volt, hogy a start smoke tesztje1VU-val és threshold nélkül nem alkotott teljesítmény-elfogadási kaput. A check és a zöld folyamatkilépés összekeverése miatt gyenge bizonyítékra lehetett volna támaszkodni.

## Mi működött, mi változik?

A strukturált logok és a korábban előkészített műszerfal segítették a vizsgálatot. Az egyértelműen visszaállítható runtime konfiguráció gyors mitigationt tett lehetővé. A recoveryt külön mérés igazolta, nem pusztán az átírt fájl.

Minden terhelési kérés legfeljebb 64 karakteres, validált `X-Request-ID`-t
használ. Ugyanez az érték jelenik meg a válaszfejlécben, a JSON
`request_id` mezőjében és a strukturált API-logban, így a sikeres és a
kapacitás miatt elutasított kérés is végigkövethető. Az azonosító nem
Prometheus-label és nem k6-tag.

Tartós kontroll: a megadott k6-szerződés kerüljön minden ilyen konfigurációjelölt tesztkörnyezeti kapujába. Felelős szerepkör: a kiadási folyamat karbantartója. Határidő: a következő ilyen konfiguráció kiadása előtt. Elfogadás: gate good0, gate slow3, az előző runtime tényleges visszaállása és friss recovery PASS; hiányos profil nem indulhat el jelöltmérésként.

## AI-javaslat értékelése

Elutasítandó javaslat: emeljük a p95 küszöböt600ms-ra. Ez az eredeti szolgáltatási szerződést változtatná meg, nem a megfigyelt kapacitáscsökkenést oldaná meg. Elfogadható javaslat: a bizonyítékok alapján állítsuk vissza a jó profilt, és ugyanazzal a terheléssel ellenőrizzük.

## Maradó korlátok

A teszt rövid, szintetikus és helyi. Nem bizonyít production kapacitást, hosszú távú SLO-t vagy adatbázis-kompatibilitást. A tesztkörnyezeti kapu a jelöltet a mérés idejére aktiválja; elkülönített éles canary/blue-green megoldást nem valósít meg. A kapu maga is kód, ezért a visszaállítását negatív és megszakításos próbával is ellenőrizni kell.
