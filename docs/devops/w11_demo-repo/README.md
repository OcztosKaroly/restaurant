# 12. hét – Kezdő állapot

Az alkalmazás, a dashboard és a kiadási kapu adott. A load.js még csak egy VU-val, 5 s-ig futó smoke teszt, elfogadási küszöbök nélkül. Az órai feladat a mérési szerződés és két dokumentum elkészítése.

A teljes labor innen, lépésről lépésre reprodukálható a
[`fazis/`](fazis/README.md) könyvtár számozott shellszkriptjeivel.

## Mit mutat meg a rendszer?

Egy olvasási API árkalkulációt ad: `GET /quotes/42` → `quote_id: "42"`, `amount_cents: 4200`, `currency: "EUR"`. Az üzleti eredmény része a státuszkód és a tartalom is. Nincs adatbázis vagy módosító végpont; az ismételt olvasás nem hoz létre duplikált üzleti műveletet.

Az API egyszerre **4 munkát** dolgozhat fel. A normál művelet kb. **80 ms**, a lassú konfigurációval **350 ms**. A szabad munkahelyre legfeljebb **200 ms**-ig vár, utána HTTP 503 és `capacity_wait_timeout` következik. A szimulált munka `sleep`: ez **foglalt feldolgozási kapacitást modellez, nem valódi CPU-throttlingot**. A várakozás és aktív munka külön metrika és logmező.

## Az `app` mappa három fájljának kapcsolata

```text
                         k6 / load.js
                        Terheléses teszt
                              |
                              | HTTP-kérések
                              v
                         app/server.py
                           API-szerver
                              |
                              | útvonal, konfiguráció és
                              | kapacitás kezelése
                              v
                         app/domain.py
                 Közös validáció és Capacity
                              ^
                              | ugyanazt a konfiguráció-
                              | validációt használja
                         app/gate.py
                  Jelölt alkalmazása és rollback
                              |
                              | írja vagy visszaállítja
                              v
                     config/runtime.json
                              ^
                              | minden üzleti kérés
                              | elején beolvassa
                              +-------- app/server.py
```

- A `server.py` fogadja a k6 HTTP-kéréseit, kiadja az üzleti választ, és
  előállítja a logokat és Prometheus-metrikákat.
- A `domain.py` tartalmazza az útvonal- és konfiguráció-validációt, valamint
  a négy feldolgozási helyet modellező `Capacity` osztályt.
- A `gate.py`-t a `lab.py gate ...` parancsa használja. Ideiglenesen alkalmazza
  a jelölt konfigurációt, lefuttatja a mérést, és sikertelenség esetén
  visszaállítja az előző `runtime.json` tartalmát.

A `gate.py` tehát nem közvetlenül a `server.py`-t vezérli. A kapcsolatuk a
megosztott `domain.py`-validáción és a `config/runtime.json` fájlon keresztül
jön létre.

Durva elméleti kapacitás: normál állapotban 4 / 0,08 ≈ 50 munka/s, lassú állapotban 4 / 0,35 ≈ 11,4 munka/s. A k6 célja 20 iteráció/s. A mérések nem tökéletesen egyeznek e közelítéssel, de a különbség jól megfigyelhető. A 250 ms p95 és 99% sikeresség órai küszöb, nem univerzális SLO.

## Előfeltételek és verziók

Python 3.10+, Linux/macOS vagy WSL és Docker Compose v2, `--wait` támogatással. Hostoldali pip-telepítés nem szükséges. A helper fájlzárat és Unix felhasználóazonosítót használ; natív Windows Python helyett WSL-ben futtasd. Első indításkor internet és néhány GB szabad Docker-lemezterület szükséges; célszerű legalább 2 GB szabad memória.

Ha a `python3` 3.10-nél régebbi verzióra mutat, a közvetlen
parancsokban használd a telepített verziózott parancsot, például
`python3.10 lab.py up`. A `fazis/` szkriptek ezt automatikusan felismerik;
szükség esetén az `export W12_PYTHON=python3.10` beállítással is
kiválasztható az interpreter.

Python image: `python:3.13-alpine`; prometheus-client `0.22.1`; Prometheus `v3.5.0`; Grafana `12.1.0`; k6 `1.6.0`. A közvetlen verziók rögzítettek, a base image tag nem digest-alapú teljes reprodukálhatósági garancia.

Három állandó szolgáltatás fut: API, Prometheus és Grafana. A k6 csak a mérés idejére indul. A metrikagyűjtés és dashboard már a startban is kész; ezt a héten használjuk, nem újra megépítjük. Nincs Kubernetes, Tempo, Loki vagy felhőfiók a futtatási útvonalban. A rollback itt egy runtime JSON visszaállítása, nem Kubernetes rollout-parancs.

## Indítás és első ellenőrzés

Ebben a mappában:

```bash
python3 lab.py up
python3 lab.py urls
python3 lab.py probe
python3 lab.py verify --phase start
```

Az `up` felépíti az image-et, első buildkor lefuttatja az alkalmazás tesztjeit, majd megvárja a szolgáltatásokat. Cache-ből építve nem feltétlenül futnak újra a tesztek; külön `python3 lab.py test` indítja őket. A `verify --phase start` az üzleti próba, a Prometheus up és a provisionált dashboard meglétét vizsgálja. **Nem teljesítményteszt**, a kész állapotban is használható indulási ellenőrzésként.

| Felület | Alapértelmezett cím |
| --- | --- |
| API | http://127.0.0.1:18112/quotes/42 |
| Grafana dashboard | http://127.0.0.1:13112/d/week12-reliability |
| Prometheus | http://127.0.0.1:19112/query |
| Prometheus Targets | http://127.0.0.1:19112/targets |

A hostportok csak localhoston figyelnek. A Grafana a helyi oktatási környezetben belépés nélkül, Viewer szerepkörrel olvasható. Portütközés esetén ugyanabban a shellben állíts be más értékeket, és minden további parancsot ezzel a környezettel futtass:

```bash
export W12_API_PORT=18122
export W12_PROM_PORT=19122
export W12_GRAFANA_PORT=13122
python3 lab.py up
python3 lab.py urls
```

A k6 a Docker-hálózaton `api:8080` címet használ, ezért a hostportok változása nem írja át a terhelési célpontját.

## Mérési szerződés

A teljes feladat a `FELADAT.md` fájlban van. A referencia:

- `constant-arrival-rate`, `steady` szcenárió: 20 iteráció/s, 30 s.
- 20 előre lefoglalt VU, legfeljebb 40, 5 s gracefulStop.
- Egy iterációban egy kérés, átirányítás és retry nélkül.
- Üzleti siker: HTTP 200 és mindhárom helyes üzleti mező.
- `business_success: rate>0.99`; `http_req_duration: p(95)<250`; `dropped_iterations: count==0`.

A küszöb pontos jelentése 99% **fölötti** sikeresség, 250 ms **alatti** p95 és nulla elmaradt iteráció. Névleg 600 kérés indul; időzítési határon 601 is lehet. A helper 590–610 kérést és azonos iterációszámot fogad el. A teljes k6-futás eredményét értékeli, nem a Prometheus gördülő ablakával helyettesíti azt.

```bash
python3 lab.py profile-check
python3 lab.py load baseline
python3 lab.py verify --phase ready
```

A `profile-check` a tényleges script k6 által értelmezett profilját és küszöbeit vizsgálja. A start smoke profilja szándékosan nem teljesíti. A mérés automatikusan menti a JSON-összegzést, a konfigurációt, script-hash-t, UTC-alapú időpontokat, k6-kimenetet, API-logokat és metrikalekérdezéseket a `.lab/runs/` mappába. A `.lab/latest.json` a legutóbbi futásra mutat.

A `verify --phase ready` friss, legfeljebb 5 perces mérést követel, amely ugyanazzal a scripttel és jelenlegi konfigurációval futott. Nem elég régi riportot mutatni egy másik állapotról. A fenti profil az órai szerződés; ez az ellenőrzés nem általános k6-konfigurációminősítő.

## Incidens és helyreállítás

Csak a mérési szerződés elkészülte után:

```bash
python3 lab.py incident
python3 lab.py load incident
python3 lab.py verify --phase incident
python3 lab.py logs
python3 lab.py query up
```

**A `load incident` várható kilépési kódja 99**, mert a k6 threshold hibát jelez. Interaktív terminálban folytasd a következő paranccsal. `set -e` shellszkriptben ezt az elvárt kódot külön kell kezelni; ne fedd el tetszőleges hiba elfogadásával.

A terhelés alatt 503-as kérések és 250 ms fölötti p95 várható, miközben `up=1`. A forgalom leállása után egy külön `probe` ismét sikerülhet, mert nincs sor; ettől a terhelés melletti incidens valós. A `verify --phase incident` PASS azt jelenti, hogy a tervezett hibás mérés igazolt, nem egészséges rendszert.

```bash
python3 lab.py recover
python3 lab.py load recovery
python3 lab.py verify --phase ready
```

A recover a jó v1 konfigurációt állítja vissza. Az alkalmazás minden kérés elején olvassa a runtime JSON-t; nincs szükség rebuildre. A már megkezdett kérések a saját korábbi konfigurációjuk szerint fejeződnek be. A load megvárja a k6-futás végét, így az egymás után kiadott órai lépések elválaszthatók.

## Kiadási kapu: pozitív és negatív próba

```bash
python3 lab.py gate good
python3 lab.py gate slow
```

A jó profil mérés után aktív marad. A lassú profil elutasításakor a kapu **3-as kilépési kódot** ad, és visszaállítja a kapu indítása előtti konfigurációt. Ez nem mindig v1: ténylegesen az előző állapotot menti és állítja vissza. Normál konfigurációból kezdd a kísérletet.

A kapu előbb ellenőrzi a mérési szerződést, majd betölti a jelöltet, új terhelést futtat és a k6-kimenetet önálló numerikus feltételekkel is összeveti. Hiba vagy Ctrl-C/SIGTERM megszakítás esetén a Python takarító ága visszaállít. **SIGKILL, gépleállás vagy Docker-kiesés ellen ez nem tranzakciós infrastruktúragarancia**; ilyenkor kézi állapotellenőrzés és recover szükséges.

A visszaállítás után a régi, lassú konfigurációhoz tartozó riport nem érvényes recovery-bizonyíték:

```bash
python3 lab.py load after-gate
python3 lab.py verify --phase ready
```

Ez **tesztkörnyezetben működő kiadási próba**: a jelölt a mérés alatt aktív, tehát ez nem forgalommentes production pre-deployment gate. A tartós kontroll az, hogy a rossz jelölt nem marad elfogadva. Valódi kiadási folyamatban külön tesztkörnyezet, megfelelő jogosultságok és kompatibilitási feltételek szükségesek.

## Mit figyelj a dashboardon és logokban?

Hat panel: forgalom, hibaszázalék, histogram-p95, aktív munka, várakozó kérések, up. A 15 s-os gördülő ablak még tartalmazhat korábbi mintákat. A Prometheus histogram becsült p95-e és a k6 kliensoldali, teljes futásra adott p95-e nem szükségképpen egyezik. A 2 s-os scrape rövid sorcsúcsokat ki is hagyhat.

A logmezők: időpont, request ID, útvonalsablon, státusz, reason, release, work_ms, wait_ms, duration_ms. A `work_ms` a szimulált munka konfigurált ideje, a `wait_ms` mért várakozás. A health, ready, metrics és 404 nem növeli az üzleti számlálót; a konkrét azonosító nem metrikacímke. Az `up` a scrape eredményét mutatja, nem a teljesítményszerződés teljesülését.

## Fájlok és munkahatár

| Fájl | Szerep |
| --- | --- |
| `load.js` | Hallgató által kiegészítendő mérési profil; üzleti kérés és riportírás előkészítve. |
| `RUNBOOK.md` | Helyreállítási eljárás. |
| `POSTMORTEM.md` | Hatás, idővonal, okok és ellenőrizhető teendők. |
| `app/`, `tests/` | Adott alkalmazás, kapu és szerződéstesztek. |
| `config/profiles/` | Jó és szándékosan lassú release-jelöltek. |
| `config/runtime.json` | Aktuális, kérésenként beolvasott konfiguráció. |
| `observability/` | Adott metrikagyűjtés és provisionált dashboard. |
| `lab.py` | Saját projektre korlátozott futtatás, mérés, kapu és ellenőrzés. |
| `.lab/` | Futási bizonyítékok, nem a tiszta kezdő állapot része. |

A feladatban a `load.js`, `RUNBOOK.md` és `POSTMORTEM.md` változik. A bizonyíték alapján végzett recover a runtime konfigurációt módosítja. A kész megoldás nem a küszöbök lazításával, a 503-ak elrejtésével vagy a helper átírásával javul meg.

## Leállítás és tiszta újrakezdés

```bash
python3 lab.py down
```

Ez csak az adott mappa abszolút útvonalából képzett Compose-projektet és két adatvolume-ját távolítja el. A forrásfájlokat és `.lab` bizonyítékokat megtartja. Új órához készíts friss másolatot a startból. Futó mappát ne mozgass át: a projekt neve az útvonalhoz kötődik. A két állapot azonos hostportokkal egymás után fusson.

A helper az ugyanabban a mappában indított módosító/mérési műveleteket fájlzárral sorosítja. A dashboard olvasása és a query közben megengedett. Kézi fájlátírás és közvetlen Docker-parancs megkerülheti ezt a védelmet, ezért az órán a helper útvonalát kövesd.
