# 8. gyakorlat – IaC, Felhő alapok

> Ez a fájl az adott gyakorlat jegyzetének és prezentációjának összevont, géppel olvasható változata. A teljes tananyag közvetlenül ebből a Markdown-fájlból olvasható; az eredeti PDF-ek a `..` könyvtárban maradnak hivatkozási alapként.

## Források

- Jegyzet: [`8. gyakorlat - IaC, Felhő alapok - jegyzet.pdf`](../8. gyakorlat - IaC, Felhő alapok - jegyzet.pdf)
- Prezentáció: [`8. gyakorlat - IaC, Felhő alapok - prezentáció.pdf`](../8. gyakorlat - IaC, Felhő alapok - prezentáció.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet – 1. oldal

FELHŐ ÉS DEVOPS ALAPOK
09 / SYLLABUS
Indokolt döntés.
Követhető változás.
Ellenőrzött működés.
Felhő és infrastruktúra mint kód
Felhős képességek, felelősségek és működési döntések; az OpenTofu módszere és 
eszköztára a deklarációtól a terven át a bizonyított eredményig. Részletes 
magyarázatok, értelmezett parancsok és önellenőrző kérdések az önálló 
tanuláshoz.
Követelmény  › Terv  › Bizonyíték
Azonosított célpont • Értelmezett hatás • Ellenőrzött működés
Részletes hallgatói olvasmány
A 9. gyakorlat 28 diás, v2 elméleti prezentációjához
2026. őszi félév • 2026. szeptember 23.
2026 ŐSZ  •  9. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ

### Jegyzet – 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
09. gyakorlat – Felhő és infrastruktúra mint 
kód
A szolgáltatási döntéstől az ellenőrzött változtatásig
Egy felhőben működő rendszerhez kétféle tudásra van szükség. El kell tudnunk dönteni, 
milyen képességekre, felelősségi határokra és működési feltételekre építsünk. Ezután 
követhető módon kell létrehoznunk és módosítanunk a választott infrastruktúrát. A jó 
konfiguráció akkor ér valamit, ha a megfelelő környezetben a kívánt szolgáltatási 
viselkedéshez vezet.
Ez a jegyzet a 9. gyakorlat 28 diás, v2 elméleti prezentációjának részletes párja. Önálló 
olvasásra készült: a fogalmak mögötti okokat, a döntések következményeit és az eszközök 
korlátait is elmagyarázza. Az általános példák megértéséhez nem kell ismerni egy konkrét 
órai alkalmazást.
Követelmény  › Változtatás  › Bizonyíték
A célpont, a terv és a működési próba együtt teszi értelmezhetővé az eredményt.
Olvasási útvonal
Prezentáció Kapcsolódó fejezetek
1–5. dia: képességek, 
követelmények, felelősség 1–4. fejezet
6–9. dia: elhelyezés, hálózat, 
IAM, költség 5–8. fejezet
10–15. dia: módszer, eszközök, 
deklaráció, state, ellenőrzések 9–13. fejezet
16–19. dia: plan, hatás és 
címváltozás 14–16. fejezet
20–24. dia: célkörnyezet, 
függőségek, állapotvédelem, 
drift
17–20. fejezet
25–28. dia: végrehajtás, hiba, 
AI, működési bizonyíték 21–23. fejezet
A 24. fejezet kérdésekkel és magyarázott válaszokkal segít az önellenőrzésben; a 25. 
fogalomtárat és hivatalos forrásokat ad. A parancsrészletek egy-egy fogalmat szemléltetnek, 
nem alkotnak közösen végrehajtandó telepítőszkriptet. Az OpenTofu-példák saját, azonosított 
munkakönyvtárat feltételeznek; a helyi nyelvi példák nem hoznak létre felhős szolgáltatást.
Cloud • OpenTofu • Plan • State • Bizonyíték 2

### Jegyzet – 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
1. Mit oldunk meg a felhővel és az IaC-val?
Képzeljünk el egy szolgáltatást, amely nappal sok kérést kap, éjszaka viszont alig használják. 
Adatokat tárol, jogosultságot ellenőriz, és a felhasználók számára egy ismert címen érhető el. 
Elsőre úgy tűnhet, a feladat egy megfelelő méretű gép kiválasztása. Valójában azt is el kell 
dönteni, hol maradnak meg az adatok, mi történik egy gép kiesésekor, ki végezhet módosítást,
és miből vesszük észre a hibás működést.
A felhő programozható módon elérhető infrastruktúra- és szolgáltatási képességeket ad. A 
kapacitás igénylése, a hálózati kapcsolat vagy a hozzáférés beállítása API-n keresztül is 
történhet. Ettől a rendszer még nem lesz automatikusan jó. Egy hibás hálózati szabály 
gyorsan és következetesen is létrehozható; egy felesleges erőforrás pedig akkor is fogyaszthat,
ha senki nem használja.
Az Infrastructure as Code, röviden IaC, az infrastruktúra leírását és változtatását kezeli 
kódként. A leírás verziózható, összehasonlítható és felülvizsgálható. A változtatás indoka a 
forrás történetéhez kapcsolható. Új környezet kialakításakor kevésbé kell emlékezetből 
újraalkotni a korábbi kézi lépéseket.
Az ismételhetőség feltételei
Az „ugyanaz a kód” önmagában nem azonos az „ugyanaz az eredmény” állítással. Számít a 
bemeneti érték, az eszköz és a provider verziója, a felhős fiók, a régió, a jogosultság és a már 
létező állapot. Ha ezek közül valamelyik megváltozik, ugyanaz a forrás más műveletekhez 
vezethet.
Ezért az ismételhető munka nem egyetlen fájl megőrzését jelenti. A releváns körülményeket 
és a változtatás eredményét is azonosíthatóvá kell tenni. A cél nem az, hogy minden 
környezet minden részlete azonos legyen, hanem hogy az eltérések szándékosak és 
magyarázhatók legyenek.
A tananyag központi kérdése így hangzik: melyik állítást milyen bizonyíték támasztja alá? 
A Git-diff megmutatja a forrás változását. A plan a tervezett műveleteket. Az API-lekérdezés a 
megfigyelt erőforrást. A felhasználói próba a szolgáltatás viselkedését. Ezek együtt adnak 
megbízható képet.
Cloud • OpenTofu • Plan • State • Bizonyíték 3

### Jegyzet – 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
2. Először képességet választunk
A terméknevek gyorsan változhatnak, de az alapvető architekturális kérdések tartósabbak. 
Hol fut a program? Hogyan jut el hozzá a kérés? Hol marad meg az adat? Ki mit tehet? Mely 
feladatokat végzi a csapat, és melyeket vállalja át egy szolgáltató?
Képesség Milyen kérdésre válaszol? Tipikus döntés
Compute Hol és milyen feltételekkel fut a kód? Virtuális gép, konténeres futtatás, feladatalapú végrehajtás.
Network
Milyen útvonalon és 
szabályokkal kapcsolódnak az 
összetevők?
Nyilvános belépés, privát kapcsolatok, 
útvonalak és szűrés.
Storage Milyen adatot, meddig és hogyan őrzünk? Objektum-, blokk- vagy fájltárolás; tartóssági és hozzáférési igény.
IAM Mely szereplő milyen műveletre jogosult? Emberi és gépi identitások, szerepkörök, szűkített hozzáférés.
Managed szolgáltatás Mely üzemeltetési feladatot vállalják át? Kezelt adatbázis, üzenetkezelés vagy más platformképesség.
Egy feltöltött kép tárolása például nem ugyanazt a modellt kívánja, mint egy virtuális gép 
rendszerlemeze. Mindkettő tárolás, de eltérhet az elérés módja, a műveletek jelentése és a 
teljesítmény jellege. A választásnál azt vizsgáljuk, hogyan használja az adatot az alkalmazás.
A managed kategória több más képességgel átfed. Egy kezelt adatbázis számítási, tárolási és 
hálózati összetevőkre épül, miközben egyes üzemeltetési feladatokat a szolgáltató végez. Nem 
egy hatodik, minden mástól független hardverrétegről van szó.
Mit jelent a providerfüggetlen gondolkodás?
A követelmény megfogalmazása lehet szolgáltatófüggetlen: „a program csak olvashassa a neki
kijelölt objektumokat”, vagy „egy helyszín kiesése ne állítsa le az összes kiszolgálót”. A 
megvalósítás szintaxisa, elérhető garanciája és korlátja viszont szolgáltatófüggő.
Két hasonló nevű szolgáltatás nem feltétlenül cserélhető fel pusztán névátírással. Eltérhet az 
identitáskezelés, a hálózati integráció, a mentés és az árképzés. A képességalapú gondolkodás 
az összehasonlítást teszi tisztábbá; nem tünteti el a különbségeket.
Hasznos rövid leírás egy architektúrához: „nyilvános belépési pont mögött futó alkalmazás, 
korlátozottan elérhető adattárral és külön telepítési identitással”. Ebből már kérdések 
vezethetők le, mielőtt konkrét szolgáltatásneveket választanánk.
Cloud • OpenTofu • Plan • State • Bizonyíték 4

### Jegyzet – 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
3. A követelményből legyen indokolt döntés
Egy technológiai választás akkor vizsgálható, ha meg tudjuk mondani, milyen problémára 
válaszol. A „legyen skálázható” túl tág. Pontosabb, ha megnevezzük a terhelés jellegét, a 
várható növekedést, az elfogadható válaszidőt és a szolgáltatás viselkedését túlterheléskor.
Az állapotosság különösen fontos. Egy kérés feldolgozása után eldobható munkafolyamat 
másképp helyezhető át, mint egy tartós adatokat őrző komponens. Az alkalmazáspéldány 
újraindítása gyakran egyszerűbb, mint az adatvesztés és a konzisztencia következményeinek 
kezelése.
A helyreállítás két külön kérdése az elfogadható kiesési idő és az elfogadható adatvesztés. 
Előbbit gyakran RTO-val, utóbbit RPO-val írják le. Ha a rendszer gyorsan elindul, de a tegnapi 
adatokkal, a rövid helyreállítási idő még nem jelenti az adatvesztési elvárás teljesülését.
Egy döntés rövid indoklása
Tegyük fel, hogy egy szolgáltatás kis csapattal, folyamatosan működik, és tartós adatot kezel. 
A csapatnak kevés ideje van adatbázis-frissítésekre, de szüksége van rendszeres mentésre és 
kipróbálható visszaállításra. Egy kezelt adatbázis indokolható választás lehet. Az indok 
azonban nem az, hogy „managed, tehát jobb”, hanem az átvállalt feladat és a csapat 
kapacitásának kapcsolata.
A döntésben azt is rögzíteni kell, milyen kompromisszumot vállalunk: korlátozott 
rendszerszintű hozzáférést, meghatározott verzióválasztékot vagy egy szolgáltatói működési 
modellhez való kötődést. A feltételek később megváltozhatnak; az indoklás segít eldönteni, 
mikor kell újragondolni a választást.
Döntési szempont Pontosító kérdés
Terhelés Folyamatos vagy időszakos? Mi történik a csúcsok idején?
Adat Pótolható-e? Milyen gyakran változik? Ki férhet hozzá?
Helyreállítás Mennyi kiesés és adatvesztés fogadható el?
Csapat Mit tudunk rendszeresen frissíteni, megfigyelni és helyreállítani?
Korlát Mely kapacitás-, földrajzi vagy integrációs feltétel adott?
A jó döntési dokumentum rövid is lehet. Tartalmazza a követelményt, a választott megoldást, 
az elutasított lehetőségek lényeges hátrányát és az újraértékelés feltételét. Így a későbbi 
változtatás nem találgatással indul.
Cloud • OpenTofu • Plan • State • Bizonyíték 5

### Jegyzet – 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
4. Megosztott felelősség és managed 
működés
A szolgáltatási modell azt is meghatározza, mely rétegeket kezeli a szolgáltató. IaaS esetén 
tipikusan mi kezeljük a vendég operációs rendszert és az alkalmazást. PaaS esetén több 
platformfeladatot vesznek át. SaaS-nál kész alkalmazási képességet használunk. A pontos 
határ szolgáltatásonként eltérhet; a kategórianév eligazít, de a konkrét feltételeket külön meg 
kell nézni.
A saját adatokhoz adott hozzáférés, a felhasználók kezelése és a beállítások helyessége a 
szolgáltatási modelltől függetlenül figyelmet igényel. Ha egy megosztott dokumentumot túl 
széles körben teszünk elérhetővé, a szolgáltató stabil infrastruktúrája nem javítja ki 
automatikusan a döntést. A Microsoft felelősségi összefoglalója ezt a szolgáltatási modellek 
összevetésével mutatja be. [1]
Mit veszünk át a szolgáltatótól, és mit tartunk meg?
A managed megoldás időt szabadíthat fel frissítésből, infrastruktúra-karbantartásból és egyes
rendelkezésre állási feladatokból. Megmaradhat viszont a séma, a lekérdezések, a jogosultság,
az adatmegőrzés és a visszaállítási követelmények felelőssége. A mentési funkció 
bekapcsolása és a használható helyreállítás két külön mérföldkő.
Saját üzemeltetésnél nagyobb beavatkozási lehetőségünk lehet, de több feladat kerül a 
csapathoz. Egy frissítés megtervezése, tesztelése és hibás kimenetelének kezelése munkaidőt 
és tudást igényel. Ezt akkor is fizetjük, ha nem jelenik meg külön tételként a felhős számlán.
Nem helyes általánosan kijelenteni, hogy a managed mindig olcsóbb, gyorsabb vagy 
biztonságosabb. Egy szűk szolgáltatási korlát sok kerülő megoldást kényszeríthet ki; egy 
rosszul karbantartott saját telepítés pedig aránytalan üzemeltetési kockázatot jelenthet. A 
megoldást a követelményekhez és a tényleges csapathoz kell illeszteni.
A szolgáltatói garancia, a saját konfiguráció és a felhasználó számára tapasztalt működés három 
külön nézőpont. Mindegyikhez megfelelő bizonyíték tartozik.
Egy szolgáltatási vállalás értékelésekor a mérés tárgyát is nézzük meg. Egyetlen komponens 
elérhetősége nem automatikusan azonos a több függőségen átvezető teljes felhasználói út 
rendelkezésre állásával.
Cloud • OpenTofu • Plan • State • Bizonyíték 6

### Jegyzet – 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
5. Régió, zóna és a közös hibák
A fizikai elhelyezés azért érdekes, mert meghatározza, mely összetevők eshetnek ki együtt. Ha
három alkalmazáspéldány ugyanazon hibahatáron belül fut, egy közös esemény mindhármat 
érintheti. A példányszám növelése így nem feltétlenül ad arányos ellenálló képességet.
A régió általában egy földrajzi térséghez kapcsolódó szolgáltatói elhelyezés. Az availability 
zone a régión belüli elkülönített infrastruktúrát jelölhet. A pontos definíciót és az egyes 
szolgáltatások zónakezelését ellenőrizni kell. Az AWS például régiók és több elkülönített zóna 
kapcsolatával írja le a felépítését. [2]
A több zóna még nem teljes megoldás
Ha az alkalmazás két zónában fut, de egyetlen adattárra támaszkodik, az adattár továbbra is 
közös függőség. Ha a tartalék példány létezik, de a forgalom nem kerül át hozzá, a felhasználó
kiesést érzékelhet. Ha az adatmásolat késik, a gyors átállás adatkonzisztencia-kérdést hozhat 
elő.
A hibahatár tervezése ezért legalább három dolgot köt össze: az elhelyezést, az adatok 
viselkedését és az átállás módját. Meg kell határozni, milyen jel alapján tekintünk egy 
példányt alkalmatlannak, hogyan választunk másikat, és mi történik a már folyamatban lévő 
kérésekkel.
A távolság késleltetést és adatforgalmat is jelenthet. Egy több régiós rendszer megtervezése 
nem pusztán a példányok szétszórása egy térképen. A kommunikáció és a helyreállítási 
modell az alkalmazás működésére is hat.
Hasznos ellenőrző kérdés: melyik egyetlen esemény tudná egyszerre leállítani az összes 
szükséges útvonalat? A válasz nem mindig egy gép. Lehet közös hálózati elem, 
identitásszolgáltatás, adatbázis vagy hibásan terített konfiguráció. A redundancia csak akkor 
segít, ha a másolatokat nem ugyanaz a hiba teszi használhatatlanná.
Cloud • OpenTofu • Plan • State • Bizonyíték 7

### Jegyzet – 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
6. Hálózat: az engedélyezett útvonalat 
tervezzük
A hálózatot a kérés útjából érdemes megérteni. Egy kliens név alapján címet keres, 
kapcsolatot létesít a belépési ponttal, majd a kérés eljut az alkalmazáshoz és szükség esetén az
adattárhoz. Minden szakasznak van címzési, útvonalválasztási és hozzáférési feltétele.
A nyilvános belépési pont nem követeli meg, hogy minden belső összetevő nyilvános legyen. 
Az adattár elérhetőségét célszerű a valóban szükséges szereplőkre szűkíteni. Ettől még az 
alkalmazásszintű hitelesítés és engedélyezés feladata megmarad. A privát cím nem igazolja, 
hogy az összes elérő fél jogosult az összes adatra.
Réteg Mire figyelünk? Milyen hibát különít el?
Névfeloldás Mely címet kapja a kliens? Téves vagy hiányzó DNS-bejegyzés.
Útvonal és szűrés Eljuthat-e a forgalom a célhoz? Hibás útvonal, tiltott port, rossz irányú szabály.
TLS Mely végponttal és milyen védelemmel beszélünk? Név- vagy tanúsítványhiba, hibás titkosítási beállítás.
Alkalmazási hozzáférés Mely kérés engedélyezett? Hibás identitás vagy túl széles jogosultság.
Pozitív és negatív próba
A hálózati cél két részből állhat: a szükséges kapcsolat működjön, a tiltott pedig ne működjön. 
Ha csak az alkalmazásból indított sikeres adatbázis-kapcsolatot vizsgáljuk, nem tudjuk meg, 
hogy kívülről is elérhető-e az adattár. A hozzáférési követelményhez mindkét nézőpont 
hozzátartozik.
A megfigyelés helyét mindig nevezzük meg. A kiszolgálón belül sikeres kérés nem bizonyítja a
külső útvonalat. Ugyanígy egy hálózati időtúllépés nem bizonyít hibás jelszót: lehet, hogy a 
hitelesítésig el sem jutottunk.
A szabályokat a szükséges kommunikáció alapján szűkítsük. A „nyissunk ki mindent, hogy 
működjön” eredményezhet zöld tesztet, de közben megsértheti az eredeti követelményt. A 
javítás akkor jó, ha az engedélyezett és az elutasítandó viselkedést együtt rendezi.
Cloud • OpenTofu • Plan • State • Bizonyíték 8

### Jegyzet – 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
7. IAM: identitás, művelet, erőforrás, feltétel
A hitelesítés és az engedélyezés külön kérdés. A hitelesítés azt állapítja meg, kivel beszélünk. 
Az engedélyezés azt dönti el, hogy az azonosított szereplő végrehajthat-e egy műveletet egy 
adott erőforráson. Egy sikeres bejelentkezésből nem következik az összes adminisztrációs jog.
Egy jogosultsági igényt négy elemben fogalmazhatunk meg: ki, mit, min és milyen 
feltétellel? Például egy feldolgozó alkalmazás a neki kijelölt tároló egy részéből olvashasson, 
de ne törölhessen más csapatok adatai közül. A konkrét szabálynyelv eltérő lehet, a kérdések 
viszont általánosan használhatók.
Az alkalmazás és a telepítő eltérő szereplő
A telepítési folyamat erőforrást hozhat létre, az alkalmazásnak viszont lehet, hogy csak 
adatolvasásra van szüksége. Ha ugyanazt a széles adminisztrátori hozzáférést adjuk 
mindkettőnek, egy alkalmazáshiba következménye az infrastruktúrára is kiterjedhet.
A legkisebb szükséges jogosultság nem egyszeri találgatás. Induljunk a feladattól, figyeljük 
meg a tényleges szükségletet, és indokoljuk a bővítést. Egy tiltó hiba után az összes jogosultság
megadása elfedi, hogy valójában mely művelet hiányzott.
A hitelesítő adat életciklusa is számít. Rövid élettartamú, szerepkörhöz kapcsolt hitelesítés sok
helyzetben csökkenti a tartós kulcsok kezelésének terhét. A szolgáltató által támogatott 
lehetőségeket a futtatási környezethez kell illeszteni; az AWS IAM útmutatója az emberi és 
gépi identitásokra is ad elveket. [3]
Az IaC-folyamatnál gyakran külön hozzáférés kell az erőforrás-API-hoz és a state tárolójához. 
Attól, hogy az egyik működik, a másik még hibázhat. A hiba helyének azonosításához 
tudnunk kell, mely komponens milyen hitelesítést használ.
A hozzáférési próba az elvárt és az elutasított műveletet is megvizsgálhatja. A rendszer akkor 
követi a követelményt, ha a szükséges olvasás sikerül, a nem engedélyezett törlés viszont 
megfelelően meghiúsul.
Cloud • OpenTofu • Plan • State • Bizonyíték 9

### Jegyzet – 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
8. Költség: a működési modell 
következménye
A felhős költség nem egyetlen gép ára. Az elszámolás függhet a lefoglalt kapacitástól, a futás 
idejétől, a tárolt adatmennyiségtől, a kérések számától és az adatforgalomtól. A mentések, a 
redundancia és a naplómegőrzés szintén növelhetik a felhasználást. Az árhoz mindig konkrét 
szolgáltatás, régió, használati profil és aktuális díjszabás tartozik.
Ez a jegyzet nem ad rögzített árakat. Az összehasonlítás módszerét tanítja: először nevezzük 
meg a költséget mozgató mennyiségeket, majd a tényleges díjszabás alapján becsüljünk. Egy 
állandóan lefoglalt kapacitás és egy műveletenként elszámolt szolgáltatás összevetése csak 
azonos feltételezett terhelés mellett értelmes.
A teljes költség része a munkaidő
Ha egy saját telepítés olcsóbb infrastruktúrán fut, de rendszeres kézi karbantartást és 
ügyeletet igényel, a különbség egy része a csapat idejében jelenik meg. Fordítva: egy 
kényelmes managed szolgáltatás adatforgalmi vagy műveleti költsége nagy terhelés mellett 
válhat hangsúlyossá. Az AWS költségoptimalizálási kerete is működési és szervezeti 
feladatként kezeli a költségtudatosságot. [4]
A becslést mérésnek kell követnie. Ha a forgalom vagy az adattárolás gyorsabban nő a 
feltételezettnél, az architektúra újragondolása is indokolt lehet. A fogyasztás jelentésének 
önmagában nincs javító hatása; felelőst és felülvizsgálati időpontot kell rendelni hozzá.
Az ideiglenes környezet életciklusának vége szintén tervezési kérdés. A leállított számítási 
erőforrás mellett megmaradhat tároló, mentés, cím vagy más számlázott összetevő. A 
takarításnál az összetartozó elemeket és a megőrzendő adatokat együtt vizsgáljuk.
A költségcsökkentés nem önálló cél minden más szempont fölött. Egy olcsóbb megoldás, 
amely nem teljesíti a helyreállítási vagy rendelkezésre állási követelményt, más feladatot old 
meg. Előbb a szükséges szolgáltatási szintet határozzuk meg, azon belül keressünk gazdaságos
megvalósítást.
Cloud • OpenTofu • Plan • State • Bizonyíték 10

### Jegyzet – 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
9. Az IaC munkamódszere és eszköztára
A követhető infrastruktúra-változtatás a célpont azonosításával kezdődik. Mit szeretnénk 
elérni, melyik környezetben, milyen kiinduló állapotból? Ezután leírjuk a kívánt állapotot, 
tervet készítünk, értékeljük a hatást, végrehajtjuk a jóváhagyott változtatást, majd 
ellenőrizzük a működést.
A sorrend azért fontos, mert minden lépés más bizonytalanságot csökkent. A forrás 
felülvizsgálata még nem mutatja meg a már létező erőforrások összes körülményét. A terv 
részletesebb képet ad, de a végrehajtás közben is történhet hiba. A kész erőforrás sem 
helyettesíti a felhasználó szempontjából végzett próbát.
Eszköz vagy 
komponens Feladata Mire nem elegendő önmagában?
Git és pull request Változás, indok és felülvizsgálat összekapcsolása. Nem bizonyítja a felhő aktuális állapotát.
OpenTofu CLI A deklarációból tervet készít, vezérli a műveleteket. Nem teszteli az alkalmazás minden funkcióját.
Provider
Erőforrástípusok és a 
kapcsolódó API-műveletek 
kezelése.
Nem azonos a state tárolójával.
Backend Az állapot tárolása, képességtől függő együttműködés. Nem helyettesíti az alkalmazásadatok mentését.
jq JSON-adatok célzott feldolgozása. Egy kivonat nem őrzi meg a terv minden részletét.
Felhős CLI és klienspróba Az erőforrás és a szolgáltatás külön megfigyelése. A kiválasztott vizsgálaton túl nem ad teljes garanciát.
Provider és backend
A provider ismeri az adott szolgáltatás erőforrásait és API-ját. Egy erőforrás létrehozásához, 
olvasásához vagy törléséhez ezt a tudást használja az OpenTofu. A backend azt határozza 
meg, hol és hogyan tároljuk a state-et. Külön helyen működhetnek, eltérő jogosultságokat 
igényelhetnek. [5, 6]
A munkafolyamatban a kétféle kapcsolat hibája más tünetet adhat. Elérhetjük a state 
tárolóját, miközben a felhős API tiltja a módosítást. Az ellenkezője is előfordulhat: volna 
infrastruktúra-jogosultság, de a közös állapot nem érhető el.
A Terraform hasonló alapfogalmakat használ. A két eszköz és eltérő kiadásaik azonban nem 
minden részletben felcserélhetők. A futó eszközt, a verzióját és a használt dokumentációt 
kapcsoljuk össze. A jegyzet parancsai OpenTofu-szintaxist használnak.
Cloud • OpenTofu • Plan • State • Bizonyíték 11

### Jegyzet – 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
10. HCL: a deklaráció összefüggő részei
Az OpenTofu konfigurációjában blokkokat, argumentumokat és hivatkozásokat használunk. A
blokk típusa megadja a szerepét, a címkék azonosítanak, az argumentumok pedig értékeket 
adnak. A HCL jól olvasható leírás, de ettől még pontos szintaxisa van: több argumentumot új 
sorba írunk, nem pontosvesszővel fűzünk össze.
A következő teljes, kisméretű nyelvi példa saját main.tf fájlba írható. Beépített terraform_data
erőforrást használ; külső provider letöltése és felhős fiók nélkül szemlélteti a bemenet, az 
erőforrás és a kimenet kapcsolatát.
HCL
variable "replicas" {
  type    = number
  default = 2
}
resource "terraform_data" "settings" {
  input = var.replicas
}
output "replicas" {
  value = terraform_data.settings.output
}
A variable bemenetet definiál, típusmegkötéssel és alapértékkel. A var.replicas erre a 
bemenetre hivatkozik. A resource egy kezelt objektumot ír le; a terraform_data.settings cím 
a típusból és a helyi névből áll. Az output egy értéket tesz elérhetővé a konfiguráció 
használója számára.
A két példányt jelölő szám itt csak adat. Nem jön létre két gép vagy két konténer. Ezt a 
különbséget azért kell hangsúlyozni, mert a változó elnevezése önmagában nem hajt végre 
műveletet. A tényleges hatást az dönti el, mely erőforrás mely argumentumában használjuk.
Hivatkozás és újrahasznosítás
Az erőforrás kimenetére mutató hivatkozás értéket közvetít, és a függőségek felismerését is 
segíti. Ha az érték csak végrehajtáskor válik ismertté, a tervezés idején ezt az eszköz 
ismeretlenként jelenítheti meg. Ettől a konfiguráció még nem feltétlenül hibás.
A module összetartozó deklarációkat fog össze. Saját bemenetei és kimenetei lehetnek, így egy
ismétlődő infrastruktúrarész kezelhető egységgé alakítható. Jó modulhatár az, amelynek 
szerepe, változtatási oka és felelőse érthető. A túl nagy modul nehezen áttekinthető, a túl apró
felosztás pedig felesleges összekötéseket hozhat létre.
A terraform_data erőforrás egy beépített provider része. A helyes megfogalmazás tehát az, 
hogy külön providertelepítés nélkül használható, nem az, hogy provider nélkül működik. 
Alapesetben értéket őriz és erőforrás-életciklust követ; nem helyettesít egy valós felhős 
erőforrástípust. [7]
Cloud • OpenTofu • Plan • State • Bizonyíték 12

### Jegyzet – 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
11. Konfiguráció, state és valóság
A konfiguráció a kívánt állapot leírása. A state a kezelt címek és a hozzájuk tartozó 
objektumok kapcsolatát, valamint ismert adataikat tartja nyilván. A valós rendszer az API-
kon megfigyelhető infrastruktúra. Ez a három nézőpont eltérhet egymástól.
Egy gépet valaki kézzel átméretezhet. A forrás ettől még a korábbi méretet tartalmazza. A 
korábban tárolt state pedig addig őrizhet régebbi megfigyelést, amíg egy újabb olvasás nem 
frissíti az adott információt. A különbség értelmezéséhez mindhárom oldalt látni kell.
Miért nem egyszerű gyorsítótár a state?
Egy konfigurációs cím és egy távoli objektum összekapcsolása lényeges információ. A név 
alapján nem mindig lehet egyértelműen kitalálni, melyik meglévő objektumot kezeltük. Ha a 
nyilvántartás eltűnik, a következő terv a valós helyzet helyett új létrehozási igénnyel 
indulhat, vagy más okból nem tud helyesen továbblépni.
Ez nem jelenti azt, hogy a state az üzleti adat teljes mentése. Egy adatbázis erőforrás-
azonosítója és konfigurációja nem azonos a benne tárolt rendelésekkel. Más helyreállítási 
eljárás kell a nyilvántartás és más az alkalmazásadatok elvesztésére.
A state formátumának kézi szerkesztése könnyen sértheti az összerendeléseket. Előbb a 
támogatott parancsokat és a célzott migrációs lehetőséget vizsgáljuk. Egy állapotművelet előtt 
különösen fontos tudni, mely backend és mely környezet érintett. A state szerepét az 
OpenTofu dokumentációja részletesen elkülöníti a kívánt állapot leírásától. [8]
A következő olvasó parancsok az inicializált munkakönyvtár kiválasztott állapotára 
vonatkoznak:
TERMINÁL · BASH
tofu state list
tofu state show terraform_data.settings
Az első a kezelt címek felismerését segíti, a második egy adott bejegyzés részleteit. Ha a cím 
nem szerepel az állapotban, a második parancs hibája nem bizonyít felhős kiesést. Lehet, 
hogy másik state-et választottunk, vagy az erőforrást még nem alkalmaztuk.
Cloud • OpenTofu • Plan • State • Bizonyíték 13

### Jegyzet – 14. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
12. Init, verziók és kétféle lock
Az init előkészíti a munkakönyvtárat. Beállítja a backend használatát, előkészíti a modulokat
és a szükséges providerfüggőségeket. Új konfiguráció, megváltozott backend vagy függőség 
esetén ezért ez a folyamat eleje. Az inicializálás sikere még nem jelenti az erőforrások 
létrehozását. [9]
TERMINÁL · BASH
tofu version
tofu init
tofu providers
A verzió lekérdezése megmutatja, mely eszközzel értelmezzük a forrást. A providerlista a 
függőségek áttekintését segíti. A terraform_data nyelvi példánál beépített providerrel 
találkozunk; egy valódi felhős konfiguráció külső providert is igényelhet.
A függőségverzió rögzítése
A verziókorlát az elfogadható kiadások tartományát fejezi ki. A .terraform.lock.hcl a 
kiválasztott providerkiadások és ellenőrző összegek rögzítésével támogatja a megismételhető 
telepítést. Ezt a fájlt verziókezelésben tartjuk. A modulok verzióválasztását külön is 
megfelelően kell meghatározni; a provider-lock nem teljes környezetmentés. [10]
Egy függőségfrissítést változtatásként kezelünk. Megnézzük a kiadási megjegyzést, az 
esetleges séma- vagy viselkedésváltozást és az új tervet. A lock fájl törlése nem általános 
javítás minden inicializálási hibára: ezzel éppen a korábbi választás bizonyítékát veszíthetjük
el.
A state zárolása
A state lock más feladatot old meg: az egymással ütköző állapotműveleteket koordinálja, ha a 
backend támogatja. A függőség-lock azt segíti, hogy ugyanazt a providerkiadást válasszuk. A 
state lock azt, hogy a közös állapotot ne írja egyszerre több össze nem hangolt folyamat.
A két mechanizmus egymástól függetlenül is hibázhat vagy hiányozhat. Egy rögzített 
providerverzió mellett is összeakadhat két végrehajtás. Egy jól zároló backend mellett pedig 
továbbra is fontos a függőségek következetes kiválasztása.
A lock szó jelentését mindig a védett tárgy alapján értelmezzük: függőségválasztásról vagy közös
állapotműveletről beszélünk?
Cloud • OpenTofu • Plan • State • Bizonyíték 14

### Jegyzet – 15. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
13. Ellenőrzések: mit jelent a zöld jel?
Az ellenőrzéseket nem pusztán egy „sikerült” sorozatként olvassuk. Azt kérdezzük, melyik 
vizsgálat milyen állítást támogat. A formázásellenőrzés, a belső szerkezeti ellenőrzés, a 
konkrét terv és a működési próba eltérő tárgyat vizsgál.
TERMINÁL · BASH
tofu fmt -check
tofu validate
A fmt -check az egységes formátumot ellenőrzi, módosítás nélkül. Ha formázást kell 
alkalmazni, a tofu fmt átírhatja az érintett forrásfájlokat; a diffet utána áttekintjük. 
Szintaktikailag hibás bemenetnél a formázó sem tud feltétlenül továbblépni.
A validate a konfiguráció belső konzisztenciáját vizsgálja, például érvényes-e egy hivatkozás 
vagy megfelel-e egy argumentum a sémának. A szükséges modulokat és providereket előzőleg
inicializálni kell. Nem ez a lépés bizonyítja a célfiók kvótáját vagy az összes távoli művelet 
jogosultságát. [11]
Azonos tünet, eltérő ok
Ha a forrásban nem létező változóra hivatkozunk, a konfiguráció szerkezetét kell javítani. Ha 
a terv az API-nál jogosultsági hibát kap, az identitást és az engedélyezett műveletet vizsgáljuk.
Ha a végrehajtás után a külső kliens nem ér el semmit, az alkalmazás és a hálózati útvonal 
felé lépünk tovább.
Az ellenőrzés szintjének félreértése rossz javításhoz vezethet. Egy hálózati hiba miatt a HCL 
újraformázása nem segít. Egy hibás hivatkozást pedig egy hosszabb várakozási idő nem tesz 
érvényessé. A megfelelő eszközt a még nyitott kérdéshez választjuk.
Vizsgálat Támogatott állítás
fmt A vizsgált forrás követi az eszköz formázását.
validate Az előkészített konfiguráció belsőleg érvényes.
plan Az adott bemenetek és megfigyelések mellett ezek a javasolt műveletek.
Erőforrás-lekérdezés Az adott időpontban ezt mutatja az API.
Működési próba A kijelölt útvonalon ez a viselkedés tapasztalható.
A sorok egymásra építhetők, de egyik sem teszi fölöslegessé az összes többit. Ezért nem 
elegendő egyetlen zöld jelből a teljes változtatás helyességére következtetni.
Cloud • OpenTofu • Plan • State • Bizonyíték 15

### Jegyzet – 16. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
14. A plan értelmezése
A normál tervezés az aktuális konfigurációból, a bemenetekből és az állapotból indul ki, 
alapértelmezésben friss információt is olvasva a már ismert objektumokról. A terv azt 
mutatja meg, milyen műveletekkel közelítene az eszköz a kívánt állapothoz. A javasolt 
infrastruktúra-módosításokat a plan önmagában nem hajtja végre. [12]
TERMINÁL · BASH
tofu plan -out=tfplan
tofu show tfplan
Az -out elmenti a végrehajtható tervet. A show ennek tartalmát teszi olvashatóvá. Ha csak a 
terminálon látott korábbi összefoglalóra emlékszünk, könnyen másik tervet értékelhetünk, 
mint amely később végrehajtásra kerül.
A jelek mögötti művelet
Jel Jelentés Fontos következmény
+ Létrehozás. Új objektum és új fogyasztás jelenhet meg.
~ Helyben módosítás. A megmaradó objektum viselkedése ettől még változhat.
- Törlés. Az objektum és esetleg kapcsolódó adatok megszűnhetnek.
-/+ Törlés, majd létrehozás. A két művelet között kiesés lehet.
+/- Létrehozás, majd törlés. Ideiglenes együttéléshez kapacitás és megfelelő feltételek kellenek.
A csere az összesítésben hozzáadásként és törlésként is megjelenhet. Ezért a „két változás” 
kifejezés önmagában kevés. Egy adattár cseréje és két új, állapotmentes munkafolyamat 
indítása nagyon eltérő hatású lehet.
Az after apply jellegű ismeretlen érték nem azt jelenti, hogy biztosan hibás, de nem is ígéret 
egy konkrét eredményre. A következmény attól függ, mire használjuk majd az értéket. Egy új 
objektum még ismeretlen azonosítója természetes lehet; egy hozzáférési döntést befolyásoló 
ismeretlen érték külön figyelmet igényelhet.
A terv pillanatnyi megfigyeléseken alapul. Közben változhat a távoli rendszer, a jogosultság 
vagy a rendelkezésre álló kapacitás. A plan sikerét ezért nem értelmezzük minden későbbi 
végrehajtási feltétel tartós garanciájaként.
Cloud • OpenTofu • Plan • State • Bizonyíték 16

### Jegyzet – 17. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
15. Plan review: a hatást értékeljük
A felülvizsgálat első kérdése, hogy valóban a kívánt környezetet és erőforrást látjuk-e. A 
következő, hogy a művelet oka összhangban áll-e a változtatás céljával. Egy kis bemeneti 
módosítás meglepően sok objektumot érinthet, ha közös modulparaméterre vagy azonosítóra 
hat.
Egy jó review nem áll meg a darabszámoknál. Megnevezi az érintett címeket, az adatokra 
gyakorolt hatást, a várható kiesést, a függő komponenseket és az új működési költséget. Azt is 
tisztázza, mi maradt ismeretlen, és milyen feltétel mellett hajtható végre a terv.
Gondolatkísérlet: váratlan adattárcsere
Tegyük fel, hogy egy elnevezést szeretnénk egységesíteni, a tervben mégis egy tartós adattár 
törlése jelenik meg. Először ne azt kérdezzük, hogyan lehet gyorsan eltüntetni a piros sort. 
Derítsük ki, a konfigurációs cím változott-e, vagy egy olyan tulajdonság, amelyet a provider 
csak új objektum létrehozásával tud módosítani.
A két helyzet más beavatkozást kíván. Előbbinél támogatott címátszervezés és megőrzött 
összerendelés lehet megfelelő. Utóbbinál valódi migrációs döntést kell hozni: hogyan őrizzük 
meg az adatot, meddig él együtt a két rendszer, és mikor áll át a forgalom?
A terv indoklásához a forrás diffje, az erőforrás részletes művelete és a provider 
dokumentációja együtt használható. Ha a csere oka nem érthető, az alkalmazás még korai. A 
„majd újra létrejön” nem válasz az adatok folytonosságára.
A helyreállítási lehetőséget a művelet előtt vizsgáljuk. Visszaállítható-e a korábbi 
konfiguráció? Az újabb terv visszafordítható módosítást vagy újabb cserét kérne? Van-e 
mentés, és kipróbálták-e a visszaállítást? A válasz erőforrásonként különbözhet.
A jóváhagyás a megértett tervhez és a vállalt következményekhez kapcsolódik. Egy rövid PR-
kommentben is rögzíthető a lényeg: mi változik, miért, milyen hatással, és mivel igazoljuk a 
sikerét.
Cloud • OpenTofu • Plan • State • Bizonyíték 17

### Jegyzet – 18. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
16. Címváltozás és tényleges erőforráscsere
A konfigurációs cím az OpenTofu nyelvében azonosít egy erőforrást vagy példányt. Nem 
ugyanaz, mint a felhő által kiosztott objektumazonosító. Ha egy blokk helyi nevét 
megváltoztatjuk, megváltozhat a cím, miközben ugyanazt a távoli objektumot szeretnénk 
tovább kezelni.
Megőrzött összerendelés nélkül a régi cím eltűnése és az új cím megjelenése külön törlési és 
létrehozási igényként jelenhet meg. Támogatott átszervezésnél a moved blokk adhatja meg a 
kapcsolatot. A blokkot a már átnevezett erőforrás deklarációja mellett értelmezzük; 
önmagában nem definiálja az új erőforrást. [13]
HCL
moved {
  from = terraform_data.old
  to   = terraform_data.new
}
Az új tervben azt vizsgáljuk, megmarad-e az összerendelés, és nincs-e más okból módosítás 
vagy csere. Az átnevezés kezelése nem teszi automatikusan ártalmatlanná a vele együtt 
végzett tulajdonságváltoztatásokat.
Az input módosítása nem általános csereparancs
A beépített terraform_data erőforrásnál az egyszerű input módosítása helyben frissítést 
adhat. A triggers_replace ettől eltérő szerepű: értékének változása cserét vált ki. Valós 
providernél egy meghatározott tulajdonság változása is megkövetelhet új objektumot. A 
tervből kell kiolvasni, melyik eset áll fenn. [7]
A különbséget helyi próbával is ellenőriztük: a változatlan című objektum bemeneti adatának
módosítása update műveletet adott; az átnevezés moved nélkül külön create és delete 
műveletet; megfelelő moved blokkal, változatlan adattal pedig no-op műveletet és a korábbi 
cím megjelölését.
Ez a megfigyelés a vizsgált nyelvi esetre vonatkozik. Nem ígéri, hogy bármilyen típus-, modul- 
vagy provider-váltás ugyanígy megoldható. Az átszervezés támogatottságát és az objektum 
folytonosságát mindig az adott helyzetben kell bizonyítani.
A jó gyakorlat az, hogy a szerkezeti átnevezést lehetőleg különválasztjuk a működési 
módosítástól. Így a tervből világosabban kiderül, mi az összerendelés rendezése és mi a 
tényleges viselkedésváltozás.
Cloud • OpenTofu • Plan • State • Bizonyíték 18

### Jegyzet – 19. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
17. A környezet több egy workspace-névnél
Egy infrastruktúra-változtatás célpontját több beállítás együtt határozza meg. Számít a felhős 
fiók vagy projekt, a régió, a hitelesítés, a backend, a kiválasztott state és a bemeneti értékek. 
Ha ezek közül egyetlen fontos elem téves, a hibátlan konfiguráció is rossz helyen fejthet ki 
hatást.
Egy staging nevű workspace például nem garantálja, hogy a provider a staging fiókhoz 
kapcsolódik. A név tájékoztató jel, a tényleges kapcsolatot külön kell ellenőrizni. A workspace 
állapotokat választhat szét, de nem helyettesít automatikusan egy jogosultságokkal is 
elkülönített környezeti határt. [14]
TERMINÁL · BASH
tofu workspace show
tofu providers
Ezek hasznos támpontok, de nem igazolják önmagukban a felhős identitást. Ahhoz a 
szolgáltató saját identitás- vagy account-lekérdezését, a provider beállításait és a futás 
környezeti paramétereit együtt vizsgáljuk. Nincs minden felhőre azonos, univerzális account-
ellenőrző parancs.
Bemeneti érték és állapotválasztás
A változóérték megváltoztathatja a kívánt kapacitást vagy címkézést, de ettől a state még nem 
feltétlenül kerül más helyre. Két különböző értékfájl ugyanazon állapot ellen végrehajtva 
egymás módosításait is felülírhatja. A fájlnév nem hoz létre önmagában izolációt.
A környezetek szétválasztásakor a működési igényt nézzük. Ki módosíthatja őket, mekkora a 
következmény, és kell-e eltérő hozzáférés? Az eltérő állapot, backend-beállítás és felhős fiók 
külön döntés, amelyet a kívánt felelősségi határokhoz illesztünk.
A változtatás előtti rövid feljegyzés tartalmazhatja a forrásrevíziót, a fiókot, a régiót, a 
kiválasztott állapotot és az értékfájl nevét. Titkos értékeket nem kell beleírni; az ellenőrzés 
azonosíthatóságot igényel, nem hitelesítő adatok közzétételét.
Ha egy terv váratlanul sok létrehozást mutat, előbb a célpontot is vizsgáljuk. Lehet, hogy nem 
tűnt el az infrastruktúra, hanem egy üres vagy másik állapotot választottunk. A téves 
magyarázatból indított apply újabb problémát hozhat létre.
Cloud • OpenTofu • Plan • State • Bizonyíték 19

### Jegyzet – 20. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
18. Függőségek, lifecycle és sorrend
Az infrastruktúra összetevői egymásra támaszkodhatnak. Egy erőforrásnak szüksége lehet 
egy másik azonosítójára vagy elérési pontjára. A hivatkozásokból az OpenTofu függőségi 
kapcsolatokat épít, és ezek alapján rendezi a műveleteket. A forrásfájlok sorrendje nem 
telepítési menetrend.
TERMINÁL · BASH
tofu graph
A parancs DOT-formátumú gráfleírást ad, amely megfelelő megjelenítővel ábrává alakítható. 
A gráf segít a szerkezeti kapcsolat értelmezésében; önmagában nem jelenti, hogy a függő 
szolgáltatás üzleti értelemben már használatra kész. Egy API által létrehozottnak jelzett 
objektum és az alkalmazás tényleges rendelkezésre állása eltérhet. [15]
Létrehozás a törlés előtt
A create_before_destroy lifecycle-beállítás bizonyos cseréknél az új objektum létrehozását a 
régi törlése elé helyezi. Ez akkor hasznos, ha a két példány átmenetileg együtt is létezhet. 
Szükség lehet többletkapacitásra, és nem lehet feloldhatatlan névütközés.
Az adatátadás és a forgalom átterelése ettől még külön feladat. Egy új adatbázis létrehozása 
nem másolja át automatikusan a régi üzleti adatot. Két kiszolgáló együttélése sem biztosítja, 
hogy a kliens a megfelelő példányhoz jut. A lifecycle a műveleti sorrendet befolyásolja, nem 
egy teljes migrációs eljárást helyettesít. [16]
A prevent_destroy egy konfigurációban megadott védelem, amely bizonyos romboló terveket 
elutasíthat. Nem akadályozza meg a felhős konzolon végzett összes törlést, és a védelmet 
tartalmazó deklaráció eltávolítása is más helyzetet teremt. Ezért nem egyetlen kapcsolóval 
igazoljuk az adatok megőrzését.
A depends_on olyan függést is leírhat, amely a normál értékhivatkozásokból nem látszik. 
Indokolt használata segíthet, túl széles alkalmazása viszont több műveletet köthet össze és 
több ismeretlen értéket eredményezhet a tervezés során. Előbb a természetes hivatkozást és a
tényleges kapcsolatot értsük meg.
Sorrendváltoztatás után új tervet vizsgálunk. A cél nem pusztán egy másik jel elérése a 
planben, hanem a követelménynek megfelelő átmenet, amelynek kapacitás-, adat- és 
szolgáltatási feltételeit is ismerjük.
Cloud • OpenTofu • Plan • State • Bizonyíték 20

### Jegyzet – 21. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
19. State-kezelés, zárolás és érzékeny adatok
Csapatban a state közös működési adat. Ha mindenki saját, egymástól eltérő másolattal 
dolgozik, az összerendelések és a megfigyelések szétcsúszhatnak. A megfelelő távoli backend 
segíti a közös állapot használatát, de a tárolás helye önmagában nem igazolja a hozzáférést, a 
titkosítást vagy a zárolást. Ezeket külön kell beállítani és ellenőrizni. [6, 17]
Mit véd a state lock?
A támogatott backend zárolása az együttműködő OpenTofu-folyamatok ütközését előzi meg. 
Nem tiltja meg automatikusan a felhős konzolról vagy más rendszerből érkező összes 
módosítást. A state írásának koordinációja és a valós infrastruktúra változatlansága tehát 
eltérő állítás.
Elakadt lock esetén először derítsük ki, ki hozta létre, fut-e még a művelet, és valóban 
ugyanazt az állapotot vizsgáljuk-e. A zárolás vak megszüntetése újra lehetővé teheti a 
versengő írást. A feloldás módját csak a futó folyamat és a backend állapotának megértése 
után választjuk meg. [18]
A helyreállíthatósághoz az állapot korábbi változatainak és a hozzáférési feltételeknek is 
rendelkezésre kell állniuk. Egy mentés használhatóságát nem bizonyítja pusztán az, hogy 
létezik egy fájl. Tudnunk kell, mely környezethez és időponthoz tartozik, és mi változott azóta 
a valós rendszerben.
A sensitive jelölés határa
A sensitive jelölés bizonyos embernek szánt megjelenítésekben elrejti az értéket. Nem 
általános titkosítás. A state, a mentett terv és a gépi JSON-kimenet is tartalmazhat érzékeny 
adatot; hozzáférésüket ennek megfelelően kezeljük. [19, 20]
A teljes state-et vagy plan JSON-t nem küldjük automatikusan hibajegybe vagy AI-
beszélgetésbe. Előbb meghatározzuk, mely adat szükséges a kérdés megválaszolásához. A 
címek és műveletek célzott kivonata sok esetben elég, de még az erőforrásnevek is 
hordozhatnak belső információt.
OpenTofu támogat konfigurálható state- és plan-titkosítást. Ez kulcskezelést és helyreállítási 
tervet is igényel. Ha a kulcs elveszik, a megőrzött titkosított fájl önmagában használhatatlan 
lehet. A titkosítás, a hozzáférés-szabályozás és a mentés egymást kiegészítő feladat. [21]
A forráskezelésbe a szükséges deklaráció és függőség-lock kerül. Az állapotot, a mentett 
tervet, a .terraform munkakönyvtárat és a titkos értékeket nem kezeljük automatikusan 
közönséges forrásfájlként. A publikus és a belső repó között ebből a szempontból nincs olyan 
különbség, amely szükségtelenné tenné az adatok tudatos kezelését.
Cloud • OpenTofu • Plan • State • Bizonyíték 21

### Jegyzet – 22. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
20. Drift: melyik állapot legyen irányadó?
Driftről akkor beszélünk, amikor a tényleges rendszer a deklarált elváráshoz képest eltér. Ez 
származhat kézi módosításból, más automatizmusból vagy egy külső eseményből. Az eltérés 
lehet hiba, de lehet indokolt incidenskezelési beavatkozás is. Először az okot és a kívánt tartós
állapotot tisztázzuk.
Tegyük fel, hogy valaki ideiglenesen megnöveli a kapacitást. Ha a terhelés továbbra is magas, 
a korábbi deklaráció vak visszaállítása ronthatja a helyzetet. Ha a rendkívüli terhelés 
megszűnt, a többletkapacitás tartós meghagyása lehet indokolatlan. A technikai eltérés 
felismerése után ezért emberi vagy szabályozott döntés következik.
Visszaigazítás, forrásmódosítás, nyilvántartás
Ha az eredeti deklaráció továbbra is helyes, a normál terv alapján visszaigazíthatjuk a kezelt 
rendszert. Ha a valós változás lett az új kívánt állapot, a forrást is ehhez rendezzük, majd újra
tervezünk. A harmadik kérdés, hogy a state és a kimenetek megfigyeléseit hogyan 
aktualizáljuk.
TERMINÁL · BASH
tofu plan -refresh-only
A refresh-only mód az állapotnyilvántartás és a kimenetek egyeztetését célozza a távoli 
változásokkal. A fenti parancs tervet mutat; önmagában nem alkalmazza azt. A refresh-only 
terv alkalmazása sem írja át helyettünk a HCL-t, és nem azonos a normál, infrastruktúrát a 
deklarációhoz igazító művelettel. [12]
A -refresh=false kihagyja a normál tervezés frissítő megfigyelését. Ezért a gyorsabbnak tűnő 
futás kevesebb aktuális információt is jelenthet. Nem általános megoldás egy nehezen 
értelmezhető eltérésre vagy egy API-hibára.
Kapcsolat a GitOps gondolkodásával
Az OpenTofu CLI futtatása nem folyamatos vezérlő. Ha rendszeres driftészlelést szeretnénk, 
külön futtatási, értesítési és döntési folyamat kell hozzá. Egy ütemezett plan már adhat 
megfigyelést, de attól még meg kell határozni, ki értékeli az eredményt, és mikor 
engedélyezett a beavatkozás.
A korábban megismert GitOps-szemléletből a verziózott szándék és a megfigyelt állapot 
összevetése itt is hasznos. A végrehajtási modellt viszont az adott eszköz szerint értelmezzük: 
a rendszeres ellenőrzés és az automatikus javítás külön döntés.
Cloud • OpenTofu • Plan • State • Bizonyíték 22

### Jegyzet – 23. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
21. Jóváhagyott terv és részleges végrehajtás
A mentett terv akkor hasznos, ha összekapcsolható a forrással, a bemenetekkel és az érdemi 
felülvizsgálattal. A végrehajtónak ugyanazt az artifactot kell használnia, amelynek hatását 
értékelték. Ha közben más bemenetekkel új terv készül, az korábbi jóváhagyással nem válik 
automatikusan elfogadottá.
A következő két parancs eltérő lépés. Az első olvassa a már elkészített tervet. A második 
módosíthatja a kezelt infrastruktúrát, ezért csak a megfelelő célpont és a terv jóváhagyása 
után kerül rá sor.
TERMINÁL · BASH
tofu show tfplan
tofu apply tfplan
Mentett terv átadásakor az apply nem kér új interaktív igenlő választ. Az engedélyezést ezért 
a parancs elé kell helyezni a munkafolyamatban. Egy elavult state-hez tartozó tervet az 
eszköz elutasíthat, de ez nem biztosítja az összes külső feltétel változatlanságát. [22]
A végrehajtás nem általános tranzakció
Tegyük fel, hogy három erőforrás létrehozásából kettő sikerül, a harmadiknál viszont elfogy a
kvóta. A hibakód nem azt jelenti, hogy semmi sem történt. Már létrejöhetett kapacitás, 
változhatott az állapot, és részben működhet a rendszer.
Ilyenkor előbb a naplót, a state-et és a valós objektumokat nézzük meg. Mi készült el, mi 
maradt félbe, és mi okozta a megállást? A feltétel javítása után új terv segít eldönteni a 
következő lépést. Egy korábbi terv vak újrafuttatása vagy egy régi state visszamásolása 
félreértelmezheti a jelenlegi helyzetet.
A régi konfigurációra visszatérés is új tervet eredményez. Ez megfordíthat néhány 
módosítást, de nem ígéri az elveszett adat vagy a korábbi azonosítók visszaállítását. Az 
infrastruktúra-változtatás, az adatmentés visszaállítása és a forgalom helyreállítása külön 
művelet lehet.
A beavatkozást időben is dokumentáljuk. Egy részleges hiba után a következő üzemeltető 
számára az a hasznos, ha látja az utolsó sikeres lépést, a konkrét hibát és a már bizonyított 
állapotot. A „nem ment végig” kevés ahhoz, hogy biztonsággal folytassa a munkát.
Cloud • OpenTofu • Plan • State • Bizonyíték 23

### Jegyzet – 24. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
22. Gépi elemzés és AI-val támogatott 
gondolkodás
A terv szöveges megjelenítése emberi olvasásra alkalmas. Automatizált feldolgozáshoz a 
JSON-kimenet célszerűbb, mert a mezők név szerint elérhetők. Ettől a kivonat még nem válik 
teljes kockázatelemzéssé: tudnunk kell, mely részleteket hagyjuk ki. [20, 23]
Az alábbi olvasó példa meglévő tfplan fájlt és telepített jq eszközt feltételez. A címeket és a 
műveleti listákat emeli ki, nem írja át az infrastruktúrát.
TERMINÁL · BASH
tofu show -json tfplan |
  jq '.resource_changes[]? | {address, actions: .change.actions}'
A resource_changes elemein haladunk végig. Az actions lista mutatja a műveletet vagy a csere
sorrendjét. A []? az adott mező hiányánál sem igényel hibás tömbelem-feldolgozást. A 
kivonatból azonban kimarad például a részletes előtte–utána érték, az ismeretlen adatok 
teljes köre és a csere indokának egy része. Üres kimenetből ezért nem következtetünk 
általános szolgáltatási helyességre.
A kilépési kódot a kapcsolóval együtt olvassuk
A plan -detailed-exitcode három eredményt különít el: 0 jelenti a sikeres, eltérés nélküli 
tervet; 1 a hibát; 2 a sikeres, eltérést tartalmazó tervet. A 2 itt nem futtatási hiba. Más parancs 
kilépési kódjára ezt a jelentést nem szabad átvinni. [12]
TERMINÁL · BASH
plan_rc=0
tofu plan -detailed-exitcode -out=tfplan || plan_rc=$?
case "$plan_rc" in
  0) echo "Nincs tervezett elteres." ;;
  2) echo "Van elteres: a tervet felul kell vizsgalni." ;;
  *) echo "A tervezes hibaval leallt." >&2; exit "$plan_rc" ;;
esac
A példa nem alkalmazza a tervet. A nem nulla eredményt elmenti, majd jelentés szerint 
kezeli. Ez azért fontos, mert egy általános „minden nem nulla kód hiba” CI-szabály a 2-es 
eredményt is tévesen sikertelen tervezésként jelölhetné.
Cloud • OpenTofu • Plan • State • Bizonyíték 24

### Jegyzet – 25. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
Az AI szerepe
Az AI segíthet összefoglalni egy kitakart tervrészletet, elkülöníteni a hipotéziseket vagy 
javasolni a következő olvasó parancsot. A jó kérés pontos tárgyat és ellenőrzési elvárást ad. 
Például:
CÍM / SZÖVEGES PÉLDA
A kitakart tervreszlet alapjan nevezd meg az erintett
cimeket, a muveleteket es a meg nem valaszolt kerdeseket.
Minden kovetkezteteshez jelold meg a bizonyitekot.
Eloszor olvaso ellenorzeseket javasolj.
A tervet ne alkalmazd, a konfiguraciot ne modositsd.
Ha az AI egy erőforrás cseréjét állítja, keressük meg az érintett címet és műveleti listát. Ha 
jogosultsági hibát feltételez, kérjünk olyan megfigyelést, amely ezt megkülönbözteti a rossz 
célponttól. A jól megfogalmazott válasz értékét a bizonyíték és az ellenőrizhető következő 
lépés adja.
A teljes érzékeny dump átadása helyett célzott, kitakart részletből indulunk. Módosító agent 
használatakor is külön kell meghatározni a feladat határát, a megengedett változtatást és a 
végrehajtás engedélyezését. A meggyőző szöveg nem veszi át a környezet tulajdonosának 
döntési felelősségét.
Cloud • OpenTofu • Plan • State • Bizonyíték 25

### Jegyzet – 26. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
23. Mikor mondhatjuk, hogy elkészült?
A változtatás akkor tekinthető lezárhatónak, ha a célja és az eredménye összekapcsolható. 
Nem elegendő, hogy a parancs már nem ír hibát. Tudnunk kell, melyik forrásból, milyen 
célponton, mely terv alapján történt a módosítás, és milyen próbával igazoltuk a kívánt 
viselkedést.
Egy következő normál plan megmutathatja, hogy maradt-e a kezelt deklarációhoz képest 
tervezett eltérés. A „No changes” azonban csak a vizsgált erőforrásmodell állítása. Nem 
teszteli automatikusan az üzleti funkciókat, a felhasználó hálózati útját vagy a szükséges 
hozzáférés-elutasítást.
Egy általános változtatás végiggondolása
Tegyük fel, hogy egy nyilvánosan elérhető szolgáltatás kapacitását növeljük. A kiinduló 
követelmény nem csupán az, hogy több példány legyen. A kéréseknek megfelelő válasszal kell
teljesülniük, a forgalomnak el kell jutnia az új példányokhoz, az adattárhoz adott jogosultság 
pedig nem bővülhet indokolatlanul.
A forrásmódosítás megmutatja a kívánt kapacitást. A tervből kiderül, létrehozás, helyben 
módosítás vagy csere történik-e. A végrehajtás után az erőforrás-API a megvalósult kapacitást 
mutatja. A klienspróba a szolgáltatási útvonalat vizsgálja. Egy tiltott közvetlen hozzáférés 
elutasítása pedig a hozzáférési határ fennmaradását támogathatja.
Ha az új kapacitás megjelent, de a kérések továbbra is hibáznak, a követelmény még nem 
teljesült. Ha a válasz működik, de a vizsgált erőforrás valójában másik környezetben van, az 
eredmény rossz célponthoz tartozik. A bizonyítékok kapcsolatát ezért ugyanolyan fontos 
megőrizni, mint az egyes sikerjeleket.
Rövid, átadható záró feljegyzés
A munka végén elegendő lehet néhány pontos mondat: mely környezet és forrásrevízió 
érintett; mi változott; mit mutatott a végrehajtás és az új terv; mely klienspróba sikerült; 
maradt-e ismert korlát; hogyan lehet a megváltozott állapotból helyreállni.
A hipotéziseket és tényeket külön írjuk le. „Feltehetően a szűrés okozta” más állítás, mint „a 
megfelelő szabály javítása után ugyanarról a kliensről a korábban hibás kérés sikerült”. Az 
utóbbi erősebb bizonyíték, de annak hatókörét is meg kell nevezni.
A módszer akkor sajátítható el, ha a hallgató nemcsak parancsot választ, hanem el tudja 
mondani: mit vár tőle, mit jelent a kapott eredmény, és milyen kérdés maradt még nyitva.
Cloud • OpenTofu • Plan • State • Bizonyíték 26

### Jegyzet – 27. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
24. Önellenőrző kérdések és magyarázott 
válaszok
Kérdések
1. Miért érdemes szolgáltatói terméknevek helyett először képességeket megnevezni?
2. Mitől lehet indokolt egy managed adatbázis, és milyen felelősség marad a használójánál?
3. Miért nem jelent automatikus hibatűrést három alkalmazáspéldány?
4. Miben különbözik a hálózati elérhetőség és az alkalmazási engedélyezés?
5. Miért célszerű eltérő identitást adni az alkalmazásnak és a telepítési folyamatnak?
6. Miért nem elég egy virtuális gép árát összehasonlítani két megoldás teljes költségéhez?
7. Mi a provider és mi a backend feladata?
8. Miért pontatlan a terraform_data használatát provider nélkülinek nevezni?
9. Mit veszíthetünk a state elvesztésével, és mit nem állít helyre egy state-mentés?
10. Mi a különbség a dependency lock és a state lock között?
11. Mit bizonyít a sikeres validate, és miért nem elég az apply engedélyezéséhez?
12. Miért olvassuk el a plan részleteit az összesített darabszám mellett?
13. Mikor lehet megoldás a moved blokk, és mikor nem?
14. Miért nem azonos a staging workspace a teljes staging célkörnyezettel?
15. Mit ad és mit nem ad a create_before_destroy?
16. Mit kell tisztázni egy elakadt state lock feloldása előtt?
17. Miért hordozhat érzékeny adatot a JSON-kimenet akkor is, ha a terminál kitakarja az 
értéket?
18. Miben különbözik a normál és a refresh-only terv célja?
19. Két erőforrás elkészült, a harmadiknál hibázott az apply. Mi legyen a következő lépés?
20. Mit jelent a plan detailed-exitcode szerinti 2-es eredménye, és miért nem elég a végén a 
No changes?
Cloud • OpenTofu • Plan • State • Bizonyíték 27

### Jegyzet – 28. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
Magyarázott válaszok – felhős döntések
1. Képességből indulunk. A compute, hálózat, tárolás és IAM megnevezése a rendszer 
igényét írja le. Így több szolgáltatói megvalósítást lehet azonos követelményekhez mérni. A 
termékek eltérő működését ettől még vizsgálni kell; a módszer az összehasonlítás alapját teszi
világossá.
2. A managed választás indoka feladathoz kötött. Ha a csapatnak nincs kapacitása 
platformkarbantartásra, az átvállalt üzemeltetés értékes lehet. A séma, az adatok, a 
hozzáférés és a helyreállítási elvárás kezelése azonban továbbra is feladat. A szolgáltatás 
képességét és a saját beállításokat együtt értékeljük.
3. A példányok közös hibát is szenvedhetnek. Ugyanazon helyszín, hálózati függőség vagy 
hibás konfiguráció mindhármat érintheti. A hibatűréshez az elkülönítés, a forgalom átállítása 
és az adatkezelés együtt szükséges. A példányszám csak az egyik tényező.
4. Az elérhetőség a kapcsolatot, az engedélyezés a megengedett műveletet vizsgálja. Egy 
elérhető végpont helyesen is elutasíthat egy jogosulatlan kérést. Egy időtúllépés pedig még 
nem mutatja meg, hogy a felhasználó jelszava helyes-e. A rétegek elkülönítése irányt ad a 
hibakeresésnek.
5. Eltérő feladat, eltérő jog. A telepítő létrehozhat erőforrást, az alkalmazásnak viszont 
lehet, hogy csak olvasnia kell. A külön identitás szűkebb hatást tesz lehetővé, és a naplóban is 
jobban elkülöníthető a két tevékenység. A jogosultságot az indokolt feladathoz rendeljük.
6. A gépár csak egy összetevő. Tárolás, adatforgalom, műveletek, mentések, redundancia és 
csapatmunka is része lehet a költségnek. Az összevetéshez azonos terhelési és szolgáltatási 
feltételek kellenek. A becslést tényleges fogyasztással ellenőrizzük.
Cloud • OpenTofu • Plan • State • Bizonyíték 28

### Jegyzet – 29. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
Magyarázott válaszok – IaC és állapot
7. A provider erőforrásokat és API-műveleteket kezel, a backend állapotot tárol. Emiatt 
külön hitelesítési és hibakeresési határt alkothatnak. A state sikeres olvasása nem igazolja a 
felhős módosítás engedélyét, és a felhős hozzáférés sem bizonyítja a közös state elérhetőségét.
8. A terraform_data beépített providerhez tartozik. Nem kell hozzá külön külső providert 
telepíteni, de a provider szerepe ettől nem szűnik meg. A nyelvi példa a bemenet és életciklus 
megértésére jó; a benne tárolt példányszám nem indít valódi gépeket.
9. Összerendelést is veszítünk. A konfigurációs cím és a kezelt objektum kapcsolata fontos 
állapotadat. Elvesztése után nem biztos, hogy a következő terv felismeri a kívánt objektumot. 
Egy state-mentés ugyanakkor nem az adatbázis üzleti tartalmának mentése, ezért 
adatvesztésre külön helyreállítás kell.
10. Más tárgyat védenek. A dependency lock a providerverzió kiválasztását rögzíti; a state 
lock az ütköző állapotműveleteket koordinálja. Az egyik megléte nem bizonyítja a másik 
működését. A modulverzió és az eszközverzió megfelelő rögzítése további feladat.
11. A validate belső érvényességet vizsgál. Nem bizonyít minden távoli jogosultságot, 
kvótát és szolgáltatási feltételt. Egy szerkezetileg helyes deklaráció nem kívánt törlést is 
kérhet. Ezért a konkrét terv hatását külön felül kell vizsgálni.
12. A darabszám nem a következmény súlya. Egyetlen tartós adattár törlése nagyobb gond 
lehet, mint sok új állapotmentes objektum létrehozása. A címet, a művelet okát, az adatot és a 
függőségeket is meg kell nézni. A csere két műveletként jelenhet meg az összesítésben.
13. A moved a címek közti kapcsolatot írja le támogatott átszervezésnél. Segíthet 
ugyanazt az objektumot új cím alatt tovább kezelni. Nem változtatja meg azt, ha egy provider 
egy adott tulajdonságmódosítást csak cserével tud végrehajtani. A teljes terv az irányadó az 
átszervezés után is.
14. A workspace csak a célpont egy része. A felhős fiók, régió, hitelesítés, backend és 
bemenet együtt adja a környezetet. Egy ismerős név mellett is lehet téves kapcsolat. Az 
identitást és a kiválasztott állapotot külön bizonyítékkal ellenőrizzük.
Cloud • OpenTofu • Plan • State • Bizonyíték 29

### Jegyzet – 30. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
Magyarázott válaszok – végrehajtás és bizonyíték
15. A create_before_destroy sorrendet változtat. Az új objektum korábban készülhet el, de 
ehhez együttélési lehetőség és kapacitás kell. Az adatátadás és a forgalom átterelése külön 
feladat. A kapcsoló ezért önmagában nem garantál kiesésmentes vagy adatvesztés nélküli 
migrációt.
16. A lock tulajdonosát és a művelet állapotát tisztázzuk. Ha még fut az író folyamat, a 
feloldás versengő módosításnak adhat teret. A megfelelő környezetet és backendet is 
azonosítani kell. A zárolás tünetének eltüntetése nem fontosabb az állapot 
következetességénél.
17. A megjelenítési kitakarás nem titkosítás. A gépi kimenet tényleges értékeket is adhat, 
ezért hozzáférését és megosztását külön kezeljük. AI-elemzéshez célzott, kitakart részletet 
készítünk. A titkosított tárolás sem mentesít a jogosultságok és kulcsok kezelésétől.
18. Más a kívánt eredmény. A normál terv infrastruktúra-műveleteket javasolhat a 
deklaráció követéséhez. A refresh-only a nyilvántartást és a kimeneteket egyezteti a távoli 
változással. A forrásfájl tartós módosításáról egyik sem dönt helyettünk.
19. Megfigyelés következik. Ellenőrizzük, mi valósult meg, mit tart nyilván a state, és mely 
feltétel okozta a hibát. A javított helyzetből új tervet készítünk. Nem feltételezzük sem azt, 
hogy minden visszaállt, sem azt, hogy minden elkészült.
20. A 2-es kód ebben a módban sikeres, eltérést mutató terv. A shell- vagy CI-folyamatnak 
ezt külön kell kezelnie. A későbbi No changes a kezelt modell egyezését támogathatja, de a 
szolgáltatás felhasználói működését nem vizsgálja teljes körűen. Ahhoz megfelelő kliens- és 
szükség esetén elutasítási próba kell.
Cloud • OpenTofu • Plan • State • Bizonyíték 30

### Jegyzet – 31. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
25. Fogalomtár és további olvasnivaló
Fogalomtár
Fogalom Rövid jelentés
IaC Infrastruktúra leírása és követhető változtatása kód segítségével.
Shared responsibility Szolgáltató és használó közötti felelősségmegosztás.
Managed szolgáltatás Meghatározott üzemeltetési feladatokat átvállaló szolgáltatás.
Régió és zóna Földrajzi elhelyezést és elkülönített hibahatárt leíró fogalmak.
IAM Identitások, jogosultságok és hozzáférési feltételek kezelése.
RTO / RPO Helyreállítási időre és elfogadható adatvesztésre vonatkozó cél.
Provider Erőforrástípusokat és a hozzájuk tartozó API-kapcsolatot kezelő komponens.
Backend A state tárolásának és támogatott együttműködési képességeinek megvalósítása.
State Kezelt címek, objektumkapcsolatok és ismert állapotadatok nyilvántartása.
Resource address Az erőforrás vagy példány címe a konfiguráció és állapot modelljében.
Module Összetartozó deklarációk bemenetekkel és kimenetekkel rendelkező egysége.
Plan Adott bemenetek és megfigyelések mellett javasolt változtatási terv.
Replacement Egy objektum cseréje létrehozási és törlési művelettel.
Moved blokk Támogatott átszervezésnél régi és új cím kapcsolatának leírása.
Drift A deklarált elvárás és a megfigyelt rendszer eltérése.
State lock Az ütköző állapotműveleteket koordináló zárolás.
Sensitive Megjelenítési érzékenységet jelölő tulajdonság; nem általános titkosítás.
Artifact Azonosítható, megőrzött munkatermék, például egy mentett terv.
Működési bizonyíték Konkrét célhoz, útvonalhoz és időponthoz kötött megfigyelés.
Cloud • OpenTofu • Plan • State • Bizonyíték 31

### Jegyzet – 32. oldal

FELHŐ ÉS DEVOPS ALAPOK 09 / HALLGATÓI JEGYZET
Elsődleges források
A források a szolgáltatási modellek és az OpenTofu hivatalos leírásai. A parancsokat mindig a 
ténylegesen használt verzió dokumentációjával együtt értelmezzük. A helyi nyelvi próbák 
OpenTofu 1.12.6-tal készültek; nem helyettesítik egy adott felhős provider külön ellenőrzését.
[1] Microsoft Azure – Shared responsibility in the cloud
[2] AWS – Regions and Availability Zones
[3] AWS IAM – Security best practices
[4] AWS Well-Architected – Cost Optimization Pillar
[5] OpenTofu – Providers
[6] OpenTofu – Backend configuration
[7] OpenTofu – The terraform_data managed resource type
[8] OpenTofu – State
[9] OpenTofu – Command: init
[10] OpenTofu – Dependency lock file
[11] OpenTofu – Command: validate
[12] OpenTofu – Command: plan
[13] OpenTofu – Refactoring modules
[14] OpenTofu – Workspaces
[15] OpenTofu – Command: graph
[16] OpenTofu – Resource behavior and lifecycle
[17] OpenTofu – Remote state
[18] OpenTofu – State locking
[19] OpenTofu – Sensitive data in state
[20] OpenTofu – Command: show
[21] OpenTofu – State and plan encryption
[22] OpenTofu – Command: apply
[23] OpenTofu – JSON output format
Cloud • OpenTofu • Plan • State • Bizonyíték 32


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



### Prezentáció – 24. oldal



### Prezentáció – 25. oldal



### Prezentáció – 26. oldal



### Prezentáció – 27. oldal



### Prezentáció – 28. oldal


