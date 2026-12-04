# Megfigyelhetőség, dashboard és SLI/SLO

## Rövid indoklás és összefoglalás

Ez a dokumentum a metrikák, naplózás, dashboard és szolgáltatási célok
követelményéhez készült megvalósítást és annak ellenőrzési keretét rögzíti.
Az első helyi inkrementum már tartalmaz backend-instrumentációt, Prometheus-
és Grafana-konfigurációt, előre betöltött dashboardot és SLI/SLO-szabályokat.
A helyi dev Kind-klaszterben az alapműködési út ellenőrzése sikerült:
Grafana egészséges, a dashboard betöltődött, és mindhárom Prometheus
scrape-cél elérhető. A Grafana dashboardot a felhasználó böngészőben
vizuálisan ellenőrizte. Legalább 20 API-eseménnyel és foglalási művelettel
az SLI-k adatútját is ellenőriztük; a sikeres foglalás és lemondás `success`
metrikájára célzott integrációs teszt készült. A kontrollált Prometheus
szabályteszt 95%-os rendelkezésreállási SLI-t és az 5 perces SLO-riasztás
aktiválódását igazolja. A frontend readiness- és a Kubernetes
Deployment-állapotot is gyűjtjük a helyi klaszterből.

## Működési hatókör

A projekt egyszemélyes, nem éles célú fejlesztés. A megfigyelhetőségi
megoldásnak egy fejlesztői gépen, reprodukálhatóan kell futnia; felhős
telepítés és több fizikai gépre történő szétosztás nem cél.

A repository `start.ps1 --dev` útvonala helyi Kind-klasztert és Helm-et használ.
A Grafana és Prometheus ugyanebbe a helyi fejlesztői klaszterbe kerül; nem kell
külön Grafana-programot vagy külső szolgáltatást telepíteni. A `kind`, a Helm
és a `kubectl` a helyi klaszter létrehozásához és kezeléséhez szükséges
eszközök.

## Megvalósított első inkrementum

| Terület | Megvalósítás | Állapot |
|---|---|---|
| Liveness és readiness | A `/api/health` megtartja a liveness szerepét; az új `/api/health/ready` MongoDB-kapcsolat nélkül 503-at ad. A Helm readiness probe az új útvonalat használja. | Kód és célzott teszt megvan |
| HTTP-metrikák | Kérésszám és késleltetési hisztogram; útvonalsablon, ismert HTTP-metódus és státuszkategória címkékkel. Az összesített API-kérésszámláló négy státuszkategóriája már induláskor nulla értékkel regisztrálódik; az SLI ezekből kizárja a 4xx válaszokat. | Kód és célzott teszt megvan |
| Foglalási folyamat | Létrehozási és lemondási műveletek összesített `success`, `rejected` vagy `error` kimenettel. Az üzleti elutasítás nem számít alkalmazáshibának. | Kód és célzott teszt megvan |
| MongoDB | Kapcsolatállapot-metrika és a readiness ellenőrzése. | Kód és célzott teszt megvan |
| Strukturált naplók | JSON indulási, adatbázis-, adatbetöltési és kérésesemények; URL, kérés-törzs, token és személyes adat nélkül. | Kód és titokmentesítési teszt megvan |
| Metrikavégpont | A `/metrics` külön 9464-es HTTP-porton fut. Helmben csak belső `ClusterIP` Service teszi elérhetővé a Prometheusnak. | Kód és renderelés ellenőrizve |
| Helyi monitoring stack | Prometheus, Grafana és kube-state-metrics csak a `dev` values-fájlban engedélyezett; mindhárom image digesttel rögzített. A Prometheus TSDB-je 1 GiB-os PVC-n marad pod- és Helm-frissítés után is; a `Recreate` stratégia kizárja az egy PVC-re író párhuzamos Prometheus-podokat. | Helyi telepítés és újraindítás utáni API-ellenőrzés sikeres |
| Dashboard és SLI/SLO | Három gördülő 7 napos SLI, rögzített célok, hibakeret és Prometheus-figyelmeztetési szabályok; legalább 20 esemény szükséges a kiértékeléshez. A 12 panel API-, adatbázis-, frontend-, Kubernetes- és scrape-állapotot, valamint a mérési mintát mutatja. Kevés minta esetén az SLI-panelek szürke „Kevés adat (<20)” állapotot adnak. | Prometheus-szabályteszt és helyi Grafana/Prometheus ellenőrizve |
| Kubernetes és frontend állapot | A frontend `/` readiness próbájának eredménye és a frontend/backend kívánt, illetve elérhető példányszáma namespace-re korlátozott kube-state-metricsből érkezik. | Helyi klaszteren scrape, panel és riasztás ellenőrizve |

Az ellenőrzés a backend 19/19 unit tesztjét, a Helm lint/renderelést mindhárom
környezethez, valamint a Prometheus `promtool check config`,
`promtool check rules` és `promtool test rules` futtatását foglalta magában.
A helyi klaszterben a Helm release sikeresen települt; a Grafana
`/api/health` végpontja `database=ok` állapotot adott. A Prometheus saját,
backend- és kube-state-metrics célja `up` állapotú. A frontend és backend
kívánt/elérhető példányszáma egyaránt `1`, az adatbázis-kapcsolat metrikája
`1`; a Grafana API 12 dashboard-panelt igazolt. A dashboard böngészős
vizuális ellenőrzését a felhasználó korábban megerősítette. A MongoDB-kiesés
és helyreállítás ellenőrzésének részleteit alább rögzítem.

A 10. heti tananyag kérésszám-, hibaarány-, p95- és `up` panelmintájához
igazodva a dashboard két idősoros panellel bővült: API-válaszidő p95 és 5xx
hibaarány. A p95 a külön, útvonaltól független kumulatív bucket-számlálókon
előbb `rate()`-et, majd `le` címkét megőrző összesítést használ. A gyakorlat
503-as arányra mutat példát;
itt az összes API 5xx válasz szerepel, mert ez a projekt SLO-jának megfelelő
szerveroldali hibakör. A hibaarány csak pozitív jogosult forgalomnál és
elérhető backend scrape mellett ad 0%-ot; forgalom vagy mérési adat hiányában
nem helyettesíti az eredményt nullával. A két panel PromQL-kifejezése
Prometheusban sikeresen lefutott, a p95 0,0475 másodpercet, a hibaarány 0%-ot
adott. A dashboard a frontend és Kubernetes állapotpaneljeivel 12 panelesre
bővült; egy külön mérési-minta panel mutatja a gördülő 7 nap API-kérés- és
foglalásiművelet-számát.

## Tervezési alapelvek

A 10. heti megfigyelhetőségi és SRE-tananyag alapján a megoldásnak az
adatút egészét kell igazolnia: az alkalmazás hozza létre a jelet, a gyűjtő
eléri azt, a tároló friss adatot tartalmaz, a dashboard pedig helyes
lekérdezést jelenít meg. Egy működő dashboard vagy Prometheus-példány önmagában
nem bizonyítja az alkalmazás működését.

- A metrikák összesített állapotokat és trendeket mérjenek; a naplók egyedi
  események diagnózisát segítsék.
- A metrikacímkék maradjanak alacsony kardinalitásúak: például metódus,
  útvonalsablon és státuszkategória használható. Felhasználói azonosító,
  foglalásazonosító, request ID, nyers URL és query string ne legyen
  metrikacímke.
- A naplók legyenek következetes, strukturált mezőkkel ellátva, és ne
  tartalmazzanak jelszót, tokent, személyes vagy szükségtelen kérésadatot.
- A health és a readiness jelentését külön kell meghatározni. A szolgáltatás
  alapvető HTTP-elérhetősége nem azonos a MongoDB, illetve a foglalási
  felhasználói út sikerességével.
- Az SLI nevezője, a „jó” esemény definíciója és az értékelési ablak legyen
  egyértelmű. SLO-célértéket és hibakeretet a mérési mód és a projekt
  használati mintája alapján kell rögzíteni, nem önkényesen átvenni.
- Csak olyan komponenst érdemes bevezetni, amely egy meghatározott mérési,
  diagnosztikai vagy riasztási igényt teljesít; a heti demonstrációs
  munkapéldány nem alkalmazás- vagy telepítési forrás.

## SLI-k, SLO-k és hibakeret

Az itt szereplő célok helyi, oktatási célú ellenőrzési küszöbök, nem éles
szolgáltatási ígéretek. Mindhárom SLI gördülő 7 napot vizsgál. Legalább
20 releváns esemény szükséges; alacsonyabb mintánál a szabály nem ad
értékelést, így a kevés forgalom nem látszik tévesen 100%-os eredménynek.

| SLI | Jó esemény / nevező | SLO | Hibakeret |
|---|---|---:|---:|
| API rendelkezésre állás | 2xx/3xx válaszok / 2xx, 3xx és 5xx API-kérések; a 4xx kliens- és üzleti válaszokat, valamint a health végpontokat kizárja | legalább 99% / 7 nap | legfeljebb 1% 5xx |
| API-késleltetés | Legfeljebb 1 másodperces 2xx/3xx/5xx API-kérések / összes ilyen API-kérés | legalább 95% / 7 nap | legfeljebb 5% lassú kérés |
| Foglalási művelet kezelése | `success` vagy `rejected` kimenetű létrehozás/lemondás / összes létrehozási és lemondási kísérlet | legalább 99% / 7 nap | legfeljebb 1% alkalmazáshiba |

Az útvonalanként címkézett HTTP-idősorok csak az adott útvonal első kérésénél
jönnek létre. Emiatt az `increase()` az első mintát kiinduló számlálóértéknek
tekintheti, és egy ritkán használt útvonal első kérését nem feltétlenül
számolja bele. Az API-forgalmi grafikon és az SLI ezért egy külön, alacsony
kardinalitású, státuszkategóriánként előre nullázott számlálót használ; a
2xx/3xx/4xx/5xx kérések ebben mind megjelennek, míg a SLI nevező a 4xx
válaszokat kizárja. A p95-grafikon útvonaltól független, előre nullázott
időtartam-bucketeket használ, ezért egy ritka útvonal első kérése is
megjelenik a p95-mintában. A késleltetési SLI számlálója és nevezője ugyanazon
időtartam-bucketek `le="1"` és `le="+Inf"` sorozatából készül, a 4xx
státuszkategória kizárásával; így a két fél ugyanazt a jogosult kéréskört
használja, a `le="1"` számláló pedig a `le="+Inf"` nevező részhalmaza. A
szabály nem vágja le az eredményt: ha 100% fölötti érték jelenik meg, azt
metrika- vagy lekérdezési hibaként kell kivizsgálni. A foglalási műveletek
összes `operation`/`outcome` sorozata szintén már a backend indulásakor nulla
értékkel regisztrálódik. A Prometheus ezekről a kérésforgalom előtt gyűjtött
alapmintát használja, a rögzítési szabályok pedig ezekből számolják a gördülő
ablakot.
Az új kérés a következő scrape és recording-rule ciklus után jelenik meg; a
7 napos SLI-k 20 alatti mintánál továbbra is szürke „Kevés adat (<20)”
állapotúak. A backend újraindítása a memóriában tartott számlálókat nullázza,
de a Prometheus PVC-jén lévő idősorok megmaradnak; az `increase()` a
megfigyelt számláló-visszaállást kezeli. A forgalom nélküli 5 perces p95/5xx
grafikon üres állapota szándékos: nem jelent nullamásodperces késleltetést
vagy 0%-os hibaarányt.

A kapacitáshiány, az érvénytelen bemenet és más üzletileg kezelt 4xx válasz
`rejected` eredmény; nem számít backend-hibának. A controller által
észlelt belső létrehozási vagy lemondási hiba `error` kimenetként kerül a
foglalási metrikába akkor is, ha a meglévő API-válasz 400-as státuszt ad.

A Prometheus 5 percig fennálló SLO-sértés esetén helyi `warning` riasztást
értékel. Nincs Alertmanager, külső értesítés vagy ügyeleti folyamat; a
riasztás állapota a helyi Prometheus felületén ellenőrizhető. A Prometheus
15 napos megőrzése 1 GiB-os, helyi PVC-n történik, ezért az idősorok Pod-
újraindítás és Helm-frissítés után megmaradnak. A Helm release törlése vagy a
`cleanup` a PVC-t is eltávolítja; a PVC nem biztonsági mentés. A Kubernetes
Deployment-példányszám és a
kube-state-metrics elérhetőségének külön riasztása rendre 2 percet, illetve
1 percet vár.

A Prometheus Deployment `Recreate` stratégiát használ, mert az egyetlen TSDB
PVC-t egyszerre csak egy Prometheus-pod írhatja. Az újraindítási ellenőrzés
után a PVC `Bound` maradt, egyetlen Prometheus-pod futott, mindhárom scrape
target `up=1` állapotú volt, és mindhárom SLI értéke `1.0` maradt. Ez
megerősítette az idősorok megőrzését a podcserén keresztül.

## Helyi futtatás és ellenőrzés

1. A repository gyökeréből indítsd a fejlesztői környezetet és a metrika-
   port-forwardokat:

   ```powershell
   .\start.ps1 --dev --metrics
   ```

   Git Bashből: `./start.sh --dev --metrics`. A port-forwardok a háttérben
   futnak, a parancs visszatér; a `stop` és a `cleanup` (`--dev`) leállítja
   őket (PID-fájl és naplók: `tmp/`). A továbbítások csak a `127.0.0.1`
   címre kötnek.

   Ez a projekt meglévő helyi Kind-klaszterét és Helm chartját használja. A
   `values.dev.yaml` bekapcsolja a monitoring stack-et; test és prod
   konfigurációban az alapértelmezés kikapcsolt.
2. Ha a kevés forgalom miatt az SLI-panelek még „Kevés adat (<20)” állapotúak,
   indíts helyi szimulált forgalmat a repository gyökeréből:

   ```powershell
   .\scripts\simulate-traffic.ps1
   .\scripts\simulate-traffic.ps1 -Count 50
   ```

   Git Bashből:

   ```bash
   bash ./scripts/simulate-traffic.sh
   bash ./scripts/simulate-traffic.sh 50
   ```

   Az alapértelmezett 25 ismétlés mindegyike egy 200-as katalógus-GET-et és
   egy 400-as, validáció miatt elutasított foglalási POST-ot küld; a POST
   validációja a foglalás adatbázisba írása előtt történik. Így a
   rendelkezésreállási és késleltetési SLI legalább 25 jogosult API-mintát,
   a foglalási SLI pedig 25 kezelt elutasítást kaphat. A darabszám 1–1000
   közé állítható. A szkript kizárólag a helyi `127.0.0.1:7400` címet hívja,
   előbb readiness-ellenőrzést végez, és váratlan HTTP-státusznál leáll.
   A Prometheus scrape- és szabálykiértékelési ciklusa miatt a panelek
   frissüléséhez legfeljebb körülbelül 45 másodpercet várj.

   Ez megfigyelhetőségi bemutatóforgalom, nem kapacitás- vagy
   teljesítményteszt. A szimulált és az egyéb helyi forgalom ugyanazokba a
   metrikákba kerül, ezért a szkript futtatását és darabszámát kezeld a
   megfigyelt minta részeként. A PowerShell és a `curl` használata szándékos:
   ehhez a kis, helyi alkalmazáshoz nem szükséges külön terhelésgeneráló
   függőséget telepíteni.
3. Nyisd meg a kívánt felületet:

   - Grafana dashboard: `http://127.0.0.1:3000`
   - Prometheus lekérdezés: `http://127.0.0.1:9090/graph`
   - Prometheus scrape-célok: `http://127.0.0.1:9090/targets`
   - Nyers backend-metrikák: `http://127.0.0.1:9464/metrics`

   A dashboard előre betöltődik, anonim, csak olvasó jogosultsággal. A
   szolgáltatásoknak nincs NodePortjuk; a port-forward kizárólag a helyi
   gépről teszi őket elérhetővé. A 7 napos SLI-panelek legalább 20 jogosult
   esemény alatt szürke „Kevés adat (<20)” állapotot és a mérési mintát
   mutatják; ez nem SLO-hiba és nem sikeres SLI. A p95 és az 5xx arány csak
   pozitív 5 perces API-forgalom mellett értelmezhető. Ha csak
   `.\start.ps1 --dev` futott, ugyanazok a szolgáltatások kézzel is
   továbbíthatók `kubectl port-forward` paranccsal.

   A dashboard alapnézete az utolsó 1 óra, hogy az újraindítás után gyűjtött
   friss minták is láthatók maradjanak. Az SLI-k ettől függetlenül a Prometheus
   szabályaiban a teljes gördülő 7 nap alapján számolódnak; a stat kártyák a
   legutóbbi értéket kérdezik le.

## Frontend- és Kubernetes-állapot

A frontend- és backend Deployment kívánt és elérhető példányszámát a
`kube-state-metrics` szolgáltatja. Ez kizárólag az aktuális Helm namespace-ben
figyel Podokat és Deploymenteket; a hozzá tartozó ServiceAccount csak
namespace-szintű `list`/`watch` jogosultságot kap erre a két erőforrástípusra.
Az image tagje és digestje rögzített, a pod nem root felhasználóval, read-only
fájlrendszerrel és resource limitekkel fut. A monitoring stackkel együtt csak
a `dev` values-fájl kapcsolja be.

A frontend Deployment elérhető példányszáma közvetetten, a Kubernetes által
jelentett Ready állapoton keresztül mérődik. A frontend meglévő readiness
probe-ja HTTP GET kéréssel ellenőrzi a `/` útvonalat; ez a helyi frontend
folyamat és Kubernetes readiness útját igazolja, de nem teljes böngészős
felhasználói folyamatot vagy külső hálózati elérhetőséget. A dashboardon
külön panel mutatja a frontend Ready példányszámát, a frontend/backend
kívánt és elérhető replikáit, valamint a kube-state-metrics scrape-állapotát.
Két percig fennálló replikaeltérés, illetve egy percig hiányzó vagy sikertelen
Kubernetes-metrika scrape helyi `warning` riasztást vált ki.

2026-12-04-én a helyi Helm-frissítés után a kube-state-metrics pod Ready lett,
a Service endpoint a podra mutatott, és a Prometheus mindhárom targetje
(`prometheus`, `restaurant-backend`, `restaurant-kube-state-metrics`) `up`
állapotú volt. A Prometheus a frontend és backend esetében is 1 kívánt és 1
elérhető replikát, a MongoDB kapcsolatmetrikában `1` értéket adott. A Grafana
API a 12 paneles dashboardot adta vissza; a Kubernetes-szabályok `inactive`
állapotban voltak a működő normál állapotban. A böngészős ellenőrzés az új
frontend- és Kubernetes-panelen `1` értéket mutatott. A vizsgált 5 perces
ablakban nem volt jogosult API-forgalom, ezért a p95/5xx idősor nem adott
adatot. Azóta a dashboard a 7 napos minta darabszámát külön mutatja, és a
küszöb alatti SLI-ket szürke „Kevés adat (<20)” állapotra képezi le, nem piros
SLO-hibára. A 2026-12-04-i ellenőrzésben mindhárom scrape-cél `up=1`, de a
7 napos API-kérésszám és foglalásiművelet-szám egyaránt `0` volt; ezért a
szürke állapot helyes, a 5 perces p95 és 5xx panel üressége pedig forgalom
hiányát jelzi, nem nulla hibaarányt.

A Grafana korábbi 7 napos alapnézete a friss újraindítás után 30–60 perces
lépésközzel kérdezte le az idősorokat, így a legutóbbi percek mintáit
kihagyhatta annak ellenére, hogy az azonnali Prometheus-lekérdezések működtek.
Ezért rövidült az alapnézet 1 órára, és ezért kérdeznek a pillanatnyi állapotot
mutató kártyák instant értéket; a rögzített 7 napos SLI-ablak nem változott.

Az alacsony forgalmú adatút javítását célzott backend-tesztek igazolják:
induláskor az összesített API- és SLI-számlálók nulla értékkel láthatók, az
API-middleware mind a négy státuszkategóriát rögzíti, a health kéréseket
kizárja, a 4xx kéréseket pedig nem teszi az API SLI nevezőjébe. A
Prometheus-szabályteszt a
40 kérésből álló szintetikus mintán a 95%-os rendelkezésreállási és
késleltetési értéket, a 4xx válaszok kizárását, valamint a 20 alatti minta
„Kevés adat” állapotát ellenőrzi. A késleltetési számláló és nevező közös
bucketforrását és a 4xx válaszok kizárását ellenőrzi; nincs benne
eredménykorlátozás. A fejlesztői indítóparancs most a helyi `:dev` image-ek
betöltése után újraindítja a backend- és frontend-Deploymentet, így az
ismételt indításkor is biztosan a friss kód fut.

2026-12-04-én a friss dev telepítés után megvártam, hogy Prometheus rögzítse
az új backend nulla értékű API-számlálóját, majd a frontend NodePorton
elérhető API-proxy útján (`http://127.0.0.1:7400/api/restaurants?...`) egy
`GET` kérést küldtem. A válasz `200` volt; a gördülő SLI-mintaszám `1.034`-ra
nőtt (a panel `decimals: 0` beállítása miatt egészre kerekítve `1`-et mutat),
az API-forgalom
görbe körülbelül `0.0071` kérés/másodpercet, az összesített p95-panel pedig
`0.0475` másodpercet mutatott. A rendelkezésreállási és késleltetési kártyák
a `-1` belső értéket adták, amelyet a Grafana szürke „Kevés adat (<20)”
állapotként jelenít meg. A Grafana API 12 panelt és az új, útvonaltól
független API-forgalmi lekérdezést igazolta. Ez a frontend proxy → backend →
metrika → Prometheus → Grafana adatút élő ellenőrzése; nem teljes foglalási
vagy böngészős felhasználói folyamat, és nem SLO-teljesítési bizonyíték.

## Reprodukálható SLI-riasztás teszt

A `observability/sli-rules.test.yml` Prometheus `promtool test rules` tesztje
kontrollált, szintetikus kérésszámlálókat használ. A 19 jó és 1 hibás kérés
95%-os gördülő 7 napos rendelkezésreállási SLI-t eredményez, ami a 99%-os
cél alatt van. A teszt ellenőrzi, hogy az alert 5 percnél még `pending`, majd
5 perc 30 másodpercnél `firing`. További tesztesetek ellenőrzik a hiányzó
frontend replika miatti 2 perces, illetve a hibás kube-state-metrics scrape
miatti 1 perces riasztást. Az idő virtuálisan halad, ezért nincs ötperces
valós várakozás, MongoDB-leállítás vagy élő API-hibaterhelés. A CI ugyanazt a
`promtool test rules` ellenőrzést futtatja.

A projektgyökérből futtatható ellenőrzés a repository-ban rögzített
Prometheus image-et használja:

```powershell
$observability = "$((Get-Location).Path)\deploy\helm\restaurant\observability:/etc/prometheus:ro"
docker run --rm --entrypoint=/bin/promtool `
  -v $observability `
  prom/prometheus@sha256:87693aa00ec4c4460b9ee0d24ae687a456c6c05a3969a6ef094e5252789fd1e7 `
  test rules /etc/prometheus/sli-rules.test.yml
```

Az ellenőrzött bizonyíték a backend célzott tesztje, a három Helm-környezet
lintje/renderelése, a Prometheus konfiguráció- és szabályellenőrzése, a
virtuális idejű SLI-riasztás tesztje, valamint a helyi dev klaszter Helm-,
Prometheus- és Grafana API-ellenőrzése. A dashboard böngészős vizuális
ellenőrzése korábban sikeres volt.

2026-12-04-én a helyi dev környezetben 25 `GET /api/restaurants` kérés
mindegyike 200-as választ adott. A Prometheus legalább 20 API-eseményt
számolt a 7 napos ablakban; a javított recording rule-ok rendelkezésreállási
és 1 másodperc alatti késleltetési értéke egyaránt `1.0` lett, mindkét akkori scrape
target `up` állapotú volt. Az ellenőrzés közben javítva lett két üres eredményt
okozó lekérdezési hiba: hiányzó 5xx idősor esetén a hibaszám most nullaként
számít, a hisztogram pedig a Prometheus által használt `le="1.0"` címkét
szűri. Ez az API-mintavétel csak a sikeres kérésállapotot igazolja; az
availability SLI hibás esetét és a riasztás késleltetését a fenti szabályteszt
ellenőrzi.

Ugyanezen a napon további 50 üres `POST /api/reservations` kérés mindegyike
400-as validációs választ kapott; a hiányzó időadatok miatt a controller az
adatbázis-módosítás előtt visszautasította őket. A metrika mind az 50
műveletet `operation="create", outcome="rejected"` címkével rögzítette. A
foglalási recording rule a legalább 20 eseményes küszöb elérése után `1.0`
értéket adott, ami megerősíti, hogy a várt üzleti elutasítás kezelt
műveletként számít. Ez az élő Prometheus-minta önmagában nem igazolja a
sikeres foglalás/lemondás vagy az alkalmazáshiba kimenetét; az előbbit az
alábbi integrációs teszt ellenőrzi, az alkalmazáshiba és a
hibás/helyreállított szolgáltatás állapota továbbra is nyitott.

Az integrációs teszt a valós foglalási és lemondási útvonalat is végigjárja,
és ellenőrzi, hogy mindkét `success` kimenet eggyel növeli a megfelelő
foglalási metrikát. A célzott teszt sikeresen lefutott; az adatbázis- és
kapacitásváltozás ellenőrzése mellett a metrikainkrementet is igazolta.

2026-12-04-én rövid, helyi MongoDB-kiesési próbát végeztem: a
`restaurant-mongo` StatefulSet replikaszámát 0-ra állítottam, a PVC-t nem
töröltem. A backend readiness `503`-at adott, a liveness `200` maradt, a
`restaurant_database_connection_status` értéke `0` lett, a
`mongodb_disconnected` strukturált figyelmeztetés megjelent, miközben a
Prometheus backend scrape target `up=1` maradt. A MongoDB visszaállítása után
a StatefulSet kész állapotba került, a readiness `200`, az adatbázis-metrika
`1` lett, a katalóguskérés `200`-at adott, és megjelent a
`mongodb_connected` esemény; a PVC `Bound` állapotú maradt. A próba rövidebb
volt a readiness probe 60 másodperces hibaküszöbénél, ezért a próba önmagában
nem igazolta a backend Pod `Ready` állapotának kiesését. A frontend/backend
Deployment Ready állapotát most a kube-state-metrics adatút méri. A tartós
API SLI-riasztás tesztje szintetikus Prometheus-szabálytesztben futott, nem
hosszú élő klaszter-kieséssel.

## Hatókör és bizonyítékkorlátok

Az SLI-riasztás tesztje determinisztikusan ellenőrzi a szabályt és a
`for: 5m` viselkedést, de nem helyettesít hét nap valós forgalmi adatot.
Hasonlóképpen, a frontend readiness állapota nem bizonyít teljes felhasználói
folyamatot. Ezek a korlátok elfogadhatók az egyszemélyes, helyi és nem éles
célú projektben; éles SLO-ígéret vagy külső megfigyelési szolgáltatás nem
része a vállalásnak.

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) értékelési
táblázatának alábbi területéhez kapcsolódik:

> **Metrikák, naplózás, dashboard és SLI/SLO – 7 pont**

Az értékelési terület nem tekinthető teljesítettnek pusztán attól, hogy van
health végpont, Kubernetes-probe vagy telepített dashboard. Alkalmazási
jeleket, lekérdezhető adatot, meghatározott szolgáltatási célokat és
ellenőrizhető működő/hibás állapotot kell bemutatni.

## Kapcsolódó források és tananyag

- [TODO.md – megfigyelhetőség és szolgáltatási célok](../../../TODO.md)
- [05-ös dokumentáció – Kubernetes](../05-kubernetes/README_KUBERNETES.md)
- [6. gyakorlat – Kubernetes alapok](../../devops/w06_demo-repo/06-kubernetes-alapok.md)
- [10. gyakorlat – Megfigyelhetőség és SRE-alapok](../../devops/w10_demo-repo/10-megfigyelhetoseg-es-sre-alapok.md)
- [11. gyakorlat – Megbízhatóság, terhelésvizsgálat és incidenselemzés](../../devops/w11_demo-repo/11-megbizhatosag-terhelesvizsgalat-incidenselemzes.md)
- [docs/devops/README.md – a tananyag felhasználási szabályai](../../devops/README.md)

## AI-támogatott munkavégzés

A backend-módosítások, Helm-konfigurációk, dashboard és dokumentáció
AI-támogatott fejlesztéssel készültek. Az eredményt célzott backend-
integrációs teszttel, Helm-linttel, Prometheus-lekérdezésekkel és Grafana API-
ellenőrzéssel, valamint a szintetikus SLI-riasztás szabálytesztjével is
vizsgáltam. Az állításokat helyi futtatási eredményekhez és konfigurációhoz
kötöttem; éles vagy hét napos történelmi SLO-t nem állítok.

## Korlátok

A `docs/devops/w10_demo-repo` tananyag módszertani forrás; a heti
munkapéldány nem fut a restaurant alkalmazás részeként. A metrikák és
dashboard ellenőrzése egyetlen fejlesztői gép helyi futtatására korlátozódik;
felhős szolgáltatás, éles üzem vagy több fizikai gép nem része a
célállapotnak. A mostani SLO-értékek ezért nem tekinthetők termelési
megbízhatósági ígéretnek.
