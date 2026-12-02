# 10. gyakorlat – Megfigyelhetőség és SRE-alapok

> Ez a f?jl az adott gyakorlat jegyzet?nek g?ppel olvashat? v?ltozata. A teljes tananyag k?zvetlen?l ebb?l a Markdown-f?jlb?l olvashat?; az eredeti PDF-ek hivatkoz?si alapk?nt ugyanebben a k?nyvt?rban maradnak.

## Források

- Jegyzet: [`10. gyakorlat - Megfigyelhetőség és SRE-alapok - jegyzet.pdf`](./10. gyakorlat - Megfigyelhetőség és SRE-alapok - jegyzet.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet - 1. oldal

FELHŐ ÉS DEVOPS ALAPOK
11 / SYLLABUS
Értett jelek.
Ellenőrzött következtetés.
Indokolt beavatkozás.
Observability, SRE és incident-diagnózis
A megfigyelhetőség módszere és eszköztára: metrikák, logok, trace-ek, 
Prometheus, Grafana és OpenTelemetry. Részletes magyarázatok, értelmezett 
lekérdezések és önellenőrző válaszok a megbízhatósági célok és az 
incidensdiagnózis megértéséhez.
Megfigyelés  › Következtetés  › Beavatkozás
Mérési szerződés • Cáfolható hipotézis • Ellenőrzött eredmény
Részletes hallgatói olvasmány
A 11. gyakorlat 24 diás, v2 elméleti prezentációjához
2026. őszi félév • 2026. szeptember 24.
2026 ŐSZ  •  11. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ

### Jegyzet - 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
11. gyakorlat – Observability, SRE és incident-
diagnózis
Jelekből bizonyíték, bizonyítékból döntés
Egy alkalmazás folyamata fut, a kiszolgáló válaszol, a műszerfal zöld. A felhasználó mégsem 
tudja befejezni a műveletét. Ez nem ellentmondás: a megfigyelések más-más állítást 
támasztanak alá. A futó process létezést bizonyít, a HTTP-válasz egy konkrét kérés 
eredményét mutatja, a sikeres üzleti művelet pedig több komponens együttműködésétől 
függhet. Az üzemeltetés feladata, hogy ezeket a nézőpontokat értelmes döntéssé kapcsolja 
össze.
Ez a jegyzet a 11. gyakorlat 24 diás, v2 elméleti prezentációjának részletes, otthoni olvasásra 
szánt párja. A fogalmakat a mérési szerződéstől a metrikák, logok és trace-ek értelmezésén 
keresztül a szolgáltatási célokig és az incidens kivizsgálásáig vezeti végig. Az eszközök azt a 
kérdést követik, amelyre választ keresünk: nem egy terméklista megjegyzése, hanem a 
megfigyelések helyes használata a cél.
Megfigyelés  › Ellenőrzött következtetés  › Indokolt beavatkozás
Minden állításhoz legyen mérési kör, időablak és annak tudatosítása, hogy mit nem bizonyít az adat.
Olvasási útvonal
A prezentáció része A jegyzet fejezetei
1–5. dia: felhasználói eredmény,
megfigyelhetőség, jelek és 
mérési szerződés
1–4. fejezet
6–8. dia: metrikatípusok, 
címkék, RED és USE 5–7. fejezet
9–10. dia: eszközök és 
metrikagyűjtés 8–9. fejezet
11–15. dia: rate, hibaarány, p95,
dashboard és adathiány 10–14. fejezet
16–18. dia: strukturált log, trace
és OpenTelemetry 15–17. fejezet
19–20. dia: SLI, SLO és cselekvő 
riasztás 18–19. fejezet
21–24. dia: hipotézis, vizsgálat, 
stabilizálás és AI 20–23. fejezet
A 24. fejezet húsz önellenőrző kérdést és magyarázott választ tartalmaz; a 25. fejezet 
fogalomtárat és elsődleges forrásokat ad.
Observability • SRE • Mérés • Bizonyíték 2

### Jegyzet - 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
1. A felhasználói eredményből indulunk ki
A szolgáltatás működése nem egyetlen kapcsoló állapota. Egy foglalási felület megjelenhet 
akkor is, ha a foglalás mentése hibás. Egy API átvehet munkát úgy, hogy a háttérfeldolgozás 
később elakad. A felhasználó számára a végső eredmény számít, ezért előbb ezt kell 
megfogalmaznunk: melyik műveletet, milyen eredménnyel és milyen időn belül szeretnénk 
biztosítani?
A technikai állapotok továbbra is fontosak, de más szerepük van. A process állapota, a 
memóriahasználat és a hálózati elérhetőség segíthet megmagyarázni egy problémát. 
Önmagukban viszont nem helyettesítik a szolgáltatás eredményének mérését. Ugyanaz a 
magas CPU-terhelés lehet hatékony erőforrás-kihasználás vagy kapacitáshiány jele attól 
függően, hogy közben mi történik a kérésekkel.
A mérési pont meghatározza a látóhatárt
Ha az alkalmazáson belül mérünk válaszidőt, az előtte várakozó hálózati vagy proxyidő 
kimaradhat. Ha a kliensoldalon mérünk, a kliens hálózata és feldolgozása is belekerülhet. A 
két érték eltérése ezért nem feltétlenül mérési hiba. Azt kell tisztázni, melyik időtartamról 
beszélünk, és melyik kapcsolódik a vizsgált felhasználói elváráshoz.
Aszinkron munkafolyamatnál két külön eredményt is érdemes megnevezni: sikerült-e 
átvenni a kérést, és sikerült-e a munkát határidőre befejezni? Az elsőre adott pozitív válasz 
nem bizonyítja a másodikat. Egy 202-es válaszkód például az átvétel állapotáról szólhat, 
miközben a feldolgozási sor már egyre hosszabb.
Gyakorlati olvasási szabály: minden zöld jelzés mellé gondolatban írjuk oda a bizonyított 
állítást. „A metrics végpont lekérhető.” „A próbakérés sikeres volt.” „Az utolsó öt perc jogosult 
műveleteinek adott hányada határidőn belül elkészült.” Minél pontosabb a mondat, annál 
kisebb a veszélye annak, hogy többet következtetünk az adatból, mint amennyit az valóban 
megmutat.
A példák használata
A példák általános, szemléltető részletek. Nem igénylik egy konkrét órai alkalmazás ismeretét,
és nem alkotnak egyben végrehajtandó telepítőszkriptet. A számszerű példák kézzel 
követhető tanulási helyzetek, nem valós rendszer mérési eredményei.
Observability • SRE • Mérés • Bizonyíték 3

### Jegyzet - 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
2. Monitoring, observability és SRE
A monitoring előre megfogalmazott kérdéseket követ: elérhető-e a szolgáltatás, nőtt-e a 
hibaarány, megtelt-e a tároló? Az observability, vagyis megfigyelhetőség azt támogatja, hogy a
rendszer kimeneteiből új kérdéseket is vizsgálhassunk. Melyik útvonal lassult? Csak az új 
verzió érintett? A késleltetés melyik függőségnél keletkezik? A kettő egymást erősíti; nem két 
egymást leváltó eszközkategória. [1]
Az SRE, a Site Reliability Engineering a megbízhatóságot mérnöki feladatként kezeli. A cél 
nem egy mindenáron hibamentes rendszer ígérete, hanem az elvárt szolgáltatási szint 
tudatos megfogalmazása, mérése és fenntartása. Ehhez a fejlesztés, a változtatás és az 
üzemeltetés közös nyelvre szorul: mi számít jó eredménynek, mennyi eltérés fér bele, és 
mikor kell beavatkozni? [2]
Több adat nem feltétlenül több megértés
Ha minden kérés minden mezőjét korlátlan ideig tároljuk, az adatmennyiség növekedhet 
anélkül, hogy egy alapvető kérdés megválaszolhatóvá válna. Lehet, hogy hiányzik a 
szolgáltatás neve, az időbélyegek nem egyeztethetők össze, vagy nem tudjuk 
megkülönböztetni a tesztforgalmat az éles forgalomtól. A megfigyelhetőséghez az adatok 
jelentése és összekapcsolhatósága is szükséges.
Képzeljünk el egy műszerfalat, amely órák óta változatlanul 100%-os sikert mutat. Ez lehet 
tökéletes működés, de lehet régi adat, rossz szűrő vagy megszűnt forgalom is. A kijelzett szám 
csak a lekérdezés és a mögöttes mérés ismeretében értékelhető. Emiatt a mérési rendszernek 
is vannak ellenőrzendő állapotai.
A tanulási cél tehát nem az, hogy minden hibára azonnal biztos magyarázatot adjunk. Az a 
cél, hogy módszeresen csökkentsük a bizonytalanságot. Egy jól megfogalmazott „ezt még nem 
tudjuk, de ezzel az ellenőrzéssel eldönthető” állítás többet ér, mint egy magabiztos, 
ellenőrizetlen történet.
Observability • SRE • Mérés • Bizonyíték 4

### Jegyzet - 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
3. Metrika, log és trace: eltérő kérdések
A metrika mennyiséget ír le időben: például kérésszámot, hibaarányt vagy sorhosszt. A log 
egy eseményhez ad részleteket: mi történt, melyik komponensben, milyen eredménnyel? A 
trace egy végrehajtás összefüggő szakaszait kapcsolja össze, így a kérés útját és a 
részműveletek időtartamát teszi vizsgálhatóvá. [3]
Jel Mire jó elsőként? Mi nem következik belőle önmagában?
Metrika Változás, arány, terhelés és trend felismerése. Egyetlen hibás kérés teljes története.
Log Konkrét esemény és állapot részletei. A teljes forgalom reprezentatív eloszlása.
Trace Hívási kapcsolatok, várakozás és időbeli szerkezet. Hogy minden kérés és minden komponens látható.
Egy késleltetési kiugrást gyakran a metrika mutat meg először. A trace segíthet megtalálni, 
melyik műveletben telt az idő, a log pedig elmagyarázhatja az adott esemény körülményeit. 
Ez hasznos gondolkodási sorrend, de nem kötelező technikai lánc: előfordulhat, hogy egy 
felhasználói hibajelzésből és egy logeseményből indulunk.
Az összekapcsolás feltételei
A közös időablak és a szolgáltatásazonosság az első kapcsolat. Részletes kérésvizsgálathoz 
request ID vagy trace ID is kellhet. Fontos, hogy az azonosítót a végrehajtás megfelelő 
pontjain továbbítsuk és rögzítsük; utólag nem lehet pusztán a hasonló logszövegekből 
megbízhatóan visszaállítani minden kapcsolatot.
Az eltérő jelek eltérő lefedettségűek lehetnek. A metrika minden beérkező kérést számolhat, 
miközben a trace-eknek csak egy része kerül megőrzésre. Emiatt tíz trace-ből látott két hiba 
nem feltétlenül jelenti azt, hogy a teljes szolgáltatás hibaaránya 20%. A kiválasztás módja és a 
vizsgált populáció nélkül a részletes adat könnyen félrevezető.
Olvasáskor ezért két kérdés járjon együtt: mit látok, és milyen események maradhattak ki? Ez 
a hiányokra is érzékeny szemlélet később a riasztások és az incidensvizsgálat értelmezésében 
is visszatér.
Observability • SRE • Mérés • Bizonyíték 5

### Jegyzet - 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
4. A mérési szerződés
Mielőtt metrikanevet vagy dashboardot választunk, meg kell állapodnunk a mérés 
jelentésében. A mérési szerződés rögzíti az eseményt, a jogosult esetek körét, a jó és rossz 
eredmény definícióját, a mérési pontot, az egységet és az időablakot. Ez nem feltétlenül külön 
szabványos fájl: lehet rövid, verziózott leírás a metrika mellett.
Egy HTTP-alapú szolgáltatásnál például dönteni kell arról, hogy minden útvonal beleszámít-e.
A healthcheck és a metrikagyűjtő kérései rendszeresen sikerülhetnek akkor is, amikor a 
valódi felhasználói műveletek hibáznak. Ha együtt számoljuk őket, a sok technikai kérés 
felhígíthatja a hibaarányt. A mérőhely helyes működése ilyenkor nem menti meg a rosszul 
választott definíciót.
Mit nevezünk hibának?
Az 5xx válaszkód gyakori technikai hibajel, de nem minden szolgáltatási követelményt ír le. 
Lehet hibás tartalmú 200-as válasz, időtúllépés válaszkód nélkül, vagy az elvárt viselkedés 
részeként visszaadott 404. A 4xx válaszok automatikus hibának vagy automatikus sikernek 
minősítése helyett a művelet jelentéséből indulunk ki.
A szerződés eleme Szemléltető döntés
Populáció A nyilvános lekérdező útvonal jogosult kérései.
Jó eredmény Érvényes tartalmú válasz az előírt határidőn belül.
Mérési pont A külső belépési ponton megfigyelt teljes kérés.
Egység és ablak Másodperc; az elemzéshez ötperces ablak.
Kizárás Technikai health- és metrics-kérések külön kezelése.
A kizárásoknak indokolhatóknak kell lenniük. Nem tekinthető helyes mérésnek, ha utólag 
azért hagyunk ki egy hibás útvonalat, hogy kedvezőbb legyen a százalék. A definíció változása
külön változtatás, amely megtörheti a régi és új időszak összehasonlíthatóságát.
A jegyzet további PromQL-példái saját, szemléltető metrikaneveket használnak. Feltételezzük,
hogy az adott adatforrásban ezek egyetlen összehasonlítható szolgáltatási kört jelentenek. 
Valós környezetben a szolgáltatás-, környezet- és útvonalszűrést a tényleges címkékhez kell 
igazítani. A névazonosság önmagában nem bizonyít jelentésazonosságot.
Observability • SRE • Mérés • Bizonyíték 6

### Jegyzet - 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
5. A metrikatípus határozza meg a műveletet
A counter olyan összesítő számláló, amely események hatására növekszik, és például 
folyamat-újrainduláskor nullázódhat. Kérések vagy befejezett feladatok számlálására 
alkalmas. A gauge pillanatnyi állapotot mutat, ezért mindkét irányba változhat: ilyen a 
várakozó munkák száma vagy a foglalt memória. A histogram megfigyelések eloszlását 
rögzíti. [4]
Az „összes kérés” és a „most folyamatban lévő kérések” hasonló szavakkal leírható 
mennyiség, mégis más típus. Az első az eddigi eseményeket gyűjti, a második nő, amikor 
munka indul, és csökken, amikor befejeződik. Ha a pillanatnyi mennyiséget counterként 
kezeljük, a természetes csökkenést újraindulásnak is értelmezheti egy counterre tervezett 
lekérdezés.
A név segít, de nem helyettesíti a jelentést
A következetes névadás jelzi az egységet és az összesítést: a _seconds időtartamra, a _bytes 
adatmennyiségre, a _total gyakran counterre utal. A dokumentáció és az instrumentáció 
ettől még szükséges. Egy hibásan elnevezett gauge nem válik counterré attól, hogy a neve 
_total végződésű. [5]
A következő sor egy szemléltető metrikaminta, nem shellparancs:
CÍM / SZÖVEGES PÉLDA
http_requests_total{method="GET",route="/orders",status="200"} 1200
Az 1200 önmagában az adott idősor számlálóértéke. Nem azt jelenti, hogy most 
másodpercenként 1200 kérés érkezik. A forgalomhoz időbeli változást kell számolni. 
Ugyanakkor egy 1200-as sorhossz-gauge esetén az érték közvetlenül pillanatnyi állapotot 
jelentene.
A histogram akkor hasznos, amikor egy átlag túl sok különbséget fed el. Tíz nagyon gyors és 
egy nagyon lassú kérés átlaga nem mutatja meg egyértelműen, mekkora a lassú rész. Az 
eloszlást megőrző mérésből később több kérdés is vizsgálható: átlag, kvantilis vagy egy 
határértéket teljesítő kérések aránya. Ehhez azonban az egységet és a bucketek jelentését is 
helyesen kell értelmezni.
Observability • SRE • Mérés • Bizonyíték 7

### Jegyzet - 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
6. Címkék és kardinalitás
Egy Prometheus-idősort a metrika neve és címkéinek teljes kombinációja azonosít. A címkék 
segítenek csoportosítani: melyik szolgáltatás, példány, útvonal vagy státusz tartozik az 
értékhez? Minden új kombináció további idősorokat jelent, ezért a címkézés kapacitás- és 
költségdöntés is. [5, 6]
A kardinalitás az eltérő értékek, illetve kombinációk számával kapcsolatos fogalom. Ha 
három metódus, húsz útvonal és öt státuszkategória jelenhet meg, már ezek szorzata is 
háromszáz kombinációt enged meg példányonként. Tíz példánnyal ez háromezer lehet. Ez 
felső becslés: csak a ténylegesen megjelenő kombinációk léteznek, de jól mutatja a szorzódás 
hatását.
Útvonalsablon és konkrét URL
A /orders/123 és a /orders/456 azonos művelettípust jelenthet. Metrikacímkében ezért a 
/orders/{id} sablon sokkal kezelhetőbb, mint minden tényleges azonosító külön értékként. A 
query paraméterekkel bővített URL még gyorsabban hozhat létre új kombinációkat. A sablont
lehetőleg a router ismert útvonalából képezzük, ne bizonytalan szöveges csonkolással.
A request ID nagy értékkészlete miatt általában logmezőbe vagy trace-környezetbe való. Attól,
hogy egy részlet hasznos egy konkrét kérés kivizsgálásához, még nem biztos, hogy jó 
aggregációs címke. A metrika összesít, a részletes eseményadat pedig más tárolási és keresési 
modellben maradhat elérhető.
A túl kevés címke is okozhat gondot. Ha több környezetet vagy eltérő jelentésű útvonalat 
megkülönböztetés nélkül összesítünk, a kedvező átlag elfedhet egy hibás részhalmazt. A 
feladat nem a címkék teljes elhagyása, hanem a szükséges és korlátozható dimenziók 
kiválasztása.
Egy címke bevezetése előtt mondjuk ki a megválaszolandó kérdést, becsüljük meg az 
értékkészletét, és keressünk jobb helyet a korlátlan részleteknek. Így a mérés költsége 
kapcsolatban marad a kapott diagnosztikai értékkel.
Observability • SRE • Mérés • Bizonyíték 8

### Jegyzet - 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
7. RED és USE: szolgáltatás és erőforrás
A RED a kérést kiszolgáló rendszerek három jó kiinduló kérdését foglalja össze. Rate: mekkora
a forgalom? Errors: a forgalom mekkora része hibás? Duration: mennyi ideig tartanak a 
műveletek? A három jel együtt sokkal használhatóbb, mint külön-külön. Hibaszázalékot 
például mindig érdemes a tényleges kérésszámmal együtt olvasni.
Az erőforrásokhoz a USE ad másik nézőpontot: utilization, saturation, errors, vagyis 
kihasználtság, telítettség és hibák. A kihasználtság azt jelzi, mennyire foglalt az erőforrás; a 
telítettség azt, hogy van-e kiszolgálásra váró többletmunka. A kettő nem azonos. Egyetlen 
végrehajtószál korlátja például várakozást okozhat akkor is, ha a teljes gép átlagos CPU-
terhelése mérsékelt. [7]
A sorhossz és a késleltetés kapcsolata
Képzeljünk el egy munkasort, amelybe gyorsabban érkeznek feladatok, mint ahogy a 
feldolgozók befejezik őket. A process fut, sőt folyamatosan dolgozik, mégis nő a felhasználó 
várakozása. Ilyenkor a sorhossz és a legrégebbi munka kora gyakran közvetlenebb jel, mint 
az, hogy a konténer életben van-e.
A RED segít megnevezni a szolgáltatási tünetet, a USE pedig lehetséges magyarázati irányt ad. 
A magas telítettség és a növekvő válaszidő együtt erősebb nyom, mint bármelyik külön, de 
továbbra sem teljes okbizonyítás. Lehet, hogy mindkettőt egy harmadik változás, például egy 
drágább kérésösszetétel idézte elő.
A vizsgálatban ezért azonos időablakot használjunk, és figyeljünk a forgalom összetételére is. 
Ha ugyanannyi kérésből több vált költségessé, az összesített rate változatlan maradhat, 
miközben a válaszidő romlik. A „nem nőtt a forgalom” állítás így nem zárja ki a terhelés 
növekedését.
A szolgáltatás tünetét és az erőforrás állapotát együtt értelmezzük. Az egyik megmutatja a 
hatást, a másik vizsgálati irányt adhat az okhoz.
Observability • SRE • Mérés • Bizonyíték 9

### Jegyzet - 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
8. Az eszközök szerepei az adatútban
A Prometheus metrikák gyűjtésére, tárolására és lekérdezésére szolgál; szabályokat is 
értékelhet. A Grafana adatforrásokat kérdez le, majd az eredményt dashboardban vagy 
vizsgálati felületen jeleníti meg. A Grafana elérhetősége tehát nem bizonyítja, hogy a mögötte 
lévő adatforrás friss és helyes adatokat ad. [8]
A Loki logok tárolását és keresését támogatja. A Tempo trace-adatokhoz biztosít hátteret. Ezek
nem automatikusan keletkeztetik az alkalmazásból hiányzó eseményeket vagy spaneket: az 
adatnak előbb létre kell jönnie, majd el kell jutnia a megfelelő tárolóhoz. Egy trace-háttér 
telepítése nem pótolja a hiányzó instrumentációt. [9, 10]
Eszköz Fő szerep ebben a tananyagban Amit külön kell biztosítani
Prometheus Metrikák és PromQL, szabályértékelés. Értelmes instrumentáció és elérhető célpont.
Grafana Dashboard, Explore és adatforrások összekapcsolása. Beállított adatforrás, helyes query és panel.
Loki Logok gyűjtési háttere és keresése. A logot továbbító komponens és következetes mezők.
Tempo Elosztott trace-ek tárolási és vizsgálati háttere. Spanek, context propagation és adatküldés.
Alertmanager Riasztások csoportosítása és értesítési útja. Értékelő szabályok, címzettek és felelősség.
OpenTelemetry Instrumentáció, adatátvitel és gyűjtési komponensek. Választott backend és a megfelelő bekötés.
Az Alertmanager a hozzá érkező riasztásokat kezeli: például csoportosítja és megfelelő 
értesítési csatornához irányítja őket. Nem ugyanaz a feladat, mint a PromQL-feltétel 
rendszeres kiértékelése. A Grafana szintén rendelkezik riasztási képességekkel; a tényleges 
rendszerben tisztázni kell, melyik komponens melyik szabályért felel. [11]
Adatút és kérésút
Hasznos két külön rajzban gondolkodni. Az egyik azt mutatja, merre megy a felhasználói 
kérés. A másik azt, merre haladnak a róla keletkező megfigyelések. Ha a második út 
megszakad, az első akár tovább működhet. Ha az első hibás, a második éppen akkor válik 
különösen fontossá.
Nem szükséges minden felsorolt eszközt egyszerre telepíteni. A következő összetevőt az 
indokolja, hogy milyen kérdésre nincs még megfelelő bizonyítékunk. Egy kicsi, érthető és 
ellenőrizhető adatút többet érhet, mint egy nagy rendszer, amelynek a működését senki nem 
tudja végigkövetni.
Observability • SRE • Mérés • Bizonyíték 10

### Jegyzet - 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
9. Prometheus: scrape, job, instance és up
A szokásos Prometheus-modellben a szerver időközönként lekéri a target metrikáit. Ezt 
nevezzük scrape-nek. Az instance egy lekérdezhető célpontot azonosít, a job pedig ilyen 
célpontokat fog össze. A Prometheus a saját gyűjtési állapotáról is létrehoz idősorokat; az up 
értéke a scrape sikerét jelzi. [12]
Az alábbi minimális konfiguráció szerkezeti példa. A service.example helyére a Prometheus 
futási környezetéből elérhető tényleges nevet kell írni; ez a cím nem egy létező tantermi 
szolgáltatás ígérete.
YAML · KONFIGURÁCIÓ
global:
  scrape_interval: 15s
scrape_configs:
  - job_name: web
    metrics_path: /metrics
    static_configs:
      - targets: ["service.example:8080"]
A beállítás megmondja, mit és milyen gyakran kérjen le a szerver. Nem hozza létre az 
alkalmazást, nem nyitja meg helyette a hálózati utat, és nem biztosít automatikus 
instrumentációt. A névfeloldást és a kapcsolatot abból a környezetből kell értékelni, ahol a 
Prometheus fut. Egy konténeren belüli localhost például a konténer saját hálózati névterére 
utal. [13]
Mit bizonyít az up = 1?
Azt, hogy a célpont legutóbbi gyűjtése sikeres volt. Nem következik belőle, hogy a felhasználói
végpont, az adatbázis vagy a teljes munkafolyamat helyes. Ha a metrikavégpontot külön 
útvonal szolgálja ki, az zavartalanul működhet a fő szolgáltatás hibája alatt is.
Az up = 0 szintén nem kész okmagyarázat. Lehet rossz cím, elérési hiba, időtúllépés vagy 
feldolgozhatatlan válasz. A Targets nézet hibaüzenete és a közvetlen ellenőrzés segít 
szétválasztani ezeket. Ha pedig a target teljesen eltűnik a felderítésből, nem biztos, hogy 
tartósan nulla értékű sor marad utána: a hiányzó idősor külön eset.
A frissesség és a lefedettség együtt fontos. Egy sikeres célpont mellett hiányozhat egy másik 
példány, és az összesített forgalom emiatt csökkenhet. A „van adat” gyengébb állítás annál, 
hogy „minden elvárt forrásból van friss adat”.
Observability • SRE • Mérés • Bizonyíték 11

### Jegyzet - 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
10. Counterből forgalom: rate és időablak
A counter nyers értéke a korábbi események felhalmozott száma. Ha percenként hatvan 
kéréssel nő, az átlagos forgalom egy kérés másodpercenként. A rate egy időablak mintáiból 
másodpercenkénti átlagos növekedést becsül, és a counter nullázódását is figyelembe veszi. 
Az ablak szélein alkalmazott becslés miatt nem egyszerűen két tetszőleges érték különbségét 
látjuk. [14]
PROMQL
sum(rate(http_requests_total[5m]))
A kifejezést belülről kifelé olvassuk. Először minden érintett idősor utolsó öt percének mintáit
választjuk ki. A rate ezekből soronként rátát számol. Végül a sum összeadja a rátákat. A 
feltételezett egység kérés/másodperc; az eredmény nem öt perc teljes kérésszáma.
Miért előbb rate és csak utána sum?
Több példány külön indulhat újra. Ha előbb összekeverjük a nyers számlálókat, az egyik 
növekedése elfedheti a másik nullázódását. A resetet az eredeti idősoron érdemes felismerni, 
és csak ezután összesíteni. Ezért lényeges a műveletek sorrendje, még akkor is, ha egy 
hibamentes, rövid mérésben két megoldás hasonló számot ad.
Az időablak választása kompromisszum. A rövid ablak gyorsabban követi a változást, de 
zajosabb és kevesebb mintára támaszkodik. A hosszú ablak kisimítja a rövid ingadozást, 
ugyanakkor később jelzi a javulást is. Az öt perc oktatási kiindulópont, nem minden 
rendszerre érvényes előírás. A scrape gyakoriságához és a kérdés időléptékéhez kell igazítani.
[15]
A rate működéséhez egynél több használható minta kell. Frissen indult targetnél emiatt 
átmenetileg üres eredményt kaphatunk, miközben maga a metrika már létezik. A grafikon 
lépésköze és a lekérdezésben szereplő ablak szintén eltérő fogalom: az egyik a kirajzolt 
pontok időköze, a másik az egy pont becsléséhez felhasznált múlt.
Érdemes fejben visszaellenőrizni az eredményt. Ha percenként nagyjából 180 kérés érkezik, a
körülbelül 3 kérés/s érték hihető. Ha 180 jelenik meg, lehet, hogy az egységet vagy az 
összesítés jelentését olvassuk félre.
Observability • SRE • Mérés • Bizonyíték 12

### Jegyzet - 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
11. Hibaarány: ugyanaz a kör a számlálóban 
és a nevezőben
A hibaarány a hibás események száma osztva az összes jogosult esemény számával. Rátákból 
is képezhető, ha ugyanarra a populációra és időablakra vonatkoznak. A következő 
szemléltető példa a status címke 5xx értékeit tekinti hibának, és százalékot ad:
PROMQL
100 * sum(rate(http_requests_total{status=~"5.."}[5m]))
  / sum(rate(http_requests_total[5m]))
Ez a lekérdezés feltételezi, hogy a hibás státuszokhoz tartozó sorok megfelelően 
rendelkezésre állnak, és a nevező pozitív. A hiányzó hibasor, a nulla forgalom és az 
adatgyűjtési kiesés eltérő helyzet; kezelésüket nem helyettesíti a fenti rövid képlet.
Miért hibás a példányonkénti százalékok átlaga?
Egy példány percenként hatvan kérést kap, ebből hat hibás. A másik százhúsz kérést kap, 
mind sikeres. Az első hibaaránya 10%, a másodiké 0%. A két százalék egyszerű átlaga 5%, de a
felhasználók összesen 180 kéréséből csak hat hibázott: a helyes összesített arány körülbelül 
3,33%.
A különbség oka a forgalom eltérő súlya. Előbb az összehasonlítható hibás eseményeket és az 
összes eseményt adjuk össze, majd ezekből képezzük az arányt. A szűrőknek mindkét oldalon 
ugyanazt a szolgáltatást, környezetet és útvonalkört kell jelenteniük. Ha a számláló csak egy 
útvonalra vonatkozik, a nevező viszont minden technikai kérést is tartalmaz, a szám 
kedvezőbbnek látszhat a valóságnál.
Üres eredmény és nulla nevező
A PromQL vektorokon végez műveleteket; a címkék és az illesztés meghatározzák, mely sorok
párosíthatók. Egy hiányzó sor nem mindig viselkedik úgy, mint egy létező, nulla értékű sor. 
Az összesítési szint megváltoztatásakor ezért a címkék illesztését is ellenőrizni kell. [16]
A vakon hozzáadott or vector(0) eltüntetheti a különbséget a „nem volt hiba” és a „nem 
jutott el hozzánk adat” között. Jobb, ha az instrumentáció szükség esetén előre létrehozza a 
releváns számlálókat, és külön mérjük a gyűjtés állapotát. A nulla nevező sem 100%-os siker: 
forgalom nélkül ebből a mutatóból nem állapítható meg a szolgáltatás teljesítése.
Observability • SRE • Mérés • Bizonyíték 13

### Jegyzet - 14. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
12. Válaszidő, histogram és p95
Az átlag egyetlen számba sűríti az időtartamokat. Ha a legtöbb kérés gyors, néhány viszont 
nagyon lassú, az átlag elfedheti a felhasználók egy részének problémáját. A p95 egy olyan 
küszöb becslése, amely alatt a vizsgált megfigyelések nagyjából 95%-a található. Nem 
maximum, és nem garancia minden következő kérésre.
A klasszikus Prometheus-histogram kumulatív bucketeket használ. Az le="0.2" bucket 
minden legfeljebb 0,2 másodperces megfigyelést tartalmaz, köztük azokat is, amelyek a 0,1-es 
bucketbe bekerültek. A bucketek összeadása ezért önmagában többször számolná 
ugyanazokat a kéréseket. A +Inf bucket a teljes megfigyelésszámot tartalmazza. [17]
PROMQL
histogram_quantile(0.95,
  sum by (le) (
    rate(http_request_duration_seconds_bucket[5m])
  )
)
Először a bucket-számlálók rátáját számoljuk, majd az azonos határú bucketeket példányok 
között összesítjük, és végül becsüljük a kvantilist. A le címkét meg kell tartani, mert ez 
hordozza a bucket felső határát. Útvonalankénti eredményhez a tényleges útvonalcímke is az 
összesítési csoport része maradna.
Egy kézzel követhető becslés
Tegyük fel, hogy száz megfigyelésből kilencven legfeljebb 0,1 másodperces, és mind a száz 
legfeljebb 0,2 másodperces. A 95. megfigyelés a két határ közé esik. A klasszikus bucketeken 
belüli lineáris interpoláció itt 0,15 másodpercet becsül. Ez nem egy konkrét kérés 
visszakeresett időtartama: a bucketekből következtetett érték.
Durva bucketekkel pontatlan lehet a következtetés. Ha a fontos küszöb körül nincs elegendő 
felbontás, a p95 látványos változása részben a becslés viselkedéséből is származhat. Kis 
mintaszámnál pedig néhány kérés nagyot mozdíthat az eloszláson. Ezért a válaszidő mellé 
mindig olvassuk oda a forgalmat és a mérési ablakot.
Példányonként számolt p95-öket nem átlagolunk globális p95 előállítására. A külön 
kvantilisekből elveszett az eloszlás szerkezete. Kompatibilis histogram-adatokat összesítünk, 
majd abból számolunk új kvantilist. Az eltérő egységű vagy eltérő bucketkiosztású klasszikus 
histogramok vak összekeverése szintén hibás lehet.
A native histogram más reprezentáció
A native histogram összetett mintában tárolja az eloszlást, ezért a lekérdezési alakja eltér a 
_bucket és le használatától. Támogatását az instrumentációs könyvtár, a gyűjtés és a backend 
együtt határozza meg. A klasszikus példát a meglévő rendszerek gyakori alakjaként tanuljuk, 
nem az egyetlen lehetséges megoldásként. A típusváltáskor a queryt is felül kell vizsgálni. [18]
Observability • SRE • Mérés • Bizonyíték 14

### Jegyzet - 15. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
13. Dashboard: kérdésekből felépített 
olvasási sorrend
Egy jó dashboardnak van olvasási útvonala. Először kiderül, mekkora a forgalom és van-e 
felhasználói hatás. Ezután a néző szűkítheti a problémát útvonalra, verzióra vagy példányra. 
Végül eljuthat a részletes eseményekhez. Sok véletlenszerűen egymás mellé rakott panel nem 
feltétlenül ad ilyen útvonalat.
A panel címe, egysége és jelmagyarázata együtt mondja meg, mit látunk. A 0,02 lehet 
arányként 2%, százalékként viszont 0,02%. A 300 másodperc és a 300 milliszekundum 
ugyanazzal a számmal egészen más állítást jelent. A hibás egységbeállítás akkor is félrevezet, 
ha a lekérdezés számításilag helyes.
Időbeli összehasonlíthatóság
Egyeztessük az időablakot és az időzónát. A release eseménye, a log és a dashboard grafikonja
csak így helyezhető közös idővonalra. A más-más ablakból származó pillanatképek könnyen 
látszólagos sorrendet teremtenek. Egy ötperces mozgó átlag ráadásul nem egyetlen 
pillanatban történt eseményt ábrázol.
A release-jelölő hasznos kérdést vet fel: összefügghet-e a változás az új verzióval? A jelölő és a 
kiugrás közelsége azonban időbeli együttjárás, nem kész okbizonyítás. Érdemes az új és régi 
verziót, illetve az érintett és nem érintett útvonalat is összevetni, ha a rendelkezésre álló 
adatok ezt lehetővé teszik.
A megjelenítés előtti átalakításokat is ismerjük. A panel átlagolhat, hiányt pótolhat vagy több 
lekérdezésből számolhat új értéket. Hiba esetén a nyers lekérdezési eredmény megtekintése 
segít eldönteni, hogy az adatban vagy a megjelenítésben van-e az eltérés.
Hasznos dashboardfelülvizsgálat, ha egy másik ember magyarázat nélkül megpróbálja 
megmondani: mi romlott el, mikor, milyen körben, és merre vizsgálódna tovább? Ha ehhez a 
készítő fejében lévő rejtett tudás kell, akkor a felület még nem ad át elég kontextust.
Observability • SRE • Mérés • Bizonyíték 15

### Jegyzet - 16. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
14. Nincs adat, nulla és hiba
A „No data” azt jelenti, hogy az adott lekérdezésből a felület nem kapott megjeleníthető 
adatot. Ennek sok oka lehet: rossz címkeszűrő, hiányzó target, túl rövid ablak, még létre nem 
jött idősor vagy hibás adatforrás. Nem azonos azzal, hogy a mért események száma nulla. A 
lekérdezési hiba és a nem értelmezhető számérték szintén külön eset.
Megfigyelés Lehetséges jelentés Következő kérdés
Létező sor, nulla ráta Nem nőtt a számláló az ablakban. Volt jogosult forgalom, és friss-e a gyűjtés?
Üres eredmény Nincs illeszkedő vagy elegendő minta. Jó-e a metrikanév, a szűrő és az ablak?
NaN A számítás nem ad értelmezhető számot. Például nulla lett-e a nevező?
Query error A lekérdezés nem hajtható végre. Szintaxis, típus vagy adatforrás okozza?
A vizsgálat egyik egyszerű sorrendje a mérési út követése. Először azonosítjuk a várt 
célpontot, megnézzük a gyűjtés állapotát és a friss mintát. Ezután a metrikát minél kevesebb 
szűrővel kérdezzük le, majd fokozatosan visszatesszük a feltételeket. Végül ellenőrizzük a 
panel időablakát és átalakításait.
A hiány története is számít
Egy újonnan létrejövő idősor és egy korábban létező, most eltűnő idősor más kérdést vet fel. 
Az elsőnél lehet, hogy még nem volt elég megfigyelés. A másodiknál célpont-, címke- vagy 
konfigurációváltozásra is gondolni kell. A „most üres” pillanatkép mellé ezért az előzmény is 
fontos.
A mérés kiesését külön állapotként kell láthatóvá tenni. Ha a hiányt mindenhol nullával 
helyettesítjük, egy megszűnt adatút tökéletes hibaarányt mutathat. Ez különösen veszélyes 
akkor, ha a döntést vagy a riasztást már a kitöltött adatra építjük.
A javítás után sem elég annyit mondani, hogy újra megjelent a görbe. Ellenőrizzük a forrását, 
frissességét, várható nagyságrendjét és az érintett példányok lefedettségét. A visszatérő adat 
csak akkor bizonyít helyreállítást, ha ugyanarra a kérdésre és ugyanarra a körre válaszol, 
mint amelyet vizsgáltunk.
Observability • SRE • Mérés • Bizonyíték 16

### Jegyzet - 17. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
15. Strukturált log és kéréskorreláció
A strukturált log rögzített mezőkkel ír le eseményeket. A JSON gyakori forma, de önmagában 
nem biztosít megfelelő tartalmat. Ha két komponens ugyanazt a mezőt eltérő jelentéssel 
használja, vagy az egyikben hiányzik az időpont, a közös keresés továbbra is nehéz lesz. A 
mezők jelentése ugyanolyan szerződés, mint a metrikáké. [19]
Az alábbi alkalmazási JSON-példa saját, egyszerű sémát használ; nem az OpenTelemetry 
hivatalos exportformátuma:
JSON
{
  "timestamp": "2026-09-24T10:15:30Z",
  "service": "web",
  "event": "http_request_completed",
  "route": "/orders/{id}",
  "status": 503,
  "duration_ms": 842,
  "version": "v2",
  "request_id": "req-example-001"
}
A mezőkből kiderül, mikor, hol és milyen esemény történt, mi volt az eredmény és az 
időtartam. A verzió szűkítheti az összehasonlítást. A request ID az adott kérés eseményeinek 
összekapcsolására szolgálhat, ha minden érintett ponton következetesen továbbítjuk. Ettől 
még nem válik automatikusan teljes elosztott trace-zé.
Melyik időpontot látjuk?
Az esemény keletkezésének és begyűjtésének időpontja eltérhet. Pufferelés, hálózati hiba 
vagy újraküldés miatt később is beérkezhet egy régi log. Incidens-idővonalnál ezért tisztázni 
kell, milyen időbélyeg szerint keresünk. Az órák eltérése szintén megfordíthatja a látszólagos 
eseménysorrendet.
A részletességnek célja legyen. A tokenek, jelszavak és szükségtelen személyes adatok 
naplózása nem segíti a megbízhatóságot. A teljes URL vagy kérésbody érzékeny részleteket 
hordozhat; gyakran elég az útvonalsablon, a hibakategória és az összekapcsolható technikai 
azonosító. A hozzáférés és a megőrzési idő a logrendszer tervezéséhez tartozik.
A diagnózis során ne csak a feltűnő hibasorokat olvassuk. Egy sikeres kérés összehasonlítása 
a hibással megmutathatja, melyik lépés vagy mező tér el. Ugyanakkor egyetlen megtalált 
sorból ne következtessünk a teljes forgalom arányaira: a log megőrzése, szűrése vagy 
mintavétele torzíthatja a látott halmazt.
Observability • SRE • Mérés • Bizonyíték 17

### Jegyzet - 18. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
16. Trace és span: időbeli kapcsolatok
A trace egy végrehajtás egymáshoz kapcsolódó műveleteit fogja össze. A span egy ilyen 
művelet időtartamát és hozzá tartozó adatokat írja le. A szülő–gyermek viszony 
megmutathatja, hogy egy bejövő kérés mely adatbázis-hívást vagy külső kérést indította. Az 
idővonal így több puszta eseménylistánál: a kapcsolatok értelmezésében is segít. [20]
Tegyük fel, hogy egy kérés teljes időtartama 300 ms. Az adatbázis-művelet az 50. és a 200. ms 
között fut, a külső szolgáltatás hívása pedig a 100. és a 250. ms között. Mindkét gyermekspan 
150 ms hosszú, de 100 ms időben átfednek. Az összeadásukból ezért nem derül ki a teljes 
kérés időtartama vagy a gyorsítás várható hatása.
A kritikus út számít
Ha két hívás párhuzamos, az egyik gyorsítása csak addig javítja a teljes időt, amíg az adott ág 
korlátozza a befejezést. A teljes válaszidő megértéséhez a várakozásokat és a kapcsolatok 
szerkezetét kell követni. Az „összes spanidő” nem ugyanaz, mint a felhasználó által tapasztalt 
eltelt idő.
A hosszú span sem feltétlenül hosszú CPU-munkát jelent. Tartalmazhat hálózati várakozást, 
zárolást, újrapróbálkozást vagy távoli feldolgozást. A trace megmutatja, hol érdemes tovább 
kérdezni; a konkrét okhoz további attribútum, log vagy erőforrásjel kellhet.
Hiányzó span esetén nem biztos, hogy a művelet elmaradt. Lehet hiányos instrumentáció, 
megszakadt kontextustovábbítás vagy exportálási hiba. Aszinkron munkánál pedig az 
egyszerű szülő–gyermek idővonal helyett további kapcsolatokra is szükség lehet. A 
vizsgálatban mindig tartsuk észben a műszer látható határát.
Egy trace kiválasztásakor rögzítsük, miért éppen azt nézzük: tipikus lassú kérés, hiba vagy 
véletlen minta? Különben a legérdekesebbnek tűnő eset könnyen a teljes rendszer hamis 
magyarázatává válik.
Observability • SRE • Mérés • Bizonyíték 18

### Jegyzet - 19. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
17. OpenTelemetry és az adatgyűjtés lánca
Az OpenTelemetry közös eszközöket ad a telemetria előállításához és továbbításához. Az 
instrumentáció lehet automatikus vagy kézzel elhelyezett; az SDK kezeli a jel előállításának és
exportálásának megfelelő részeit. A context propagation a végrehajtási összefüggés 
szolgáltatáshatárokon át történő továbbítását segíti. Ha ez megszakad, a részműveletek 
különálló történetnek látszhatnak. [21]
A Collector köztes komponensként fogadhat, feldolgozhat és exportálhat adatokat. A három 
szerepet receiver, processor és exporter összetevők képviselik. A Collector használata nem 
minden felállásban kötelező, de közös helyet adhat például az adatút szabályozásának. 
Önmagában nem helyettesíti a tároló- és vizsgálati hátteret. [22]
Instrumentáció  › Feldolgozás és továbbítás  › Tárolás és vizsgálat
Minden kapcsolódási pontnak van formátuma, címzése, kapacitása és ellenőrizendő állapota.
Mintavétel és lefedettség
Sok rendszer nem őriz meg minden trace-t. A mintavétel csökkenti a költséget, de 
megváltoztatja, milyen állítások tehetők a megmaradó adatokból. A korai, head alapú döntés 
a végrehajtás elején választ; a tail alapú megközelítés későbbi információkra is támaszkodhat.
A későbbi döntéshez azonban adatot kell gyűjteni és kezelni, tehát ennek is van ára. [23]
Ha szándékosan több hibás trace-t tartunk meg, az jó lehet hibakereséshez, de a megtartott 
halmaz hibaaránya nem lesz a teljes forgalom hibaaránya. A kérdés dönti el, milyen adatot 
kell használni: egy konkrét hiba részleteit a trace, a teljes populáció arányát megfelelően 
definiált metrika mutathatja.
A Collector egészségét sem szabad figyelmen kívül hagyni. A megtelt puffer vagy exporthiba 
adatvesztést okozhat úgy, hogy az alkalmazás tovább működik. A „bekötöttük az 
OpenTelemetryt” ezért telepítési állítás; a bizonyított működéshez ellenőrizni kell, hogy a várt
jel megérkezik, összekapcsolható és a megfelelő körhöz tartozik.
Observability • SRE • Mérés • Bizonyíték 19

### Jegyzet - 20. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
18. SLI, SLO és hibakeret
Az SLI szolgáltatási szintet leíró mérőszám. Az SLO a mérőszámra vonatkozó cél egy megadott
értékelési ablakban. A cél nem válik értelmessé pusztán attól, hogy sok kilences szerepel 
benne: meg kell nevezni a jogosult eseményeket és a jó eredményt. A késleltetésre, 
rendelkezésre állásra vagy feldolgozási frissességre eltérő SLI adhat megfelelő választ. [2]
Egy kérésalapú példában a cél az, hogy a jogosult kérések legalább 99,9%-a sikeres legyen az 
értékelési időszakban. Ha ebben az időszakban egymillió jogosult kérés volt, akkor legfeljebb 
ezer hibás fér bele. A hibakeret a megengedett rossz eseményekhez kapcsolódik; a példában 
nem automatikusan kiesési perceket jelent.
Miért fontos a nevező?
Ha csúcsidőben tíz percig hibázik minden kérés, az több felhasználót érinthet, mint tíz perc 
kiesés egy alig használt időszakban. A kérésalapú és az időalapú rendelkezésre állás ezért 
más szemszögből értékel. Egyiket sem lehet egyszerűen a másiknak nevezni; a választásnak a 
szolgáltatási elváráshoz kell igazodnia.
Az ablak lehet például gördülő vagy rögzített naptári időszak. Gördülő ablaknál a régi 
események fokozatosan kiesnek az értékelésből. Rögzített időszaknál a határok mást 
jelentenek. A „99,9%” önmagában egyik értelmezést sem rögzíti, ezért a cél mellé az időszak 
típusa is szükséges.
A hibakeret döntési eszköz. Ha gyorsan fogy, több figyelem juthat a megbízhatóság 
helyreállítására és a kockázatos változások korlátozására. Ha a cél tartósan teljesül, a csapat 
tudatosabban vállalhat fejlesztési kockázatot. A konkrét szabályt előre kell megállapítani, 
nem egy incidens közepén vitatni először.
A cél teljesülése nem jelenti azt, hogy minden felhasználó elégedett. Egy kis részhalmaz 
tartósan rossz élménye rejtve maradhat a globális arányban. Ezért a szolgáltatási cél mellett 
szükség lehet a fontos felhasználói utak és csoportok külön vizsgálatára is.
Observability • SRE • Mérés • Bizonyíték 20

### Jegyzet - 21. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
19. Riasztás, burn rate és cselekvés
Egy riasztás akkor hasznos, ha valaki tudja, miért kapta és mit tehet. A feltétel mellett ezért 
legyen tulajdonos, sürgősség, kontextus és következő lépés. A riasztás célja nem minden 
érdekes változás azonnali továbbítása, hanem a megfelelő ember bevonása a megfelelő 
időben.
Az SLO-alapú burn rate azt fejezi ki, milyen gyorsan fogy a hibakerethez viszonyított 
megengedett arány. Azonos eseménydefiníció mellett az aktuális hibaarányt osztjuk az SLO 
által megengedett hibaaránnyal. Több időablak együttes használata segíthet a tartós romlást 
megkülönböztetni egy rövid kiugrástól. [24]
Számoljuk végig
99,9%-os sikerességi cél mellett a megengedett hibaarány 0,1%. Ha a vizsgált ablakban 1% 
hibát mérünk, a burn rate 10. Ez azt jelenti, hogy az adott forgalomra vetítve tízszeres a hibás 
arány a megengedetthez képest. Nem jelenti automatikusan, hogy pontosan három nap 
múlva elfogy egy harmincnapos keret: ehhez a forgalom alakulásáról, az ablakról és a már 
elhasznált keretről is tudni kellene.
A rövid ablak gyorsan reagál, a hosszabb ablak több előzményt vesz figyelembe. A két feltétel 
összehangolása csökkentheti a rövid tüskék miatti zajt, miközben a tartós problémát nem rejti
el. A konkrét küszöbök más szolgáltatásból történő bemásolása helyett a forgalmat és az 
elfogadható reakcióidőt vizsgáljuk.
A runbook szerepe
A runbook rövid, karbantartott útmutató a riasztáshoz. Tartalmazza, mit jelent a jelzés, 
milyen felhasználói hatás várható, hol található a kapcsolódó dashboard, és mely csak olvasó 
ellenőrzéssel érdemes kezdeni. Egy kockázatos beavatkozás feltételeit és visszaállítását is 
egyértelműen meg kell nevezni.
Az értesítési út tesztelése külön feladat a szabály helyességétől. A helyesen kiértékelt riasztás 
is haszontalan lehet, ha rossz címzetthez megy vagy nem jut el senkihez. Az adatkimaradás 
kezelésének szintén tudatos döntésnek kell lennie: a hallgatás nem minden esetben jelent 
egészséget.
Observability • SRE • Mérés • Bizonyíték 21

### Jegyzet - 22. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
20. Incidensdiagnózis: tény, hipotézis, cáfolat
Incidens közben könnyű a legutóbbi változtatást azonnal oknak tekinteni. A release után 
jelentkező hiba valóban fontos nyom, de több folyamat változhatott egyszerre. A diagnózis 
feladata, hogy a lehetséges magyarázatok közül ellenőrzésekkel válasszon, miközben a 
felhasználói hatás csökkentése is halad. [25]
A tény közvetlen megfigyelés: milyen adatot, mikor, melyik körből láttunk? A hipotézis 
magyarázat: milyen mechanizmus hozhatta létre ezt? Az ellenőrzés pedig olyan megfigyelés, 
amelynek eredménye különbséget tenne a magyarázatok között. A három összekeverése 
miatt válhat egy feltételezés észrevétlenül „bizonyított okká”.
Tény Versengő hipotézis Megkülönböztető ellenőrzés
A válaszidő egy változás 
után nőtt.
Az új alkalmazásverzió több 
munkát végez.
Azonos útvonal és hasonló forgalom mellett 
verziónkénti időtartam.
Ugyanabban az 
időszakban több timeout
látszik.
Egy közös függőség lassult. Régi és új verzió függőségi spanjeinek összevetése.
A dashboard forgalma 
visszaesett. A felhasználók száma csökkent. Belépési pont forgalma és a mérési célpontok lefedettsége.
A táblázat nem automatikus bizonyítási gép. Az összehasonlítható csoportok eltérő terhelést 
vagy kérésösszetételt is kaphatnak. Az ellenőrzés feltételeit ezért ugyanúgy le kell írni, mint 
az eredményét.
A cáfoló kérdés értéke
A „mutass még hibás logot” kérés könnyen csak megerősíti az első történetünket. Jobb kérdés:
mit várnék akkor, ha a kedvenc magyarázatom téves lenne? Ha csak az új verzió hibás, a régi 
verzió hasonló kérései másképp viselkedhetnek. Ha közös függőség okozza a gondot, több 
verzió is érintett lehet.
Két jól megválasztott hipotézis és egy olcsó megkülönböztető ellenőrzés gyakran többet ér, 
mint tíz általános hibalista. A vizsgálati naplóban őrizzük meg azt is, mely magyarázat 
gyengült vagy vált valószínűtlenné. Így a következő vizsgáló nem kezdi újra ugyanazokat a 
köröket.
Observability • SRE • Mérés • Bizonyíték 22

### Jegyzet - 23. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
21. Célzott, csak olvasó vizsgálat
Az első ellenőrzést a legnagyobb bizonytalansághoz válasszuk. Ha nem tudjuk, eljut-e az adat 
a Prometheushoz, a Targets állapota hasznosabb, mint egy új dashboard rajzolása. Ha az adat 
friss, de a panel üres, a nyers query és a szűrők vizsgálata adhat gyors választ. A parancs 
eszköz; a kérdés adja a vizsgálat értelmét.
Egy már futó, helyben elérhető Prometheus HTTP API-ja például így kérdezhető le. A cím itt 
feltételezés, más futási környezetben módosítandó:
TERMINÁL · BASH
curl -fsSG 'http://localhost:9090/api/v1/query' \
  --data-urlencode 'query=up'
A -G a paramétert a GET-kéréshez adja, a --data-urlencode gondoskodik a kifejezés 
kódolásáról. A válasz JSON-struktúráját is ellenőrizni kell: egy sikeres lekérdezés 
eredményhalmaza lehet üres. A curl kilépési kódja önmagában nem bizonyítja, hogy a várt 
idősor megérkezett. [28]
Konfiguráció vizsgálatára a már telepített promtool használható:
TERMINÁL · BASH
promtool check config prometheus.yml
Ez a fájl ellenőrzését végzi, nem a megadott szolgáltatások teljes működési tesztjét. A létező 
cím, a helyes névfeloldás, az elérhető endpoint és az értelmes metrika továbbra is külön 
ellenőrzendő. A promtool test rules szintetikus idősorokkal a szabályok és PromQL-
kifejezések viselkedését is vizsgálhatja. [27]
Jegyezzük fel a futtatás helyét
Ugyanaz a hálózati cím másképp értelmeződhet a fejlesztői gépen, egy konténerben és egy 
klaszteren belül. Egy sikeres helyi kérés ezért nem feltétlenül igazolja a gyűjtő vagy a 
felhasználó útját. A bizonyíték mellé írjuk oda, honnan, mikor, milyen címmel és milyen 
elvárt eredménnyel futott a próba.
A csak olvasó ellenőrzés sem indokol korlátlan terhelést. Egy hatalmas időtartományra 
futtatott drága query lassíthatja a vizsgálati rendszert. Először szűk időablakkal és célzott 
feltétellel keressünk választ, majd szükség esetén bővítsük a kört.
Observability • SRE • Mérés • Bizonyíték 23

### Jegyzet - 24. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
22. Stabilizálás, helyreállítás és utóelemzés
Incidens közben a felhasználói hatás csökkentése és a teljes ok feltárása eltérő ütemben 
haladhat. Egy visszaállítás javíthatja a helyzetet anélkül, hogy már minden részletet 
megértettünk volna. Ez lehet helyes döntés, ha a várható haszon, kockázat és 
visszaállíthatóság ismert. A stabilizálás sikerét azonban nem szabad automatikusan teljes 
okbizonyításnak nevezni.
A beavatkozás előtt lehetőség szerint őrizzük meg az időablakot, a releváns logokat, az aktív 
verziót és a megfigyelések rövid összefoglalását. Rögzítsük a változtatás idejét és hatókörét. 
Több egyidejű módosítás után nehéz megmondani, melyik segített, és melyik hozott létre új 
problémát.
A helyreállítás mérhető állítás
A „most már zöld” helyett nevezzük meg, mi tért vissza az elvárt tartományba. Sikeres-e a 
felhasználói próba? Van-e friss telemetria minden elvárt forrásból? Kiürül-e a felhalmozott 
munkasor? A szolgáltatás válaszolhat úgy is, hogy a korábbi elmaradás még órákig hatással 
van a felhasználókra.
A megfigyelési ablakot is tudatosan válasszuk. Egy hosszú mozgó átlagban a korábbi hibák a 
javítás után is látszanak. Egy pillanatnyi jó érték viszont kevés lehet egy visszatérő probléma 
kizárásához. A helyreállítás követelménye ezért különbözhet az első javulási jel 
követelményétől.
Az utóelemzés a rendszer tanulását szolgálja. Összefoglalja a hatást, az idővonalat, a 
hozzájáruló körülményeket, a sikeres és sikertelen lépéseket, valamint a következő 
intézkedéseket. A hibáztatás helyett azt vizsgálja, miért volt lehetséges a hiba, és hogyan lehet
korábban észlelni vagy kisebb hatásúvá tenni. [26]
Egy megelőző feladat akkor követhető, ha van felelőse és ellenőrizhető eredménye. Az 
„óvatosabban deployolunk” gyenge vállalás. A konkrét kompatibilitási ellenőrzés, a hiányzó 
jel pótlása vagy a félrevezető runbook javítása már megvizsgálható változás.
Observability • SRE • Mérés • Bizonyíték 24

### Jegyzet - 25. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
23. AI segítségével is a bizonyíték marad a 
középpontban
Az LLM hasznos lehet a megfigyelések rendszerezésében, a lekérdezések magyarázatában és 
a versengő hipotézisek megfogalmazásában. Nem lát azonban automatikusan többet annál, 
mint amit megkap vagy eszközzel ténylegesen ellenőriz. Egy meggyőző magyarázat ezért 
továbbra is javaslat, amíg a rendszerből származó bizonyíték nem támasztja alá.
A jó bemenet rövid, de pontos: melyik szolgáltatási kör érintett, milyen időablakot vizsgálunk,
mi változott, mit mértünk, és mi maradt ismeretlen? A nyers adatok mellett a mérési 
szerződés is hasznos. Enélkül a modell például egy technikai endpoint sikerét a felhasználói 
folyamat sikerének tekintheti.
CÍM / SZÖVEGES PÉLDA
Válaszd külön a tényeket és a feltételezéseket.
Az alábbi időablakból származó méréseket vizsgáljuk.
Adj két versengő hipotézist.
Mindkettőhöz javasolj egy csak olvasó ellenőrzést,
és írd le, milyen eredmény erősítené vagy gyengítené.
Egyelőre ne módosíts konfigurációt vagy futó állapotot.
A prompt után adjuk meg az időbélyeges megfigyeléseket és a releváns konfigurációrészletet. 
A titkokat és szükségtelen személyes adatokat előbb távolítsuk el. Egy tömör, pontos kivonat 
gyakran jobban támogatja az érvelést, mint egy kontextus nélküli, hosszú loghalmaz.
Az agent műveletei is legyenek követhetők
Eszközt használó agentnél ellenőrizzük a parancs célját, futási helyét és hatókörét. Ha javítást
javasol, előbb mondja ki, mely megfigyelés indokolja, milyen eredményt vár, és hogyan derül 
ki, ha a feltevés téves. A módosítás után ugyanazt a követelményt mérjük vissza, amelynek 
sérülését eredetileg megállapítottuk.
Az AI által írt PromQL különösen jó jelölt szintetikus tesztre. Készíthetünk eltérő terhelésű 
példányokat, counter resetet és hiányzó adatsort, majd ellenőrizhetjük a várt eredményt. Így 
a lekérdezés viselkedése vizsgálhatóvá válik, és nem pusztán a kód ismerős alakjára 
hagyatkozunk.
A végső mérnöki állítás négy részt kapcsol össze: mit tapasztaltunk, mire következtettünk, mit
változtattunk, és mivel igazoltuk az eredményt. Ez akkor is ugyanúgy szükséges, ha a szöveg 
vagy a parancs elkészítésében AI segített.
Observability • SRE • Mérés • Bizonyíték 25

### Jegyzet - 26. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
24. Önellenőrző kérdések és magyarázott 
válaszok
Először saját szavakkal válaszolj. Nem a definíciók szó szerinti visszamondása a cél, hanem 
annak megnevezése, hogy egy megfigyelés mit bizonyít, és milyen további kérdést indokol. A 
számszerű feladatoknál a mértékegységet is írd le.
Kérdések
1. Miért lehet hibás a szolgáltatás, miközben a process fut és a metrics végpont elérhető?
2. Miben egészíti ki egymást a monitoring és az observability?
3. Milyen kérdésre használnál metrikát, logot és trace-t?
4. Miért kell a hibaarány előtt meghatározni a jogosult kérések körét?
5. Counter vagy gauge legyen a folyamatban lévő kérések száma, és miért?
6. Miért jobb metrikacímke a /orders/{id}, mint a konkrét rendelésazonosítós útvonal?
7. Mit bizonyít az up=1, és mit nem?
8. Miért a rate után összegezzük több példány számlálóit?
9. Egy példány percenként 60 kérésből 6-ot hibázik el, a másik 120-ból egyet sem. Mennyi 
az összesített hibaarány?
10. Mi a különbség az üres eredmény és a nulla ráta között?
11. Mit jelent a klasszikus histogram le="0.2" bucketje?
12. Miért nem számítható globális p95 a példányok p95-értékeinek egyszerű átlagából?
13. Két 150 ms hosszú span 100 ms-ig átfed. Mennyi időt fed le együtt a két művelet?
14. Miért nem tesz a JSON-formátum önmagában kéréshez köthetővé egy logot?
15. Miért nem feltétlenül reprezentatív a megőrzött trace-ek hibaaránya?
16. Egymillió jogosult kérés és 99,9%-os sikerességi cél mellett mekkora a hibakeret?
17. Mekkora a burn rate, ha 99,9%-os cél mellett 1%-os hibaarányt mérünk?
18. Miért nem kész okbizonyítás, hogy a release után nőtt a késleltetés?
19. Miért nem azonos a stabilizálás a teljes okfeltárással?
20. Mit kérj az LLM-től, mielőtt javítást hajtatnál végre vele?
Observability • SRE • Mérés • Bizonyíték 26

### Jegyzet - 27. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
Magyarázott válaszok – mérés és adatút
1. Eltérő állításokat ellenőriztünk. A process létezése és a metrikavégpont elérhetősége nem
igazolja az adatbázist, a helyes válasz tartalmát vagy a teljes felhasználói műveletet. A 
szolgáltatási követelményhez külön, megfelelő helyről futtatott próba és jól definiált mérés 
szükséges.
2. Az ismert jelzés és az új kérdés összetartozik. A monitoring felismerhet egy előre ismert 
tünetet. A megfigyelhetőséghez szükséges összekapcsolható adatok segítenek annak 
kivizsgálásában, hogy mely kör, verzió vagy függőség érintett. Egy dashboard önmagában 
nem tesz minden új kérdést megválaszolhatóvá.
3. A jel a kérdéshez illeszkedik. Metrikával vizsgálnám a teljes forgalom változását, loggal 
egy hiba eseményrészleteit, trace-szel a kérés részműveleteinek időbeli kapcsolatát. A három 
adat eltérő lefedettségét figyelembe kell venni; egyikből sem következik automatikusan a 
másik teljessége.
4. A nevező meghatározza a jelentést. Ha a felhasználói műveletek mellé sok sikeres 
healthchecket számolunk, a hibaarány mesterségesen javulhat. Ugyanazt a környezetet, 
szolgáltatást, útvonalkört és időablakot kell használni a számlálóban és a nevezőben, előre 
rögzített hibadefinícióval.
5. Gauge szükséges. A folyamatban lévő kérések száma érkezéskor nő, befejezéskor csökken. 
A counter a felhalmozott eseményekhez illik. A természetesen csökkenő gauge counterként 
kezelése hibás lekérdezési következtetéshez vezethet, mert a csökkenés resetnek tűnhet.
6. A sablon korlátozza a kombinációk számát. A konkrét azonosító minden új rendelésnél 
további idősorokat hozhat létre. A sablon ugyanazt a művelettípust együtt tartja. A konkrét 
azonosítót szükség esetén logban vagy trace-adatban érdemes megőrizni, megfelelő 
hozzáféréssel.
7. Sikeres volt a scrape. Ez a gyűjtő és a metrikacélpont közötti adatútról szól. Nem 
bizonyítja az üzleti folyamat helyességét, és egyetlen target sikere a teljes flotta lefedettségét 
sem igazolja. Az elvárt célpontokat és a felhasználói utat külön kell ellenőrizni.
Observability • SRE • Mérés • Bizonyíték 27

### Jegyzet - 28. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
Magyarázott válaszok – lekérdezések és összefüggések
8. Az újraindulás idősoronként értelmezhető. Ha előbb összeadjuk a nyers számlálókat, 
egy másik példány növekedése elfedheti a resetet. A soronkénti rate megtartja a nullázódás 
felismeréséhez szükséges információt, azután a kapott ráták már összegezhetők.
9. Körülbelül 3,33%. Összesen hat hiba történt száznyolcvan kérésből. A 6/180 arány 
egyharmincad, százalékban körülbelül 3,33%. A 10% és 0% egyszerű átlaga 5% lenne, ami 
figyelmen kívül hagyja, hogy a második példány kétszer akkora forgalmat kapott.
10. A hiány nem mért nulla. A nulla ráta létező mintákból számolt, változatlan counterre 
utalhat. Üres eredménynél nem kaptunk értékelhető sort: lehet rossz szűrő, kevés minta vagy 
gyűjtési hiány. A forgalom és a mérés állapotának külön ellenőrzése szükséges.
11. Kumulatív számlálóértéket. Minden legfeljebb 0,2 másodperces megfigyelés beleszámít, 
a gyorsabb bucketek eseményei is. Az időegységet a metrika definíciója adja. A bucketek 
egymás mellé tartozó, átfedő halmazok, ezért értékeik egyszerű összeadása többször 
számolna megfigyeléseket.
12. A kvantilisekből hiányzik az eloszlás. Két azonos p95 mellett is nagyon eltérhet a 
forgalom és a többi megfigyelés. A globális eredményhez kompatibilis eloszlási adatokat 
összesítünk, majd abból számolunk kvantilist. A súlyozott p95-átlag sem általános megoldás 
erre.
13. Kétszáz milliszekundumot. A két 150 ms-os intervallum összege 300 ms, ebből az átfedő 
100 ms kétszer szerepel. Az unió így 200 ms. Ez még nem feltétlenül a teljes kérés ideje, mert 
előttük, utánuk vagy más ágakon további munka is történhet.
14. Az összekapcsolás mezőket és továbbítást igényel. A JSON csak strukturált forma. Az 
időpont, szolgáltatás és request/trace ID jelentése és következetes rögzítése teszi lehetővé a 
korrelációt. Azonosító nélkül több hasonló esemény könnyen összetéveszthető, különösen 
párhuzamos kéréseknél.
15. A kiválasztás torzíthat. Ha több hibás vagy lassú trace-t tartunk meg, a tárolt halmazban 
ezek felülreprezentáltak. Ez jó hibakereséshez, de rossz alap lehet a teljes forgalom 
hibaszázalékára. A mintavételi szabály ismerete nélkül az arány nem általánosítható.
Observability • SRE • Mérés • Bizonyíték 28

### Jegyzet - 29. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
Magyarázott válaszok – célok és döntések
16. Legfeljebb ezer hibás kérés. A megengedett arány 0,1%, ennek egymilliószorosa ezer. A 
szám az adott értékelési ablak jogosult forgalmára vonatkozik. Nem állandó havi keret, és 
nem közvetlenül időtartam; más forgalomhoz más eseményszám tartozik.
17. Tíz. Az 1%-os mért hibaarányt osztjuk a 0,1%-os megengedett aránnyal. Mindkét 
mennyiségnek azonos definíciójú eseményekre kell vonatkoznia. A burn rate önmagában 
nem ad pontos naptári időt a keret kimerüléséig, mert ahhoz további feltételezések kellenek.
18. Az időbeli közelség több történettel összeegyeztethető. Változhatott a forgalom, a 
függőség vagy a mérés is. Versengő hipotézisekhez olyan ellenőrzés kell, amely eltérő 
eredményt jósol: például azonos körben régi és új verzió összehasonlítása, a korlátok 
tudatosításával.
19. A hatás megszűnhet részleges tudás mellett. Egy rollback helyreállíthatja a 
szolgáltatást, miközben a kiváltó mechanizmust még nem értjük teljesen. A helyreállítást 
mérni kell, az okfeltárást és a megelőző feladatokat pedig külön folytatni. A kettő összemosása
ismétlődő hibához vezethet.
20. Tényeket, versengő hipotéziseket és ellenőrzési jóslatokat. Előbb különítse el a biztos 
megfigyelést a feltételezéstől, majd adjon célzott, csak olvasó ellenőrzést. Javítást akkor 
indokolt végrehajtani, ha értjük a célját, hatókörét és visszamérését. Az agent javaslata nem 
helyettesíti a rendszerből származó bizonyítékot.
Observability • SRE • Mérés • Bizonyíték 29

### Jegyzet - 30. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
25. Fogalomtár és további olvasás
Fogalom Rövid jelentés
Instrumentáció A mérési és eseményképzési pontok kialakítása az alkalmazásban.
Telemetria A működésről keletkező és továbbított megfigyelési adat.
Counter Növekvő, nullázódni képes eseményszámláló.
Gauge Mindkét irányba változó pillanatnyi mennyiség.
Histogram Megfigyelések eloszlását tároló metrikatípus.
Kardinalitás Az eltérő címkeértékek és idősor-kombinációk számossága.
Scrape Egy metrikacélpont periodikus lekérése.
Rate Időegységre, itt másodpercre vetített változási ütem.
Kvantilis Az eloszlás egy meghatározott hányadához tartozó küszöb.
Span Egy végrehajtási művelet időtartama és kapcsolódó adatai.
Context propagation A végrehajtási összefüggés továbbítása komponensek között.
SLI A szolgáltatási eredményt leíró mérőszám.
SLO Az SLI-re vonatkozó cél egy meghatározott ablakban.
Hibakeret Az SLO mellett megengedett rossz eseményekhez kapcsolódó keret.
Burn rate A mért és a megengedett hibaarány viszonya.
Runbook Egy helyzet értelmezését és kezelését segítő műveleti útmutató.
Hipotézis Ellenőrizhető, lehetséges magyarázat a megfigyelésre.
Utóelemzés Az incidensből tanulást és megelőzést szolgáló feldolgozás.
A források a fogalmak és az eszközök hivatalos leírásai, illetve az ismertetett módszerek 
elsődleges szerzői anyagai. A jegyzet saját magyarázatai és számpéldái tanulási célt 
szolgálnak. Valódi rendszerben a használt verzióhoz, instrumentációhoz és mérési 
szerződéshez kell igazítani a megoldást.
Observability • SRE • Mérés • Bizonyíték 30

### Jegyzet - 31. oldal

FELHŐ ÉS DEVOPS ALAPOK 11 / HALLGATÓI JEGYZET
Elsődleges források
[1] Google SRE: Monitoring Distributed Systems
[2] Google SRE Workbook: Implementing SLOs
[3] OpenTelemetry: Signals
[4] Prometheus: Metric types
[5] Prometheus: Metric and label naming
[6] Prometheus: Instrumentation
[7] Brendan Gregg: The USE Method
[8] Grafana: Data sources
[9] Grafana Loki: Overview
[10] Grafana Tempo: Introduction
[11] Prometheus: Alertmanager
[12] Prometheus: Jobs and instances
[13] Prometheus: Configuration
[14] Prometheus: Query functions
[15] Prometheus: Querying basics
[16] Prometheus: Operators
[17] Prometheus: Histograms and summaries
[18] Prometheus: Native Histograms
[19] OpenTelemetry: Logs
[20] OpenTelemetry: Traces
[21] OpenTelemetry: Context propagation
[22] OpenTelemetry: Collector
[23] OpenTelemetry: Sampling
[24] Google SRE Workbook: Alerting on SLOs
[25] Google SRE Workbook: Incident Response
[26] Google SRE: Postmortem Culture
[27] Prometheus: promtool
[28] Prometheus: HTTP API
Observability • SRE • Mérés • Bizonyíték 31
