# 11. hét – Kész referencia

Az API scrape-célpontja, a négy RED/gyűjtési panel és a riasztási szabály elkészült. Indítás, 40 másodperc forgalom, majd `python3 lab.py verify --phase ready` ellenőrzi a teljes adatút működését. A runtime konfiguráció a normál v1 állapot; az incidens külön, szabályozott lépésben indítható.

## Előfeltételek

- Python 3.10 vagy újabb a hoston; nincs szükség hostoldali pip-telepítésre.
- Docker Engine vagy Docker Desktop, Compose v2+ és a `--wait` támogatása.
- Első építéshez internet; a függőségeket és image-eket óra előtt töltsd le.
- Célszerű legalább 2 GB szabad RAM és néhány GB lemezterület a Docker számára.
- Szabad helyi portok: API **18111**, Prometheus **19111**, Grafana **13111**, Tempo **13211**.

A szolgáltatások csak `127.0.0.1` címen érhetők el a hostról. A Grafana ebben a helyi tanulókörnyezetben belépés nélkül, Viewer szereppel olvasható. Ne tedd ki nyilvános hálózatra. Nincs szükség felhőfiókra, Kubernetesre vagy a kurzus központi reference-app rendszerére.

## Rögzített környezet

Python image: `python:3.13-alpine`; Prometheus `v3.5.0`; Grafana `12.1.0`; Tempo `2.8.2`. Python csomagok: prometheus-client `0.22.1`, OpenTelemetry API/SDK/OTLP HTTP exporter `1.37.0`. A közvetlen függőségek verziói rögzítettek; ez nem teljes, digest-alapú reprodukálhatósági garancia a base image-re és minden tranzitív csomagra.

## Indulás

Ebben a mappában:

```bash
python3 lab.py up
python3 lab.py urls
python3 lab.py probe
```

Az `up` felépíti az alkalmazásimage-et, futtatja annak 11 tesztjét, elindítja az öt szolgáltatást, majd a hostról is megvárja az előírt végpontok kész állapotát. Az első indulás letöltésekkel több perc lehet. A későbbi indulás a Docker build cache-t használja; az alkalmazás tesztjei ilyenkor csak kódváltozáskor futnak újra a buildben. Külön futtatásuk:

```bash
python3 lab.py test
```

Az API normál válasza HTTP 200, `order_id`, `available`, `trace_id` és `request_id` mezőkkel. A trace ID-t a válasz `X-Trace-ID` fejléce is tartalmazza. A `/healthz` folyamatellenőrzés, a `/readyz` konfiguráció-ellenőrzés; egyik sem hívja végig a katalógust.

## Böngészőben

| Felület | Alapértelmezett cím |
| --- | --- |
| Grafana RED-dashboard | http://127.0.0.1:13111/d/week11-red |
| Grafana Explore | http://127.0.0.1:13111/explore |
| Prometheus Targets | http://127.0.0.1:19111/targets |
| Prometheus lekérdezés | http://127.0.0.1:19111/query |
| Prometheus riasztások | http://127.0.0.1:19111/alerts |
| API-próba | http://127.0.0.1:18111/orders/42 |

Trace megtekintéséhez az Explore felületen válaszd a **Tempo** adatforrást, a Trace ID lekérdezést, majd másold be egy friss kérés trace ID-jét. A háttérben az API HTTP-kliensspanje és a katalógus szerveroldali spanje ugyanahhoz a trace-hez tartozik. A `python3 lab.py trace` ugyanezt a legutóbbi kéréshez parancssorban is ellenőrzi. Az export kötegelt, ezért néhány másodperc késés normális.

## Mérési szerződés

Csak a `GET /orders/<szám>` kérés jogosult esemény. A metrikacímke mindig `/orders/{id}`; a tényleges azonosító és query paraméter nem képez új idősort. A health, ready, metrics és 404-es útvonalak nem kerülnek a RED-számlálóba. A 200 és 503 státuszhoz tartozó számlálók előre létrejönnek nullával.

- `demo_http_requests_total{method,route,status}`: felhalmozott, befejezett API-kérések.
- `demo_http_request_duration_seconds{route}`: klasszikus histogram másodpercben, a klienshívás idejével együtt. A válasz elküldése előtti szerveroldali időt mérjük; ez nem teljes böngészőoldali válaszidő.
- `up{job="api"}`: a Prometheus metrikagyűjtésének állapota, nem üzleti sikeresség.
- JSON-log: UTC-időpont, szolgáltatás, útvonalsablon, státusz, időtartam, hibakategória, release, request ID, trace ID és span ID.
- Trace: valódi HTTP-hívás két szolgáltatás között; minden kérés trace-elése engedélyezett, nincs oktatási mintavétel. Az SDK közvetlenül Tempo-ba exportál OTLP/HTTP-n.

A request ID szolgáltatásonként új érték; a két szolgáltatás közös korrelációs kulcsa a **trace ID**. A `/metrics` a Python kliens alap process-metrikáit is tartalmazza, de a RED-dashboard csak a fenti üzleti családokat kérdezi.

## Forgalom és ellenőrzés

```bash
python3 lab.py load --seconds 40
python3 lab.py query up
python3 lab.py query rate
python3 lab.py query errors
python3 lab.py query p95
python3 lab.py verify --phase ready
python3 lab.py evidence baseline
```

A `load` alapértelmezésben legfeljebb 5 kérést indít másodpercenként, egymás után; lassú válasznál a tényleges ráta csökkenhet. Az `errors` rövidítés **0–1 arány**, a dashboard **százalékot** jelenít meg. A rate kérés/s, a p95 másodperc. A query bármely saját PromQL-t is fogad, például:

```bash
python3 lab.py query 'up{job="api"}'
```

A 30 másodperces ablak és a 2 másodperces scrape szándékosan rövid, órán látható átmeneteket ad. A terhelés leállítása után a rate fokozatosan nullára csökken, a hibaarány/p95 pedig forgalom nélkül nem feltétlenül értelmezhető. Ezért a `verify` parancsot közvetlenül a terhelés után futtasd. A `verify` nem pótolja a tanári magyarázatot: a megfelelő HTTP-státuszt, gyűjtést, mutatókat, provisionált paneleket, riasztási állapotot és a két szolgáltatás közös trace-ét ellenőrzi.

## Két külön hibafajta

**Alkalmazási incidens:** a `python3 lab.py incident` a `config/runtime.json` fájlban 200-ról 40 ms-ra csökkenti az API timeoutját, a release `v2-timeout` lesz. A katalógus továbbra is kb. 80 ms alatt dolgozik. Az API 503-at ad, miközben az `up` értéke 1. A p95 akár csökkenhet is: a gyors hibaválasz nem jobb szolgáltatás.

**Mérési incidens:** a `python3 lab.py scrape-break` az API scrape-portját 8080-ról 8089-re állítja és újratölti a Prometheust. Az alkalmazás továbbra is működhet, de az `up` 0 lesz. A korábbi minták még egy ideig a dashboard ablakában maradnak; nem ígérünk azonnali teljes „No data” állapotot.

A visszaállító parancsok külön kezelik a két hibát:

```bash
python3 lab.py recover
python3 lab.py scrape-fix
```

A `recover` csak az alkalmazás timeoutját állítja 200 ms-ra, `v3-fixed` release-jelöléssel. A `scrape-fix` csak a korábban elrontott portot javítja. Az utóbbit ne futtasd normál állapotban: szándékosan hibával megáll, ha nem találja az egyértelműen javítandó 8089-es targetet. A helper nem találgat és nem ír át tetszőleges konfigurációt.

Az alkalmazások minden üzleti kérés kezdetén újraolvassák a közösen csatolt runtime JSON-t. A kézi javítás és a helper módosítása ezért rebuild nélkül érvényesül. Ez tudatos oktatási egyszerűsítés, nem általános állítás minden szolgáltatás reload-viselkedéséről.

## Fájlok

| Fájl | Szerep |
| --- | --- |
| `app/server.py`, `app/domain.py` | Előkészített alkalmazás, instrumentáció és mérési szerződés. |
| `config/runtime.json` | Timeout, katalóguskésleltetés és release-jelölő. |
| `observability/prometheus.yml` | Scrape-célpontok és szabályfájl. |
| `observability/alerts.yml` | Rövid oktatási riasztási feltétel. |
| `observability/dashboards/red.json` | Négy, forrásból provisionált Grafana-panel. |
| `observability/grafana/` | Előkészített adatforrások és dashboard-provider. |
| `observability/tempo.yaml` | Helyi Tempo és OTLP-vevő. |
| `lab.py` | Saját Compose-projektet kezelő indítás, forgalom és ellenőrzés. |
| `tests/` | Alkalmazási szerződés, timeout és tracecontext tesztjei. |
| `.lab/` | Helyi bizonyítékok és legutóbbi kérés; nem része a kiinduló csomagnak. |

A Grafana felületén a dashboard olvasható. A tartós változás a JSON-forrásban történik, amelyet a provisioning átvesz. Nincs Loki, Collector vagy Alertmanager a stackben: a logot Compose-on keresztül vizsgáljuk, a trace közvetlen SDK-exporttal érkezik, a riasztás pedig a Prometheusban látható. Külső értesítést nem küldünk.

## Leállítás és újrakezdés

```bash
python3 lab.py down
```

Ez kizárólag ennek a mappának a saját, útvonalból képzett Compose-projektjét és két adatvolume-ját törli. Más heteket, konténereket és image-eket nem takarít. A `.lab` bizonyítékok és a módosított forrásfájlok megmaradnak. A Tempo trace-tárolója memóriabeli ideiglenes fájlrendszer; a konténer leállítása/újraindítása után a régi trace-ek elvesznek. Előtte ments bizonyítékot.

Tiszta kezdéshez állítsd le a munkamásolatot, és készíts új másolatot az érintetlen `01-start` vagy `02-complete` mappából. Futó munkamappát ne nevezz át, mert az útvonal a projektazonosító része. Két állapot egymás mellett csak eltérő portokkal fusson; az egyszerű órai útvonalban előbb állítsd le az egyiket.

Egyedi portokhoz ugyanabban a shellben állítsd be a változókat, és minden további parancsot ugyanazzal a környezettel futtass:

```bash
export W11_API_PORT=18121
export W11_PROM_PORT=19121
export W11_GRAFANA_PORT=13121
export W11_TEMPO_PORT=13221
python3 lab.py up
python3 lab.py urls
```

Portütközésnél válassz szabad portokat, ne állíts le ismeretlen konténert. Elavult saját hálózati állapotnál a munkamásolatban `python3 lab.py down`, majd `python3 lab.py up` újraépíti a saját környezetet; ez az adott demó mérési előzményeit törli.
