# 3. gyakorlat – Hálózatok DevOps szemmel

> Ez a fájl az adott gyakorlat jegyzetének és prezentációjának összevont, géppel olvasható változata. A teljes tananyag közvetlenül ebből a Markdown-fájlból olvasható; az eredeti PDF-ek a `..` könyvtárban maradnak hivatkozási alapként.

## Források

- Jegyzet: [`3. gyakorlat - Hálózatok DevOps szemmel - jegyzet.pdf`](../3. gyakorlat - Hálózatok DevOps szemmel - jegyzet.pdf)
- Prezentáció: [`3. gyakorlat - Hálózatok DevOps szemmel - prezentáció.pdf`](../3. gyakorlat - Hálózatok DevOps szemmel - prezentáció.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet – 1. oldal

FELHŐ ÉS DEVOPS ALAPOK
03 / SYLLABUS
Érthető útvonal.
Pontos hibahatár.
Bizonyított javítás.
Hálózatok DevOps szemmel — kérésből bizonyíték
A hálózati elérhetőség feltételeitől a bizonyított javításig: kliens és szerver, 
névfeloldás, címek és portok, HTTP, közvetítők és TLS. Önálló fogalmi 
magyarázatok, szemléltető példák és önellenőrző kérdések.
Kérés  › Megfigyelés  › Javítás
Megnevezett nézőpont • Kontrollált hiba • Ellenőrzött szerverazonosság
Hallgatói tanulási útmutató
A 3. gyakorlat általános elméleti anyaga
2026. őszi félév • 4. szövegváltozat • Eredeti syllabus-stílus
2026 ŐSZ  •  3. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ

### Jegyzet – 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
03. gyakorlat – Hálózati diagnosztika DevOps 
szemmel
Kérésből bizonyíték
A hálózati diagnosztika célja annak megértése, hogy egy kérés melyik lépésben és milyen 
feltétel miatt tér el a várt működéstől. A fogalmak fizikai gépeken, virtuális környezetben és 
konténerek között is használhatók. A jegyzet önálló elméleti tananyag; a rövid konfigurációk 
szemléltető példák, nem egy adott munkamappa futtatási utasításai. A gondolkodás íve:
Kérés  megfigyelés  hibahatár  hipotézis  javítás  ugyanazzal a próbával igazolt → → → → →
helyreállítás
Nem az a cél, hogy minél több parancsot jegyezz meg. A cél az, hogy egy parancsról el tudd 
mondani: honnan fut, ki a kliens, milyen hálózati célt és HTTP-útvonalat használ, milyen 
eredményt várunk, mit bizonyít a kapott eredmény, és mit nem bizonyít.
Hálózatok • Proxy • TLS • Bizonyíték 2

### Jegyzet – 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
0. Fogalmi előszoba: mielőtt elküldjük az első 
kérést
Ez a rövid előszoba csak azokat az alapfogalmakat vezeti be, amelyekre a későbbi 
magyarázatok épülnek. A fogalmakat szándékosan egymás után bontjuk ki. Nem kell 
előzetesen tudnod, mi a DNS, a socket vagy a reverse proxy.
0.1. Kliens, szerver, kérés és válasz
ALAPGONDOLAT
A kliens az a program vagy komponens, amelyik kezdeményez egy műveletet. A szerver az a 
program vagy komponens, amelyik várja a kezdeményezést, feldolgozza, majd eredményt 
küld vissza. A kliens által elküldött üzenetet kérésnek, a szerver reakcióját válasznak 
nevezzük.
Ezek szerepek, nem örök címkék. Amikor a laptopodon futó curl a proxyhoz fordul, a curl a 
kliens, a proxy pedig a szerver. Amikor a proxy az API-tól kéri le az adatot, a proxy már 
kliensként viselkedik, az API pedig szerverként. A proxy tehát ugyanazon felhasználói 
művelet során két külön kapcsolatban két külön szerepet tölt be.
Egy egyszerű HTTP-kérés például ezt kérdezheti:
HTTP · KÉRÉS
GET /healthz
Az API válasza tartalmazhat HTTP-státuszkódot, fejléceket és törzset. A státuszkód 
háromjegyű szám, amely a HTTP-feldolgozás eredményének kategóriáját jelzi. A 200 sikeres 
feldolgozást jelez az adott HTTP-kérésre; a 404 azt, hogy a szerver nem találja a kért 
erőforrást, vagy nem kívánja közölni annak létezését; az 502 pedig azt, hogy a közvetítő nem 
kapott megfelelő választ a mögötte lévő kiszolgálótól.
Az HTTP-fejléc a kéréshez vagy válaszhoz tartozó név–érték adat. Ilyen például az egyes 
rendszerekben használt X-Request-ID. A fejléc nem maga a válasz törzse, hanem a 
kommunikációt leíró kísérő adat.
PONTOSÍTÁS
A kliens és a szerver nem feltétlenül két fizikai gép. Lehetnek ugyanazon a host gépen futó 
külön folyamatok vagy külön konténerek. A szerepet az dönti el, hogy az adott kapcsolatot ki 
kezdeményezi és ki fogadja.
Mit bizonyít? Ha a kliens megkapja a várt 200 választ és a várt JSON-t, akkor az adott 
kliensről, az adott címre, az adott HTTP-útvonalon végrehajtott kérés sikerét bizonyítottuk.
Mit nem bizonyít? Nem bizonyítottuk automatikusan az alkalmazás minden útvonalát, 
minden kliens nézőpontját vagy egy teljes üzleti folyamatot.
Hálózatok • Proxy • TLS • Bizonyíték 3

### Jegyzet – 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
0.2. Egy URL részei
ALAPGONDOLAT
Az URL olyan szöveges cím, amely megadja, hogyan és hol kérjünk egy erőforrást. Egy 
elképzelt belső szolgáltatás címe:
CÍM / SZÖVEGES PÉLDA
http://api:8080/healthz
A példában négy részt különítünk el. Az URL további elemeket, például lekérdezési 
paramétereket és fragmentumot is tartalmazhat. A fragmentumot a kliens nem küldi el a 
HTTP-kérés céljának részeként.
Rész Jelentés A példában
http Séma: megadja a hozzáférés módját. HTTP-kérést és HTTP-választ használunk.
api Név: ember és konfiguráció számára kezelhető azonosító. A Compose szolgáltatásneve.
8080 Port: egy címen belül a fogadó szolgáltatás száma. Az API ezen a belső porton figyel.
/healthz HTTP-útvonal, más néven path. Az API állapotválaszt adó útvonala.
A protokoll itt nem egy program neve. Szabályrendszer, amely alapján a két fél értelmezi az 
üzeneteket. A HTTP/1.1 példák alatt TCP-kapcsolat működik, de a TCP és a HTTP nem ugyanaz:
az egyik kapcsolatot és rendezett adatátvitelt ad, a másik a kérés és válasz jelentését írja le.
A név önmagában még nem hálózati cím. A kliensnek a nevet egy elérési címre kell 
fordítania. Az IP-cím egy hálózati interfész eléréséhez használt cím. A port azt választja ki, 
melyik fogadó szolgáltatáshoz próbálunk kapcsolódni azon a címen.
Az api:8080 együtt hálózati végpont: név vagy cím és port. A GET /healthz ezzel szemben 
HTTP-végpont: HTTP-metódus és HTTP-útvonal. Az anyagban nem használjuk a „végpont” 
szót önmagában, amikor nem egyértelmű, hogy a hálózati célról vagy az alkalmazási 
útvonalról beszélünk.
PONTOSÍTÁS
A „host” szónak is több jelentése lehet. Host gép az a gép, amelyen a Docker Engine fut. 
Hosztnév egy címre feloldandó név. Hostoldali port a konténerből publikált belépési port. A 
HTTP Host fejléc pedig a HTTP-kérés egy mezője. Ezeket a fogalmakat nem cseréljük fel 
egymással.
Mit bizonyít? Egy URL pontos felbontása megmutatja, milyen protokollal, mely névhez és 
porthoz, mely HTTP-útvonalon szeretne fordulni a kliens.
Mit nem bizonyít? A helyesen leírt URL nem bizonyítja, hogy a név feloldható, a porton figyel
valaki, vagy az alkalmazás ismeri az útvonalat.
Hálózatok • Proxy • TLS • Bizonyíték 4

### Jegyzet – 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
0.3. Cím, port, listener és hálózati nézőpont
ALAPGONDOLAT
A szervernek fogadnia kell a beérkező kapcsolatokat. A listener, magyarul figyelő socket az a 
szerveroldali állapot, amelyben egy folyamat egy helyi címhez és porthoz kapcsolódva várja a
klienseket. A socket a program és az operációs rendszer által kezelt kommunikációs végpont. 
A fogalom segít különválasztani a „van címem” és a „van ott fogadó folyamat” állítást.
A hálózati interfész olyan kapcsolódási pont, amelyhez cím tartozhat. A loopback egy 
különleges, helyi interfész: az ide küldött forgalom nem hagyja el az adott hálózati 
nézőpontot. IPv4-ben a leggyakoribb loopback cím a 127.0.0.1; a localhost név rendszerint 
erre a helyi nézőpontra mutat.
Az egyik legfontosabb mondat a teljes gyakorlatban:
A localhost mindig annak a kliensnek a saját hálózati nézőpontját jelenti, ahonnan a kérés 
indul.
Külön hálózati névtereket feltételezve három esetet különböztetünk meg:
Honnan fut a kliens? Mit jelent ott a localhost?
host gép a host gép saját loopback interfészét
proxy konténer a proxy konténer saját hálózati névterét
API konténer az API konténer saját hálózati névterét
A hálózati névtér az operációs rendszer által elkülönített hálózati nézőpont: saját 
interfészekkel, címekkel, útvonalakkal és loopbackkel rendelkezhet. Külön névterekben a 
localhost eltérő helyi környezetet jelöl. A konténerek meg is oszthatnak hálózati névteret; 
ilyenkor a loopbackjük közös. A nézőpontot a hálózati beállításból állapítjuk meg, nem 
pusztán a konténerek számából.
A 0.0.0.0 más szerepet tölt be. Szerveroldali figyelésnél azt jelenti, hogy a folyamat az adott 
hálózati névtér minden helyi IPv4-interfészén fogad az adott porton. Nem egy varázslatos 
klienscím, amely „bármelyik jó szervert” jelenti.
PONTOSÍTÁS
A localhost név és a 127.0.0.1 cím nem önmagában hibás vagy helyes. A kérdés mindig az: 
melyik kliens használja, és melyik hálózati névtérben keresi a fogadó folyamatot? Külön 
névtérben egy konténerből használt loopback-cím a konténer helyi környezetét jelöli, nem a 
host gép publikált portját.
Mit bizonyít? Ha ugyanabból a konténerből sikerül a saját 127.0.0.1:8080 címét elérni, az a 
konténerben figyelő helyi szolgáltatást igazolja.
Mit nem bizonyít? Nem igazolja, hogy egy másik konténer vagy a host gép ugyanezzel a 
címmel ugyanahhoz a szolgáltatáshoz jut.
Hálózatok • Proxy • TLS • Bizonyíték 5

### Jegyzet – 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
0.4. Host gép, konténer és portpublikálás
ALAPGONDOLAT
A host gép futtatja a Docker Engine-t. A konténer elkülönített futási környezet. Az elkülönítés
módja konfigurálható; a következő példában két szolgáltatás külön hálózati névtérben fut.
A konténerport az a port, amelyen a folyamat a konténer hálózati nézőpontjában figyel. A 
hostport vagy pontosabban hostoldali port a host gépen elérhető belépési pont. A 
portpublikálás szabályt hoz létre, amely a host adott címére és portjára érkező kapcsolatot a 
konténer megfelelő portjához továbbítja.
Szemléltető Compose-részlet:
COMPOSE · YAML
ports:
  - "127.0.0.1:${HOST_PORT:-8080}:8080"
Balról jobbra olvasva: a host loopback címe, a hostoldali port, majd a proxy konténerportja. 
Ha a hoston HOST_PORT=18080, akkor a hostról a localhost:18080 címre küldött kapcsolat a 
proxy konténer 8080 portjára jut. Ez nem változtatja meg az API belső api:8080 hálózati 
végpontját.
PONTOSÍTÁS
Az expose: 8080 dokumentálhatja a belső portot, de nem indít szervert és nem publikál 
automatikusan hostoldali portot. A portszám csak akkor jelent működő szolgáltatást, ha egy 
folyamat valóban figyel rajta.
HALADÓ MEGJEGYZÉS
A Docker a platformtól függően eltérő alacsony szintű hálózati megoldást használhat. A 
szolgáltatásnevek és deklarált portpublikálások használata csökkenti a konkrét konténer-IP-
címektől való függést.
Hálózatok • Proxy • TLS • Bizonyíték 6

### Jegyzet – 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
0.5. Névfeloldás, DNS és a következő próba
ALAPGONDOLAT
A névfeloldás egy névből címet ad. A DNS a névfeloldás egyik szabványos rendszere; a 
Compose belső hálózata is szolgáltatásnév alapján teszi elérhetővé az api konténert. A 
következő szemléltető parancs egy proxy nevű szolgáltatás konténerének nézőpontjából 
vizsgálja az api nevet:
TERMINÁL · BASH
docker compose exec -T proxy getent hosts api
Itt a kliens a proxy konténerben futó getent. A vizsgált név az api. A várt eredmény egy cím. A
siker tehát ezt bizonyítja: a proxy hálózati nézőpontjából az api név feloldható.
Nem bizonyítja, hogy az api:8080 hálózati végponton figyelő socket van, és azt sem, hogy a 
/healthz HTTP-útvonal a várt választ adja. Ehhez külön próbát futtatunk:
TERMINÁL · BASH
docker compose exec -T proxy wget -S -O- http://api:8080/healthz
Ebben a második parancsban a proxy konténerben futó wget a kliens. Először nevet old fel, 
majd kapcsolatot próbál létrehozni az api:8080 hálózati végponttal, végül HTTP-kérést küld a
/healthz útvonalra. A várt válasz a példabeli API 200 státusza és a szerződésében 
meghatározott válasza.
Mit bizonyít? A sikeres wget az adott nézőpontból az adott név, port és HTTP-útvonal együttes
működését igazolja.
Mit nem bizonyít? Nem próbálja ki a hostoldali portpublikálást és a külső proxyútvonalat. 
Ahhoz a külső belépési pontot használó külön kérés szükséges.
PONTOSÍTÁS
A getent a rendszer névfeloldási mechanizmusát használja. Az eredmény származhat DNS-
ből, helyi hosts-adatból vagy más beállított forrásból. Sikeres eredményéből ezért nem 
következik, hogy friss külső DNS-lekérdezés történt.
HALADÓ MEGJEGYZÉS
A DNS A rekordja IPv4-címet, az AAAA rekord IPv6-címet, a CNAME másik nevet ad. A TTL azt 
szabályozza, meddig tartható gyorsítótárban egy válasz. Ezek fontos részletek, de a fő 
diagnosztikai állítás változatlan: a névfeloldás eredménye még nem szolgáltatáspróba.
Hálózatok • Proxy • TLS • Bizonyíték 7

### Jegyzet – 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
1. A futó programtól az elérhető 
szolgáltatásig
Egy elindított folyamat még nem bizonyítja, hogy a szolgáltatást a felhasználó is eléri. A 
folyamat inicializálhat, rossz címen figyelhet, vagy olyan helyi ellenőrzést teljesíthet, amely 
kihagyja a felhasználó által használt közvetítőt. A szolgáltatás elérhetősége ezért mindig egy 
megnevezett kliensre, célra és műveletre vonatkozó állítás.
Képzeljünk el egy böngészőt, egy reverse proxyt és egy alkalmazásszervert. A böngésző a 
proxyhoz kapcsolódik, a proxy pedig az alkalmazással kommunikál. A két kapcsolat eltérő 
címet, portot és akár eltérő protokollt használhat. Az egyik sikeréből nem következik a másik 
sikere. Más rendszerekben több közvetítő vagy közvetlen kliens–szerver kapcsolat is lehet: 
először mindig a tényleges kérésutat kell azonosítani.
Mit jelent egy healthcheck?
A healthcheck egy meghatározott próbát futtat. Eredménye a próba helyére, idejére és 
tartalmára vonatkozik. Egy folyamat helyi állapotoldala jelezheti, hogy a kiszolgáló válaszol, 
miközben egy adatbázist igénylő művelet hibázik. Más ellenőrzések függőségeket vagy a teljes
külső kérésutat is vizsgálhatják.
A liveness és readiness eltérő kérdést tesz fel: él-e a folyamat, illetve készen áll-e az adott 
feladat fogadására? A pontos jelentést az ellenőrzés implementációja adja. Egy sikeres 
readiness-próba sem helyettesíti az üzleti viselkedés vizsgálatát.
A „healthy” jel értelmezéséhez el kell olvasni, mit és honnan ellenőriz a próba.
Mit rögzítsünk egy kérésről?
Kérdés Miért fontos?
Hol fut a kliens? Meghatározza a névfeloldási és hálózati nézőpontot.
Mi a cél neve, címe és portja? Megmutatja, melyik hálózati végpontot vizsgáljuk.
Mi a protokoll, metódus és 
útvonal? Azonosítja a kért alkalmazási műveletet.
Mi az elvárt státusz és tartalom? Ellenőrizhetővé teszi a sikerfeltételt.
Mikor és milyen konfigurációval
futott a próba? Összehasonlíthatóvá teszi a megfigyeléseket.
Hálózatok • Proxy • TLS • Bizonyíték 8

### Jegyzet – 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
2. Névfeloldás és a szolgáltatás elérése
A névfeloldás egy nevet címhez rendel; önmagában nem próbálja ki az alkalmazást. Egy 
sikeres feloldás után még előfordulhat, hogy nincs elérhető út a címhez, rossz a célport, vagy 
a szolgáltatás más protokollt vár. A feloldási hibát és a kapcsolat hibáját ezért külön kezeljük.
A kliens környezete számít
Ugyanaz a név külön környezetekben eltérő eredményt adhat. A rendszer használhat helyi 
névtáblát, belső névfeloldót és gyorsítótárat is. A hibát ahhoz a klienshez közeli környezetből 
vizsgáljuk, amelyik ténylegesen tapasztalja. A saját laptopunk sikeres feloldása nem igazolja 
egy távoli szolgáltatás feloldását.
A Compose szolgáltatásnevei a megfelelő közös hálózatban használhatók. Ettől nem válnak 
automatikusan a host vagy az internet által is feloldható nevekké. A közös konténerhálózaton 
belüli eléréshez nem szükséges minden szolgáltatás portját a hoston publikálni. [1]
A stabil név mögött változhat a cím
Egy újraindított vagy lecserélt szolgáltatás más címet kaphat. A név stabilitása és a kliens 
újrafeloldási viselkedése két külön tulajdonság. A kliens feloldhat minden új kapcsolat előtt, 
gyorsítótárazhat, vagy konfigurációbetöltéskor rögzítheti a címet. Egy hosszú ideig nyitott 
kapcsolat szintén tovább használhatja a korábbi célt.
Ezért címváltozás után érdemes megvizsgálni, melyik címet használja ténylegesen a kliens, és 
mikor frissíti azt. Az újratöltés szükségessége a konkrét szoftvertől és beállítástól függ; nem 
általános szabály, hogy minden névhasználó alkalmazást újra kell indítani.
Hálózatok • Proxy • TLS • Bizonyíték 9

### Jegyzet – 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
3. TCP és HTTP: más réteg, más állítás
A TCP kapcsolatot és rendezett bájtfolyamot biztosít. A HTTP meghatározza a kérés és válasz 
jelentését: a metódust, a célzott erőforrást, a fejléceket, a státuszt és az esetleges törzset. Egy 
sikeres TCP-kapcsolat nem bizonyítja, hogy a szerver megérti a HTTP-kérést vagy helyes 
választ ad.
A HTTP/1.1 és a HTTP/2 TCP-re épül, HTTPS esetén TLS-védelemmel. A HTTP/3 QUIC-ot 
használ. Ezért a TCP-alapú diagnosztikai modellt nem lehet minden HTTP-verzióra változtatás
nélkül alkalmazni. [2]
A hibajel alapján válassz következő próbát
Jelenség Lehetséges értelmezés Hasznos következő kérdés
Névfeloldási hiba A kliens nem kapott használható címet. Milyen feloldót és milyen nevet használ?
Connection refused A kapcsolatot visszautasították; gyakran nincs listener. Helyes a cím, a port és a figyelési cím?
Timeout A megadott időn belül nem fejeződött be egy lépés. Kapcsolódáskor vagy válaszra várva járt le az idő?
HTTP 404 A válaszadó nem találja vagy nem fedi fel az erőforrást. Melyik komponens kapott milyen útvonalat?
HTTP 502 A gateway érvénytelen választ kapott a belső kiszolgálótól. Mit mutat a gateway hibája és upstream- naplója?
HTTP 504 A gateway nem kapott időben upstream-választ. Miért késett a belső művelet?
Egy HTTP-státusz önmagában nem nevezi meg a hibás konfigurációs sort. A 404 származhat a 
közvetítőtől vagy az alkalmazástól, az 502 mögött pedig többféle kommunikációs probléma 
állhat. A státuszt a naplókkal és a célzott próbákkal együtt értelmezzük. [3]
A parancs sikere és a művelet sikere
Egy HTTP-kliens sikeresen letölthet egy hibaválaszt. A curl alapértelmezett viselkedése 
mellett egy HTTP 404 nem feltétlenül jelent nem nulla kilépési kódot. Az automatizálásnak 
ezért a szállítás eredményét, a HTTP-státuszt és a várt tartalmat is a feladatnak megfelelően 
kell ellenőriznie. A --fail segíthet a HTTP-hibák jelzésében, de a helyes üzleti tartalmat nem 
ellenőrzi helyettünk. [4]
Hálózatok • Proxy • TLS • Bizonyíték 10

### Jegyzet – 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
4. A reverse proxy és az útvonalak
A reverse proxy a szolgáltatás felőli közvetítő. Fogadja a kliens kérését, kiválasztja a belső 
kiszolgálót, és szükség szerint továbbítja a kérést. Kezelhet TLS-t, fejléceket, útvonalakat vagy 
több kiszolgáló közötti elosztást. Nem szükségszerű, hogy minden kéréshez új belső 
kapcsolatot nyisson: meglévő kapcsolatokat is újrahasznosíthat.
A forward proxy ezzel szemben a kliens kimenő forgalmát közvetíti. A két szerepet a 
forgalom célja és a rendszer felépítése különíti el. Egy diagnosztikai kérésnél ezért azt is 
tudnunk kell, használ-e a kliens környezeti proxybeállítást.
Külső és belső útvonal
A kliens által ismert útvonal eltérhet attól, amit a belső alkalmazás vár. A közvetítő 
megőrizheti az útvonalat, eltávolíthat egy előtagot vagy más előtaggal helyettesítheti. A helyes
szabályt a külső felület és az alkalmazás útvonalainak összhangja határozza meg.
Az alábbi két Nginx-részlet ugyanahhoz a kiszolgálóhoz továbbít. A backend egy külön 
definiált upstream neve; a részletek szemléltető példák, nem teljes konfigurációk.
NGINX · MAGYARÁZÓ RÉSZLET
location /service/ {
    proxy_pass http://backend;
}
Ebben az egyszerű, átírás nélküli prefix-location esetben a /service/items kérés útvonala 
változatlanul jut tovább. A következő változat viszont URI-részt is megad a proxy_pass 
céljában:
NGINX · MAGYARÁZÓ RÉSZLET
location /service/ {
    proxy_pass http://backend/;
}
Itt a záró / az illesztett /service/ előtag helyére kerül: a belső kérés /items lesz. Mindkét 
változat lehet helyes; az dönti el, milyen útvonalat vár a belső alkalmazás. Változók, reguláris 
locationök vagy külön átírások esetén további szabályokat kell figyelembe venni. [5]
A helyes cím és port mellett is érkezhet a kérés rossz alkalmazási útvonalra.
Hálózatok • Proxy • TLS • Bizonyíték 11

### Jegyzet – 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
5. Fejlécek, kérésazonosító és naplók
A fejlécek kísérő információt adnak a kérésről vagy válaszról. A közvetítők egy részüket 
továbbítják, másokat átírnak vagy hozzáadnak. Egy több komponensen áthaladó kérésnél 
ezért nem feltételezhetjük, hogy minden réteg ugyanazokat a fejléceket látja.
A kérésazonosító segít összerendelni ugyanazon hívás megfigyeléseit. Létrehozhatja a kliens, 
a belépési pont vagy egy szolgáltatás. A rendszernek szabályoznia kell, melyik bejövő 
azonosítót fogadja el, mikor készít újat, és hogyan továbbítja azt. A döntés a bizalmi határtól 
és a megfigyelési igényektől függ.
Mit érdemes összekapcsolni?
A kliens által látott státuszt, a közvetítő által választott upstreamet és a belső szolgáltatás által 
feldolgozott útvonalat együtt érdemes vizsgálni. Az azonosító mellett az időpont, metódus és 
komponens neve is segít. Az időbélyeg önmagában könnyen félrevezethet párhuzamos 
kérések esetén.
A korreláció nem felhasználói hitelesítés. Egy fejlécbe írt azonosító nem bizonyítja a hívó 
személyét vagy jogosultságát. Egyetlen közös azonosító pedig nem feltétlenül ad teljes 
elosztott nyomkövetést: az összetett hívásfákhoz a részlépések és kapcsolataik rögzítése is 
szükséges lehet.
Hálózatok • Proxy • TLS • Bizonyíték 12

### Jegyzet – 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
6. Összehasonlító próbákból diagnózis
A „nem érhető el” tünetet pontos kérdéssé alakítjuk: melyik kliens, milyen cél, milyen 
protokoll és milyen elvárás mellett hibázik? Ezután olyan próbákat választunk, amelyek 
különválasztják a lehetséges okokat.
Ha a teljes kérésút hibás, de egy belső részút működik, a különbség szűkíti a vizsgálandó 
szakaszt. Nem bizonyítja automatikusan, hogy a közvetítő program hibás. Eltérhet az útvonal,
a fejléc, a protokoll, a hitelesítés vagy a mérés időpontja is. Ezeket a különbségeket tudatosan 
kell összevetni.
Példa a következtetés határára
Tegyük fel, hogy egy alkalmazás közvetlen kérése 200-at ad, a közvetítőn át érkező kérés 
pedig 404-et. Ez indokolja az útvonal és a válaszadó komponens vizsgálatát. Ha a napló 
bizonyítja, hogy az alkalmazás váratlan előtaggal kapta a kérést, és a konfiguráció 
megmagyarázza ezt az előtagot, már konkrét okot azonosítottunk. A két státuszkód 
önmagában még nem lett volna elegendő.
Ha ehelyett a közvetítő kapcsolatmegtagadást naplóz, a célcím, port és listener ellenőrzése 
indokolt. A timeout növelése nem hoz létre hiányzó listenert, és egy új hostport publikálása 
sem javít automatikusan egy hibás belső címet.
Egy próba, egy kérdés
A vizsgálat legyen véges idejű, a cél és a futtatás helye legyen ismert. Az elvárt hibát is 
eredményként rögzítjük. Több beállítás egyidejű átírása megnehezíti annak megállapítását, 
melyik változtatás számított.
Hipotézis  › Elkülönítő próba  › Indokolt következtetés
A parancsot a kérdéshez választjuk, a következtetést az eredményhez igazítjuk.
Hálózatok • Proxy • TLS • Bizonyíték 13

### Jegyzet – 14. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
7. Mikor igazolt a javítás?
A javítás az azonosított okot szünteti meg. A módosítás után meg kell ismételni az eredetileg 
hibás műveletet, ugyanazzal a sikerfeltétellel. Ha közben elhagyjuk a tartalomellenőrzést 
vagy másik belépési pontra váltunk, más állítást bizonyítunk.
A konfiguráció szintaktikai érvényessége szükséges lehet, de önmagában nem igazolja a 
működést. Egy hibás célcím vagy útvonal szintaktikailag teljesen szabályos lehet. A 
konfiguráció ellenőrzése után ezért tényleges kérés is kell.
Jó–hibás–helyreállított
Oktatási és tesztkörnyezetben a kontrollált hiba segít ellenőrizni magát a próbát: a jó 
állapotban sikerülnie kell, az ismert hibában jeleznie kell, a helyreállítás után ismét 
sikerülnie kell. Valós incidensben nem feltétlenül áll rendelkezésre előzetes jó mérés, ezért 
különösen fontos a változtatás és az utólagos bizonyíték pontos rögzítése.
A szükséges további ellenőrzéseket a módosítás hatása alapján választjuk. Egy 
útvonaljavításnál például más érintett útvonalak viselkedését is érdemes ellenőrizni. A cél 
nem minél több parancs futtatása, hanem a javítás és az érintett működés megfelelő 
igazolása.
Hálózatok • Proxy • TLS • Bizonyíték 14

### Jegyzet – 15. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
8. TLS: titkosság, sértetlenség és 
szerverazonosság
A TLS a kapcsolatot védi. Titkosságot biztosít az átvitt adatoknak, érzékelhetővé teszi a 
jogosulatlan módosítást, és megfelelő ellenőrzés mellett lehetővé teszi a szerver hitelesítését. 
A titkosított adatátvitel és a megbízhatóan ellenőrzött szerverazonosság összetartozó, de 
külön értelmezendő tulajdonságok.
A védelem az adott TLS-kapcsolatra vonatkozik. Ha egy közvetítő lezárja a TLS-t, a következő 
belső kapcsolat biztonságát külön kell megvizsgálni. A külső HTTPS-cím önmagában nem 
bizonyítja, hogy minden további belső szakasz is titkosított.
A tanúsítvány ellenőrzése
A kliensnek több feltételt kell értékelnie. A tanúsítványlánc vezet-e elfogadott bizalmi 
alaphoz? A tanúsítvány megfelel-e a kért szervernévnek? Érvényes-e az adott időpontban? 
Ezek fontos alapfeltételek; a teljes ellenőrzési szabályrendszer a kliens és a környezet 
beállításaitól is függ. [6]
Feltétel Mit nem helyettesít?
Megbízható lánc Nem igazolja, hogy a tanúsítvány a kért névre szól.
Név egyezése Nem teszi megbízhatóvá az ismeretlen kibocsátót.
Megfelelő érvényességi idő Nem igazolja önmagában a láncot vagy a nevet.
A helyi vagy szervezeti CA is lehet megfelelő bizalmi alap, ha a kliens tudatosan és helyesen 
bízik benne. Attól, hogy egy tanúsítvány saját környezetben készült, még nem lesz 
automatikusan minden kliens számára elfogadott.
Hálózatok • Proxy • TLS • Bizonyíték 15

### Jegyzet – 16. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
9. Névfeloldás, SNI és névellenőrzés
HTTPS esetén a név három külön szerepben is megjelenik. A névfeloldás azt segít eldönteni, 
melyik címhez kapcsolódjon a kliens. Az SNI a TLS-kapcsolat felépítésekor jelzi a kért 
szervernevet, így a kiszolgáló többek között megfelelő tanúsítványt választhat. A 
névellenőrzés azt vizsgálja, megfelel-e a bemutatott tanúsítvány a kliens által kért 
azonosságnak. [7]
Az SNI elküldése tehát nem azonos a név ellenőrzésével. A célcím megválasztása sem 
bizonyítja a szerver azonosságát. Ezek a lépések együtt teszik lehetővé a megfelelő cél elérését
és ellenőrzését.
Célzott HTTPS-próba
A curl --resolve kapcsolója egy adott név–port párhoz konkrét címet rendelhet az adott 
kéréshez. Az URL-ben szereplő név megmarad, ezért a kérés úgy vizsgálható egy választott 
címen, hogy a névellenőrzés továbbra is az eredeti névre vonatkozik. A --cacert az 
ellenőrzéshez használható CA-fájlt adja meg. Ez célzott vizsgálat, nem a nyilvános DNS 
működésének igazolása. [4]
A -k kikapcsolja a szervertanúsítvány szokásos ellenőrzését. Ha ettől választ kapunk, az 
segíthet elkülöníteni a hitelesítési problémát az elérhetőségtől, de nem bizonyít helyes 
szerverazonosságot. A javítást újra bekapcsolt ellenőrzéssel kell igazolni. [6]
Hálózatok • Proxy • TLS • Bizonyíték 16

### Jegyzet – 17. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
10. Bizonyíték és AI-val támogatott 
hibakeresés
Az AI segíthet hipotéziseket alkotni, konfigurációkat értelmezni és célzott próbákat 
választani. A javaslatot azonban a tényleges környezetben megfigyelt eredmény támasztja 
alá. Egy magabiztos magyarázat nem pótolja a mérést.
Hasznos kérés az AI felé: nevezze meg a feltételezett okot, a megkülönböztető próbát és azt, 
milyen eredmény cáfolná a hipotézist. Ezzel ellenőrizhetővé válik az érvelés. A javítás előtt 
azt is tisztázni kell, melyik fájlt vagy erőforrást érinti a javaslat.
Rövid, mégis értékelhető jelentés
Egy jó jelentés összeköti a tünetet, a mérés helyét, a megfigyelést és a következtetést. 
Tartalmazza az indokolt módosítást és az ismételt próba eredményét. Nem szükséges teljes 
parancstörténetet mellékelni: a lényeg a döntést alátámasztó bizonyíték.
Elem Példa megfogalmazás
Tünet A külső kérés 404-et kapott.
Elkülönítő megfigyelés A belső kiszolgáló várt útvonala közvetlenül sikeres volt.
Ok bizonyítéka A napló és az átírási szabály eltérő továbbított útvonalat mutatott.
Javítás ellenőrzése Az eredeti külső kérés a módosítás után a várt választ adta.
Ugyanez az elv automatizált ellenőrzésben is használható. A CI eredménye pontosan azokat 
az állításokat támasztja alá, amelyeket a futtatott próbák a megadott környezetben 
megvizsgáltak.
Hálózatok • Proxy • TLS • Bizonyíték 17

### Jegyzet – 18. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
11. Önellőrző kérdések
Először saját szavaiddal válaszolj, majd olvasd el a válaszvázlatot.
1. Miért nem bizonyít alkalmazási sikert egy sikeres névfeloldás?
2. Miért jelenthet mást a localhost két konténerben, és mikor lehet közös?
3. Megváltozik-e a konténerben figyelő port attól, hogy más hostportot publikálunk?
4. Miért lehet 404 a proxyn át küldött kérés, miközben a közvetlen kérés sikeres?
5. Mindig szükséges-e a záró / a proxy_pass céljában?
6. Mit kell tudnunk egy healthy jel értelmezéséhez?
7. Miért nem hitelesít felhasználót a kérésazonosító?
8. Mit bizonyít és mit nem bizonyít egy sikeres HTTPS-kérés -k használatával?
9. Mivel igazoljuk, hogy a módosítás valóban javítás volt?
Válaszvázlatok
1. A feloldás címet ad; a listener, a kapcsolat és az alkalmazási viselkedés külön vizsgálandó.
2. Külön hálózati névterekben más a helyi loopback. Megosztott névtérben a konténerek 
ugyanazt a hálózati nézőpontot használhatják.
3. Nem. A hostoldali belépési port és a belső listener külön beállítás.
4. Eltérhet a továbbított útvonal vagy más kérésjellemző. A konkrét okot a napló és a 
konfiguráció alapján igazoljuk.
5. Nem. A bemutatott egyszerű Nginx-esetben a záró / előtagcserét eredményez; a helyes 
választást a belső alkalmazás elvárt útvonala dönti el.
6. A próba futtatási helyét, tartalmát és azt, milyen függőségeket érint.
7. Korrelációs adat, amelynek megléte önmagában nem bizonyít személyazonosságot vagy 
jogosultságot.
8. A megfigyelt válasz eljutott a klienshez, de a szerver tanúsítványának ellenőrzését 
kihagytuk. Ez nem igazolja a kért szerver azonosságát.
9. Az eredetileg hibás műveletet azonos sikerfeltétellel megismételjük, és a változtatás 
hatásának megfelelő további próbákat is elvégezzük.
Hálózatok • Proxy • TLS • Bizonyíték 18

### Jegyzet – 19. oldal

FELHŐ ÉS DEVOPS ALAPOK 03 / HALLGATÓI JEGYZET
12. Fogalmi kapaszkodók és források
Fogalom Rövid emlékeztető
Hálózati névtér Interfészeket, címeket és útvonalakat elkülönítő környezet.
Listener Kapcsolatokat fogadó, helyi címhez és porthoz kötött socket.
Upstream A közvetítő által megkeresett kiszolgáló.
Útvonalátírás A kérés alkalmazási útvonalának szabályozott módosítása.
Kéréskorreláció Ugyanazon kérés megfigyeléseinek összerendelése.
Bizalmi alap A tanúsítvány ellenőrzésénél elfogadott kiindulópont.
Negatív kontroll Olyan ismert hibás feltétel, amelyet az ellenőrzésnek jeleznie kell.
További gyakorlás
Az órai futtatási lépéseket és az AI-promptokat a külön bemutatási útmutató tartalmazza. A 
gyakorlati példák az itt megismert elveket szemléltetik; a jegyzet megértéséhez nem 
szükséges egy konkrét projekt elindítása.
Hivatalos háttérolvasmányok
[1] Docker: hálózati működés és konténerek
[2] RFC 9114: HTTP/3
[3] RFC 9110: HTTP-szemantika
[4] curl: parancssori kapcsolók
[5] Nginx: proxy_pass és útvonalkezelés
[6] curl: szervertanúsítványok ellenőrzése
[7] RFC 6066: TLS-kiterjesztések és SNI
Hálózatok • Proxy • TLS • Bizonyíték 19


---

## Prezentáció – teljes szöveg

### Prezentáció – 1. oldal



### Prezentáció – 2. oldal



### Prezentáció – 3. oldal



### Prezentáció – 4. oldal



### Prezentáció – 5. oldal



### Prezentáció – 6. oldal



### Prezentáció – 7. oldal



### Prezentáció – 8. oldal



### Prezentáció – 9. oldal



### Prezentáció – 10. oldal



### Prezentáció – 11. oldal



### Prezentáció – 12. oldal



### Prezentáció – 13. oldal



### Prezentáció – 14. oldal



### Prezentáció – 15. oldal



### Prezentáció – 16. oldal



### Prezentáció – 17. oldal



### Prezentáció – 18. oldal



### Prezentáció – 19. oldal



### Prezentáció – 20. oldal



### Prezentáció – 21. oldal



### Prezentáció – 22. oldal



### Prezentáció – 23. oldal


