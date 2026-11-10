# 2. gyakorlat – Docker és Docker Compose

> Ez a fájl az adott gyakorlat jegyzetének és prezentációjának összevont, géppel olvasható változata. A teljes tananyag közvetlenül ebből a Markdown-fájlból olvasható; az eredeti PDF-ek a `..` könyvtárban maradnak hivatkozási alapként.

## Források

- Jegyzet: [`2. gyakorlat - Docker és Docker Compose - jegyzet.pdf`](../2. gyakorlat - Docker és Docker Compose - jegyzet.pdf)
- Prezentáció: [`2. gyakorlat - Docker és Docker Compose - prezentáció.pdf`](../2. gyakorlat - Docker és Docker Compose - prezentáció.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet – 1. oldal

FELHŐ ÉS DEVOPS ALAPOK
02 / SYLLABUS
Azonosítható csomag.
Cserélhető futás.
Megőrzött adat.
Docker és Compose — a buildtől a bizonyítékig
Egy kis HTTP-számlálóval vizsgáljuk meg, mit csomagolunk be, mi történik futás 
közben, és mi marad meg egy konténer cseréje után. A fogalmaktól megfigyelhető 
kísérleteken át jutunk el a többkomponensű alkalmazásig.
Build  › Futtatás  › Bizonyíték
Ismert csomag • Tudatos konfiguráció • Megismételhető ellenőrzés
Hallgatói tanulási útmutató
A 2. gyakorlat aktuális diasorához és laborjához
2026. őszi félév • Szövegváltozat: 2026. szeptember 7.
2026 ŐSZ  •  2. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ

### Jegyzet – 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
Hogyan olvasd ezt a jegyzetet?
Az első gyakorlaton azt tettük követhetővé, hogyan változik a kód. Most azt vizsgáljuk meg, 
hogyan lesz belőle azonosítható és újraindítható futási környezet. A Git megőrzi a forrás 
történetét; a Docker az alkalmazás csomagolását és indítását teszi leírhatóvá. A két eszköz 
egymást egészíti ki.
Ez olvasmányos tanulási útmutató: a fogalmakat elmagyarázza, a kísérletek eredményét 
pedig értelmezi. A pontos órai munkamenet a 02/LABOR.md fájlban található. A parancsok Bash 
terminálra, helyben futó Docker Engine-re és a docker compose parancsot biztosító Compose-
ra készültek. Docker Desktop esetén az alkalmazásnak futnia kell; a HTTP-próbákhoz curl is 
szükséges.
Az olvasás íve
Fejezetek A kérdés, amelyre választ keresünk
1–2. Miért és miből? Milyen problémát old meg a konténer, és mi az image?
3–5. Projekt és build Mit csomagolunk be, és hogyan működik a build cache?
6–8. Egyetlen konténer Ki fut benne, honnan érjük el, és mi vész el a cseréjekor?
9–12. Compose-kísérletek Hogyan kezeljük az indulást, az adatot és a hibás címet?
13–14. Rendszer és bizonyíték Mire jó mindez több komponensnél, és mit igazolunk?
15–16. Önálló áttekintés Megértettük-e az összefüggéseket; hol olvashatunk tovább?
Azonos terminálban, sorrendben haladj. A későbbi példák felhasználják a korábban 
beállított változókat és elkészített image-et. A kódrészletként bemutatott Dockerfile-rész nem 
egy új, teljes Dockerfile: az olvasásához ad támpontot. A meglévő repository fájljait használd.
A hallgatói kísérlet a 02/demo-repo HTTP-számlálója. A CloudTasks a reference-app mappában 
külön oktatói bemutató: nem kell hozzá még egy kötelező laborprojektet megvalósítanod. A 
kis számláló szándékosan nem egy egész féléves alkalmazás.
Kapcsolódó számonkérés: C1 – Git + Docker + Compose, 10 pont, határidő 2026. október 4., 
vasárnap 23:59. Az 1–2. hét anyagára épül; a 3. heti hálózati tananyag nem előfeltétel. Ez a 
jegyzet nem vezet be új pontozott feladatot vagy projektmérföldkövet.
Docker • Compose • Ellenőrizhető működés 2

### Jegyzet – 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
1. Miért tanulunk Dockert?
Képzelj el egy alkalmazást, amely a fejlesztő gépén működik, a tesztkörnyezetben viszont már 
el sem indul. A forrás azonos, a Python verziója nem. Vagy hiányzik egy rendszerkönyvtár, 
más a munkakönyvtár, esetleg a folyamat nem írhat oda, ahová az adatot mentené. A „nálam 
működik” ilyen esetben igaz megfigyelés, de nem elegendő átadási feltétel.
A konténeres csomagolással a futtatáshoz szükséges fájlok és alapbeállítások egy image-be 
kerülnek. A fejlesztő, a CI és az üzemeltetés így egy megnevezhető csomagról beszélhet. 
DevOps-szempontból a nyereség a megismételhető átadás és a gyorsabb visszajelzés, 
nem önmagában a Docker használata. Hibakereséskor külön kérdezhetünk rá a csomagra, a 
futási konfigurációra és az adatra.
Konténer vagy virtuális gép?
A virtuális gép saját vendég operációs rendszert és kernelt futtat. A Linux-konténer ezzel 
szemben izolált folyamatokat futtat egy közös Linux-kernelen. A névterek például elkülönített 
folyamat- és hálózati nézetet adnak; az erőforrás-kezelés korlátok beállítását teszi lehetővé. 
Ettől a konténer nem lesz egy külön, teljes gép. [1, 2]
Szempont Virtuális gép Linux-konténer
Elválasztás alapja Virtualizált gép, saját kernel Izolált folyamatok, közös kernel
Csomagolás fókusza Teljes vendégrendszer Alkalmazás és futási függőségei
Fontos következmény Több önálló rendszer kezelése A kernel és a futtatási jogosultságok továbbra is számítanak
Docker Desktopon a Linux-konténerek Linux VM-ben futnak. Ez nem cáfolja a különbséget: a 
VM adja a Linux-kernelt, amelyen belül a konténerek osztoznak. [3]
A Docker nem tünteti el az eltérő CPU-architektúrát, a külső adatbázist vagy a rossz 
konfigurációt. Egy ARM-ra épített csomag és egy x86-os környezet kapcsolatát továbbra is 
kezelni kell. A reprodukálhatóság ezért nem varázstulajdonság: rögzített bemenetek, ismert 
beállítások és megismételt ellenőrzések együttese.
Akkor indokolt új technikát bevezetni, ha megnevezhető problémát old meg. A mai kis 
alkalmazáshoz nincs szükség teljes felhős infrastruktúrára vagy klaszterre ahhoz, hogy a 
csomagolást megértsük.
Docker • Compose • Ellenőrizhető működés 3

### Jegyzet – 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
2. Image, konténer és azonosító
Az image a csomag; a konténer az abból létrehozott futtatható példány. Ugyanabból az 
image-ből több konténer is készülhet, eltérő beállításokkal és külön írható réteggel. Egy 
leállított konténer is létező példány: a leállítás nem azonos a törléssel.
A Docker parancssori kliens az Engine szolgáltatásával kommunikál. A build létrehozza az 
image-et, a futtatás pedig abból indít példányt. A registry az image-ek tárolási és terjesztési 
helye; a mai saját image-ünket nem szükséges feltölteni ahhoz, hogy helyben használjuk. A 
kiinduló Python-image letöltéséhez viszont kell registry-elérés. [1]
Forrás + Dockerfile  › Image  › Konténer
A build csomagot készít; a run ebből példányt hoz létre. A futó példány konfigurációja és adata nem azonos a 
forráskóddal.
Mit jelent a név végén a verzió?
A laborban a week02-demo:0.2.0 nevet adjuk az image-nek. A kettőspont utáni tag emberbarát 
címke. Új builddel ugyanahhoz a taghez más image-et rendelhetünk, ezért a tag önmagában 
nem bizonyít változatlanságot. A latest sem minőségi vagy stabilitási garancia.
A registryben használt digest tartalomhoz kötött azonosító: egy adott manifestre hivatkozik. 
A lokális image ID a gépen lévő image azonosításához használható; nem célszerű 
összekeverni a registry manifest-digestjével. A gyakorlatban a nevet kommunikáljuk, az 
ellenőrzéshez az azonosítót is feljegyezzük. [4]
Művelet Mi történik?
docker build Image készül, az alkalmazás ettől még nem fut.
docker run Új konténer jön létre és indul el.
docker stop / docker start Meglévő példány áll le, illetve indul újra.
docker rm A példány és a hozzá tartozó írható réteg eltűnik.
A „kitöröltem a konténert” tehát nem jelenti azt, hogy az image is eltűnt. Fordítva pedig az új 
build nem frissíti automatikusan a már futó példányt. Mindig külön kérdés: mit építettünk, 
és ténylegesen miből fut az alkalmazás?
Docker • Compose • Ellenőrizhető működés 4

### Jegyzet – 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
3. A mai alkalmazás: HTTP-számláló
A 02/demo-repo egy működő, Python standard libraryre épülő HTTP-szolgáltatás. Nincs hozzá 
frontend vagy adatbázis: egy szövegfájlban tárolja a számláló állását. Ez nem az első heti 
címnormalizáló HTTP-változata. Új, kis kísérleti rendszer, amelyen a futási környezet hatását 
lehet jól megfigyelni.
Útvonal Mire használjuk?
GET / A szolgáltatás, verzió és példány megfigyelésére.
GET /healthz A HTTP-folyamat válaszképességének jelzésére.
GET /readyz Az adatkönyvtár írhatóságának próbájára; sikertelen írásnál 503.
GET /hits A tárolt szám növelésére és az új érték visszaadására.
A /hits lekérés állapotot módosít. Böngészőfrissítéskor és a smoke teszt futtatásakor is 
nőhet a szám. Ez tanulási egyszerűsítés, nem követendő HTTP API-terv. A fájlkezelés nem 
atomi, ezért a számlálót soros kísérletekre használjuk; párhuzamos terhelésre és megbízható 
üzemi számlálásra nem alkalmas.
A server.py az alkalmazás, a check.py egy másik szolgáltatás elérését próbálja. A Dockerfile a 
csomagolás, a compose.yaml az együtt futtatás leírása. A scripts mappában megismételhető 
ellenőrzéseket találsz. A requirements.txt szándékosan nem tartalmaz telepítendő külső 
csomagot.
Előkészítés a kurzus könyvtárából
TERMINÁL · BASH
cd 02/demo-repo
docker version
docker compose version
export HOST_PORT=8080
export APP_VERSION=0.2.0
docker compose config --quiet
A docker version kliens- és szerveroldali válaszát is nézd meg. Ha az Engine nem érhető el, 
előbb ezt kell rendezni. Foglalt 8080-as port esetén már itt válassz például HOST_PORT=18080 
értéket. Az export miatt a későbbi parancsok ugyanazokat a változókat öröklik.
Mielőtt létrehozol vagy törölsz valamit, a docker ps -a kimenetében nézd meg a meglévő 
példányokat. A jegyzet a saját, most létrehozott week02-web konténerrel számol. Ismeretlen vagy 
értékes munkát ne törölj névütközés miatt.
Docker • Compose • Ellenőrizhető működés 5

### Jegyzet – 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
4. A Dockerfile mint build-leírás
A Dockerfile nem az alkalmazás forrása, hanem annak leírása, hogyan készül a futtatási 
csomag. A FROM python:3.12-slim kiinduló környezetet választ; a WORKDIR /app 
munkakönyvtárat állít be. A COPY a build contextből másol fájlokat. A RUN build közben hajt 
végre műveletet, a CMD viszont az induló konténer alapértelmezett parancsát adja meg. [5]
Az alábbi részlet a repository Dockerfile-jából való. A jogosultságok létrehozása és a 
környezeti változók beállítása a teljes fájlban szerepel; ez a részlet önmagában nem 
helyettesíti azt.
DOCKERFILE · MAGYARÁZÓ RÉSZLET
COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
# A teljes fájl itt hozza létre az app felhasználót.
COPY --chown=10001:10001 server.py check.py ./
USER 10001:10001
EXPOSE 8080
CMD ["python", "server.py"]
Mi kerülhet be a csomagba?
A következő parancs végén a pont a build context: a jelenlegi könyvtár. Ebből a körből érheti 
el a builder a másolandó fájlokat. A .dockerignore kizárja például a Git-adatokat, cache-eket 
és helyi környezeti fájlokat. Ez egyszerre csökkenti a felesleges bemenetet és a véletlen 
adatszivárgás esélyét; nem helyettesít titokkezelést. [6]
TERMINÁL · BASH
docker build --progress=plain \
  --build-arg APP_VERSION=0.2.0 \
  -t week02-demo:0.2.0 .
docker image inspect week02-demo:0.2.0
Az ARG APP_VERSION buildparaméter. A mi Dockerfile-unk ezt labelben és ENV APP_VERSION=... 
beállításként is rögzíti, ezért a futó alkalmazás is vissza tudja adni. Az ARG önmagában nem 
lesz automatikusan futási környezeti változó. A tag és az alkalmazás által kiírt verzió itt 
tudatosan egyezik, nem a Docker szinkronizálja őket.
Jelszót, tokent és privát kulcsot ne égess az image-be, és ne adj át titokként közönséges build 
argumentumban. Egy későbbi fájltörlés sem teszi biztonságossá a korábbi rétegbe már bekerült 
titkot.
Docker • Compose • Ellenőrizhető működés 6

### Jegyzet – 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
5. Cache: mit építünk újra?
A build gyorsításának egyik eszköze a korábbi lépések eredményének újrafelhasználása. Ha a 
releváns bemenet nem változott, a builder cache-találatot adhat. Ha egy másolási lépés 
bemenete megváltozik, annak és a rá épülő későbbi lépéseknek újra kell készülniük. Ezért 
számít a Dockerfile sorrendje. [7]
A függőségek leírása általában ritkábban változik, mint az alkalmazáskód. Előbb a 
requirements.txt fájlt másoljuk és dolgozzuk fel, csak később a server.py forrást. Egy kis 
forrásmódosítás így nem kényszeríti ki automatikusan a függőséglépés megismétlését. A pip 
--no-cache-dir a pip saját letöltési cache-ére vonatkozik, nem kapcsolja ki a Docker build 
cache-ét.
Megfigyelhető kísérlet
Futtasd újra az előző fejezet pontos buildparancsát. A második futásban keresd a CACHED 
jelöléseket; már az elsőben is lehettek találatok, ha korábban épült hasonló image. Ezután adj 
egy saját, ártalmatlan megjegyzéssort a server.py végéhez, majd ugyanazzal a paranccsal 
építs ismét.
Változtatás Mit várunk a laborban?
Semmit nem módosítunk Az újrafelhasználható lépések cache-ből jönnek.
Csak saját komment a 
server.py végén A forrásmásolás újrafut, a pip-lépés cache-találat marad.
Korábban másolt 
függőségleírás változna Az erre épülő telepítési lépés is érvénytelenedne.
A kísérlet végén távolítsd el csak a saját megjegyzésedet, és építs újra. A bizonyíték nem az, 
hogy „gyorsabbnak tűnt”, hanem a változás és a buildkimenet összerendelése. Mivel itt nincs 
külső Python-függőség, ez cache-mechanizmust bemutató próba, nem telepítési 
teljesítménymérés.
Miért nem használunk mindenütt multi-stage buildet?
Többlépcsős buildnél a fordításhoz szükséges eszközök külön szakaszban maradhatnak, és 
csak az elkészült eredmény kerül a futási image-be. Ez például fordítót igénylő alkalmazásnál 
hasznos. A mai néhány Python-fájlnál nincs ilyen leválasztandó fordítási környezet, ezért a 
technikát nem erőltetjük rá a projektre. [8]
A kisebb image lehet előny, de nem önmagában minőségi mutató. A választott alapimage 
kompatibilitását, karbantarthatóságát és szükséges csomagjait is értékelni kell.
Docker • Compose • Ellenőrizhető működés 7

### Jegyzet – 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
6. Indítás és futási jogosultság
Az image elkészült, most egyetlen példányt indítunk belőle. A -d háttérben futtat, a --name jól 
felismerhető nevet ad. Az alkalmazás a konténerben a 8080-as porton figyel; a saját gépünkön 
a korábban választott porton érjük el.
TERMINÁL · BASH
./scripts/verify-image.sh week02-demo:0.2.0
docker run -d --name week02-web \
  -p "127.0.0.1:${HOST_PORT}:8080" week02-demo:0.2.0
./scripts/smoke.sh
docker logs week02-web
docker exec week02-web id
A verify-image.sh nem csak a Dockerfile szövegét nézi: ellenőrzi az image felhasználó-
beállítását és egy abból indított folyamat tényleges UID-jét is. A várt eredmény NON_ROOT_OK, 
majd IMAGE_OK; az id kimenetében a felhasználói azonosító 10001. A docker exec a már futó 
konténerben indít további parancsot.
Miért nem root?
A kis HTTP-szolgáltatásnak nincs szüksége rendszergazdai jogosultságra. A Dockerfile 
létrehoz egy külön felhasználót, és ennek adja az adatkönyvtárat. Ez szűkíti a folyamat 
lehetőségeit; nem jelenti azt, hogy minden biztonsági probléma megoldódott. A felcsatolt 
könyvtárak jogosultsága és a futtatási beállítások ettől még számítanak. A Docker hozzáférést 
is kiemelt jogosultságként kell kezelni. [9]
A smoke teszt először kivárja a HTTP-szolgáltatás válaszát, majd több végpontot is lekér. 
Sikerét a SMOKE_OK jelzi. Ez alapműködést igazol, nem terhelhetőséget vagy teljes 
hibamentességet. A próba a /hits végpontot is meghívja, tehát módosítja a számlálót.
A CMD ["python", "server.py"] exec formája közvetlenül indítja a fő folyamatot. Ez fontos 
ahhoz, hogy a leállítási jel eljuthasson hozzá. A szabályos, folyamatban lévő kéréseket lezáró 
leállítást azonban magának az alkalmazásnak is kezelnie kell; a példában nincs külön 
SIGTERM-kezelő. [5]
Ha a teszt hibát jelez, ne indíts rögtön újabb példányokat. Előbb nézd meg a docker ps -a, a log 
és az ellenőrző parancs kimenetét. Egy kilépett folyamat hibáját nem fogja megjavítani a 
böngésző frissítése.
Docker • Compose • Ellenőrizhető működés 8

### Jegyzet – 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
7. A portnak két oldala van
A konténeren belüli port és a saját gépeden megnyitott port külön fogalom. A 
127.0.0.1:18080:8080 például azt jelenti, hogy a host loopback címének 18080-as portjára 
érkező kapcsolatot a Docker a konténer 8080-as portjára továbbítja. Ettől az alkalmazásnak 
nem kell másik porton figyelnie.
A Dockerfile EXPOSE 8080 sora dokumentálja a tervezett portot; nem publikálja azt a hoston. 
Ezt a docker run -p vagy a Compose ports beállítása teszi meg. A labor a 127.0.0.1 címet 
használja, mert helyi hozzáférést szeretnénk, nem indokolatlanul minden hálózati 
interfészen elérhető demót. [5, 9]
TERMINÁL · BASH
docker port week02-web
curl -fsS "http://localhost:${HOST_PORT}/"
Honnan nézzük a címet?
A localhost jelentése mindig attól függ, hol fut a kliens. A hoston indított curl a host saját 
hálózati nézőpontjából kérdez. Egy elkülönített konténerből indított program a saját 
konténere loopbackjét éri el ugyanazzal a névvel.
Kliens helye A demo webszolgáltatásának címe
Saját gép, curl vagy böngésző http://localhost:8080, illetve a választott HOST_PORT
Később a Compose checker 
szolgáltatás http://web:8080 a közös Compose-hálózaton
A web konténer saját 
healthcheckje http://localhost:8080 ugyanabban a konténerben
A Compose belső hálózatán a szolgáltatásnév ad stabil hivatkozást. A web név a hozzá tartozó 
konténer címére oldódik fel; nem kell változó IP-címet beégetni. A szolgáltatások egymás 
között a konténerportot használják, nem a host számára választott portot. Ezért a 
HOST_PORT=18080 sem írja át a belső URL-t web:18080 címre. [10]
Egy kapcsolat hibájánál először ezt a mondatot fejezd be: „Ez a kliens innen indul, ezt a nevet 
oldja fel, erre a portra kapcsolódik.” Ezzel gyakran hamarabb megvan a hiba oka, mint 
véletlenszerű portcserékkel.
Docker • Compose • Ellenőrizhető működés 9

### Jegyzet – 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
8. Mi marad meg konténercsere után?
Az image fájlrendszer-rétegei nem a futó alkalmazás adatmentései. A konténer saját írható 
rétege a példányhoz tartozik: leállításkor megmarad, eltávolításkor elvész. Ha egy új 
konténert indítunk ugyanabból az image-ből, nem kapja vissza automatikusan az előző 
példányban létrehozott fájlokat. [11]
Tárolási mód Mikor hasznos, és mi a határa?
Saját írható réteg Eldobható futási változások; a példánnyal együtt törlődik.
Bind mount Egy konkrét hostkönyvtár megosztása; a host elérési útjától és jogosultságaitól függ.
Named volume Docker által kezelt adat; a konténernél tovább élhet.
tmpfs Memóriabeli ideiglenes tárolás; nem tartós adatnak való.
A bind mount jó lehet szerkesztett fejlesztői fájlok megosztásához, de közvetlenül hozzáférést 
ad a kijelölt hosttartalomhoz. A volume esetében az alkalmazás nem egy kézzel kiválasztott 
hostútvonalhoz kötődik. Mindkettőnél tudni kell, hová csatoltuk, és ki írhat bele. [12]
Saját, eldobható fájlunk kísérlete
A következő törlés kizárólag az előző fejezetekben létrehozott week02-web példányra 
vonatkozik. Ekkor még nincs volume csatolva hozzá, ezért a benne lévő számláló is elvész. Ez 
ebben a kísérletben szándékos.
TERMINÁL · BASH
docker exec week02-web sh -c \
  'printf "demo\n" > /tmp/ephemeral.txt'
docker exec week02-web cat /tmp/ephemeral.txt
docker diff week02-web
docker rm -f week02-web
docker run -d --name week02-web \
  -p "127.0.0.1:${HOST_PORT}:8080" week02-demo:0.2.0
docker exec week02-web sh -c \
  'test ! -e /tmp/ephemeral.txt && echo EPHEMERAL_OK'
docker rm -f week02-web
Az EPHEMERAL_OK azt jelzi, hogy az új példányban nem található a régi fájl. A legutolsó parancs 
felszabadítja a hostportot a következő Compose-kísérlethez. Egy egyszerű stop–start 
ugyanazon a konténeren nem lett volna bizonyíték a csere utáni adatvesztésre.
Docker • Compose • Ellenőrizhető működés 10

### Jegyzet – 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
9. Compose: a futtatás is leírás
Az egyetlen docker run kapcsolói még áttekinthetők. Több szolgáltatásnál viszont könnyű 
elfelejteni egy portot, változót vagy csatolást. A Compose ezeket deklaratív leírásba rendezi: a 
compose.yaml azt mondja meg, milyen szolgáltatásokból és kapcsolódó erőforrásokból áll az 
alkalmazás. Így a futtatási konfiguráció is átnézhető és verziókövethető. [13]
A demóban a web a számlálót futtatja, a checker pedig egy megadott URL elérhetőségét 
ellenőrzi. Utóbbi a verify profilhoz tartozik, ezért az alapindítás nem tartja folyamatosan 
futva. A run --rm checker később egyszeri ellenőrző példányt indít, majd eltávolítja azt.
A demo beállítása Szerepe
build és args Helyben készül az image; a web verziója buildparaméter.
environment A folyamat futási környezeti változói, például DATA_FILE.
ports Hoston publikált belépési pont a webhez.
volumes: appdata:/data Az alkalmazás adata külön named volume-ba kerül.
read_only és tmpfs: /tmp A web alapfájlrendszere csak olvasható, a kijelölt helyek írhatók.
Indítás ugyanebből a könyvtárból
TERMINÁL · BASH
docker compose config --quiet
docker compose up -d --build --wait --wait-timeout 90
docker compose ps
./scripts/smoke.sh
./scripts/verify-image.sh "$(docker compose images -q web)"
A config --quiet a konfiguráció feldolgozhatóságát ellenőrzi, nem az alkalmazás működését. 
Az up létrehozza a szükséges hálózatot, volume-ot és konténert; a --build kéri az image 
építését. A --wait jelentését a következő fejezetben pontosítjuk. [14]
Az utolsó parancsban azért kérdezzük le a web tényleges image ID-jét, mert a Compose saját 
buildje nem feltétlenül a kézzel megadott week02-demo:0.2.0 tag alatt szerepel. A 
bizonyítéknak arról a csomagról kell szólnia, amelyből ténylegesen fut a vizsgált szolgáltatás.
Az APP_VERSION változót tartsd exportálva a kísérletsor végéig. Egyetlen parancs elé írt 
ideiglenes érték nem marad meg a következő újralétrehozásra; a Compose ilyenkor visszaeshet 
a fájlban megadott dev alapértékre.
Docker • Compose • Ellenőrizhető működés 11

### Jegyzet – 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
10. Running, healthy vagy ready?
Egy elindult folyamat még nem feltétlenül tudja kiszolgálni az alkalmazás valódi feladatát. 
Lehet, hogy a HTTP-port már válaszol, de az adatkönyvtár nem írható. Összetettebb 
rendszerben az adatbázis vagy a sor elérhetősége is hiányozhat. Ezért fontos különválasztani 
a futást, az életjelet és a használatra kész állapotot.
A demo /healthz végpontja azt jelzi, hogy a HTTP-alkalmazás válaszol. A /readyz ennél többet 
vizsgál: létrehoz, majd töröl egy próbaállományt az adatkönyvtárban. Sikertelen 
fájlműveletnél 503-at ad. Ez célzott készenléti próba, de nem helyettesít minden 
alkalmazástesztet; például a párhuzamos számlálás helyességét nem bizonyítja.
Mit néz ténylegesen a healthcheck?
A Compose-fájl a web konténerében futtat Python-alapú HTTP-próbát a 
http://localhost:8080/readyz címre. Ez a localhost helyes használata: a próba és a web 
ugyanabban a konténerben van. A healthcheck neve önmagában nem mondja meg, milyen 
mélységű ellenőrzés történik; ezt a parancs tartalma dönti el.
Beállítás a demóban Jelentés
interval: 2s Az ellenőrzések közötti időzítés beállítása.
timeout: 1s Egy ellenőrzési kísérlet időkorlátja.
retries: 15 Ennyi egymást követő hibás próba után lesz unhealthy.
start_period: 2s Indulási türelmi idő a hibák beszámítása előtt.
TERMINÁL · BASH
docker compose ps
docker compose logs --tail=30 web
curl -fsS "http://localhost:${HOST_PORT}/readyz"
A checker függősége condition: service_healthy, ezért induláskor megvárja a web 
konfigurált healthcheckjének sikerét. Ez nem folyamatos függőségfelügyelet: a web későbbi 
hibája nem állítja automatikusan helyre az összes rá épülő folyamatot. [15]
Hasonlóan, az up --wait healthcheckkel rendelkező szolgáltatásnál annak sikerére vár, 
healthcheck nélkül viszont csak a futó állapotot tudja megvárni. A sikeres indítás tehát 
mindig az elvégzett próbák körében értelmezhető. [14]
Az „unhealthy” nem diagnózis, hanem jelzés. Nézd meg, mit ellenőriz a próba, és melyik feltétele 
hibázott. A hosszabb várakozási idő nem javítja meg az adatkönyvtár rossz jogosultságát.
Docker • Compose • Ellenőrizhető működés 12

### Jegyzet – 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
11. A tartós adat bizonyítása
Most ugyanazt a cserekísérletet végezzük el a számlálóval, de az adata a Compose által csatolt 
appdata named volume-ban van. A program továbbra is a /data/hits.txt útvonalat használja; 
a különbséget a futtatási környezet csatolása adja. Az alkalmazásnak nem kell ismernie a 
volume Docker-oldali nevét.
A bizonyíték két állításból áll: új konténer jött létre, és ugyanaz az adat maradt elérhető. A 
puszta újraindítás az elsőt nem igazolná. A lekérés utáni növekvő szám pedig önmagában 
nem bizonyítja, melyik példány válaszolt.
Feljegyzés, csere, összehasonlítás
TERMINÁL · BASH
curl -fsS "http://localhost:${HOST_PORT}/hits"
docker compose exec web cat /data/hits.txt
docker compose ps -q web
docker compose rm -s -f web
docker compose up -d --wait --wait-timeout 90 web
docker compose ps -q web
docker compose exec web cat /data/hits.txt
curl -fsS "http://localhost:${HOST_PORT}/hits"
Az első lekérés válaszában lévő számot jelöld N-nel. A fájlban ekkor ugyanaz az N szerepel. 
Írd fel a régi konténerazonosítót, majd hasonlítsd össze az újjal: eltérőnek kell lennie. A csere 
utáni fájlolvasás továbbra is N-et ad; az utolsó HTTP-lekérés N+1-et.
Ne feltételezd, hogy N értéke 1. Korábban a smoke teszt már növelte a számlálót, és egy 
korábbi laborból megmaradt volume is tartalmazhat adatot. A kísérlet az érték 
megőrzéséről és az egylépéses növekedésről szól, nem egy előre rögzített indulószámról.
A két leolvasás között ne futtasd a smoke tesztet, és ne frissítsd a /hits oldalt. Ezek újabb 
növelések lennének. A /readyz ellenőrzése ezzel szemben nem változtatja meg a számlálót.
Mit nem garantál a volume?
A named volume élettartama elválhat a konténerétől, de ettől még nem biztonsági mentés. A 
téves fájlírás, a volume törlése vagy a tároló hibája továbbra is veszélyezteti az adatot. A 
perzisztencia azt jelenti, hogy a megjelölt életciklus-eseményt túléli az adat; nem azt, hogy 
minden hibával szemben védett. [11]
A docker compose down alapértelmezésben megtartja ezt a named volume-ot. A down -v 
törölheti: ne használd reflexszerű „javítóparancsként”, különösen ne ismeretlen projekt 
könyvtárából.
Docker • Compose • Ellenőrizhető működés 13

### Jegyzet – 14. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
12. Break/fix: a jó szolgáltatás rossz címe
A hibakeresést most ellenőrzött módon gyakoroljuk: előbb működő állapotot igazolunk, utána 
egyetlen beállítást rontunk el, végül visszaállítjuk. Így nem kell találgatni, hogy több egyidejű 
változtatás közül melyik okozta az eltérést.
A check.py a TARGET_URL környezeti változóban megadott címet kéri le. A jó alapérték 
http://web:8080/readyz. A web a Compose-hálózaton létező szolgáltatás neve; a checker egy 
külön konténerből kapcsolódik hozzá.
Ugyanaz a kliens, egyetlen eltérő célpont
TERMINÁL · BASH
docker compose --profile verify run --build --rm checker
TARGET_URL=http://localhost:8080/readyz \
  docker compose --profile verify run --rm checker
docker compose ps
docker compose --profile verify run --rm checker
Az első és az utolsó futásban CHECK_OK eredményt várunk. A középső parancs szándékosan 
hibás: nem nulla kilépési kód és kapcsolatmegtagadást jelző hibakimenet várható. Ezt ne egy 
minden hibánál megálló szkriptbe másold; terminálban, lépésenként futtasd, és olvasd el a 
kimenetét.
A docker compose ps közben healthy webet mutathat. Ez nem ellentmondás: a kiszolgáló 
megfelelően működik, de a kliens rossz helyre küldi a kérést. A checker saját localhost:8080 
címén nincs webszolgáltatás. A hostport átírása nem változtatja meg ezt a hálózati 
nézőpontot.
Jó cím  › Szándékos hiba  › Visszaállított cím
CHECK_OK  Kapcsolati hiba  CHECK_OK. A kontrollált változó a TARGET_URL, nem az alkalmazáskód.→ →
A változó a második parancs elé írva csak arra az egy futásra érvényes, ezért a harmadik 
checkerindítás ismét az alapértéket használja. Nem kell átírni a repository fájlját. Ez itt 
tudatos ideiglenes felülbírálás; a buildverzió tartós exportálása más célt szolgált.
A run --rm eltávolítja a befejezett egyszeri konténert. A checker hibájának bizonyítéka ezért a 
futtatás közben kapott terminálkimenet; a már törölt példány logját utólag nem lehet ugyanígy 
lekérni.
Docker • Compose • Ellenőrizhető működés 14

### Jegyzet – 15. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
13. CloudTasks: amikor rendszer lesz 
belőle
A kis demó után a reference-app CloudTasks alkalmazása mutatja meg, hogyan kapcsolódnak 
a fogalmak több komponenshez. Ez oktatói bemutató, nem új kötelező hallgatói megvalósítás. 
A böngészőből feladatot hozunk létre, és megfigyeljük annak feldolgozását.
Komponens Feladata
Frontend / Nginx A böngészős felület és az API felé továbbított kérések.
API Feladat létrehozása, lekérdezése és sorba helyezése.
PostgreSQL A feladatok és állapotuk tartós tárolása.
Redis A feldolgozásra váró feladatazonosítók sora.
Worker A sorból kapott feladat feldolgozása, állapotfrissítés az adatbázisban.
A böngésző a frontenden keresztül éri el az API-t. Az API először queued állapotú rekordot ír 
PostgreSQL-be, majd az azonosítót Redisbe teszi. A worker kiveszi a sorból, és feldolgozás 
után done állapotot ír az adatbázisba. A sor tehát nem ugyanazt a feladatot látja el, mint a 
tartós adattár.
Biztonságos váltás a demóról
A következő parancsokat még a 02/demo-repo könyvtárból kezdjük. A két alkalmazás egyaránt 
használhatja a host 8080-as portját; előbb állítsuk le a kis demót. A referenciaalkalmazásnak a 
8080 és 8081 port is kell.
TERMINÁL · BASH
docker compose down
cd ../../reference-app
docker compose up -d --build --wait --wait-timeout 120
./scripts/smoke.sh
curl -fsS http://localhost:8081/readyz
A felület a http://localhost:8080 címen nyitható meg. Hozz létre egy felismerhető nevű 
feladatot, és frissítéssel figyeld meg a done állapotot. A smoke teszt a létrehozást és listázást 
vizsgálja, nem várja meg a worker befejezését. Az API Compose-healthcheckje itt /healthz; 
a /readyz külön adatbázis- és Redis-kapcsolatot is ellenőriz. A sikeres --wait ezért nem 
bizonyítja önmagában a teljes feldolgozási utat.
A PostgreSQL adata volume-ban marad, a referencia Redis-konfiguráció viszont kikapcsolja a 
lemezes perzisztenciát. Sorvesztés és az adatbázisírás–sorba helyezés közötti hiba lehetséges. Ez 
oktatási rendszer, nem kész üzemi megbízhatósági minta; az alapjelszó is kizárólag helyi 
demóhoz való.
Docker • Compose • Ellenőrizhető működés 15

### Jegyzet – 16. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
14. Bizonyíték, AI-review és lezárás
Az óra végén nem a begépelt parancsok számát foglaljuk össze, hanem azt, hogy mit tudunk 
igazolni. A jó bizonyítékból kiderül a kiinduló állapot, a változtatás, a megfigyelés és a levont 
következtetés. Egy terminálkép önmagában kevés, ha nem látható, melyik image-et vagy futó 
példányt vizsgáltuk.
Állítás A laborban hozzá tartozó bizonyíték
Forrásváltozásnál megmarad a 
megfelelő cache Saját komment + buildkimenet, pip-lépésnél CACHED.
A folyamat nem root Tényleges image ID, NON_ROOT_OK, UID 10001.
A példány saját fájlja eldobható Konténercsere és EPHEMERAL_OK.
A volume túléli a cserét Eltérő konténer-ID, megőrzött N, majd N+1.
A hiba oka a kliens célcíme Jó–rossz–jó checkerfutás és a hálózati nézőpont magyarázata.
A saját munkapéldányodban hozz létre REPORT.md fájlt a 02/LABOR.md bizonyítéktáblája 
alapján. A hosszú nyers log helyett a releváns részletet és annak értelmezését őrizd meg. Ne 
írj olyat, hogy „biztonságos”, ha csak a felhasználói azonosítót ellenőrizted; fogalmazd meg az 
igazolt, szűkebb állítást.
Az AI itt reviewer, nem a mérés helyettesítője
A Dockerfile.bad és a működő Dockerfile összehasonlításához kérhetsz AI-segítséget. Például: 
„Ne módosíts fájlt. Javasolj legfeljebb öt változtatást; mindegyikhez írd le a mechanizmust, a 
kompromisszumot és egy futtatható ellenőrzést.” A választ vessük össze a tényleges builddel 
és futással. A kisebb alapimage vagy a multi-stage build önmagában nem elégséges indoklás.
Hozz létre AI-NOTES.md fájlt is: legalább egy elfogadott és egy elutasított javaslatot indokolj 
meg benne. Valódi titkot ne adj át az AI-nak. A rossz Dockerfile-ban szereplő demonstrációs 
jelszó a hibás mintát mutatja; nem követendő konfiguráció.
Leállítás adatvesztés nélkül
Ha végigmentél a CloudTasks-bemutatón, jelenleg a reference-app könyvtárban vagy. Innen 
az alábbi lezárás mindkét bemutató named volume-ját megtartja. Ha kihagytad a bemutatót, 
maradj a demo könyvtárában, és csak ott futtasd a down parancsot, majd töröld a két exportot.
TERMINÁL · BASH
docker compose down
cd ../02/demo-repo
docker compose down
unset HOST_PORT APP_VERSION
A takarítás is hatókörrel rendelkező művelet. Ehhez a laborhoz nem kell általános prune, és nem 
szükséges volume-ot törölni. A következő futáskor a megmaradt számlálóadat nem hiba.
Docker • Compose • Ellenőrizhető működés 16

### Jegyzet – 17. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
15. Érted is? Önellőrző kérdések
Próbálj először parancslista nélkül válaszolni. Egy jó válasz megnevezi az érintett objektumot 
vagy hálózati nézőpontot, és azt is, mivel ellenőriznéd az állításodat. Ezek tanulást segítő 
kérdések, nem új pontozott beadandók.
Hat kérdés a lényeghez
1. Újraépítetted a week02-demo:0.2.0 image-et, de a régi konténer ugyanazt válaszolja, mint 
előtte. Miért nem meglepő ez?
2. A server.py egy kommentje változott. Miért helyes eredmény, ha a forrásmásolás újrafut, 
de a függőségek telepítési lépése cache-ből jön?
3. A hoston 18080-ra állítottad a portot. A checker célcíme http://web:8080/readyz maradjon, 
vagy ezt is át kell írni? Miért?
4. A számláló stop–start után megmaradt. Ez bizonyítja-e, hogy volume-ban van az adat? 
Milyen erősebb kísérletet végeznél?
5. A docker compose up --wait sikerült. Kijelenthető-e, hogy a CloudTasks worker biztosan 
feldolgozott egy feladatot?
6. Konténercsere előtt 12-t olvastál ki a számlálóból, utána az első /hits válasz 14. Feltétlenül 
hibás a volume-kezelés?
Válaszvázlatok
1. A build új csomagot készít, nem cseréli le a futó példányt. A régi konténer a létrehozásakor 
kiválasztott image-ből indult. Új példány és a tényleges image ID ellenőrzése szükséges; a tag 
ugyanaz maradhatott.
2. A függőségleírás külön, a forrás előtt kerül a buildbe. A forrás módosítása a későbbi lépést 
érinti. A mechanizmust a buildkimenet igazolja; az üres függőséglista miatt itt nem 
sebességnyereséget mérünk.
3. Maradjon web:8080: a checker a belső hálózaton, a konténerporton kapcsolódik. A 18080 a 
hostról érkező kapcsolat belépési pontja. A két cím két külön nézőponthoz tartozik.
4. Nem: a konténer saját írható rétege is túléli a leállítást. Távolítsd el a saját tesztpéldányt, 
hozz létre újat ugyanazzal a volume-mal, majd igazold az eltérő konténer-ID-t és a megőrzött 
adatot.
5. Nem. A konfigurált állapotellenőrzések teljesültek, de ez nem a teljes üzleti folyamat tesztje. 
Hozz létre egy felismerhető feladatot, és figyeld meg, hogy eljut-e a done állapotig.
6. Nem feltétlenül. Egy közbeiktatott smoke teszt vagy böngészős lekérés is növelhette a 
számot. Először a kísérlet lépéseit és a közbenső kéréseket vizsgáld; a /hits ebben a demóban 
nem passzív leolvasás.
Docker • Compose • Ellenőrizhető működés 17

### Jegyzet – 18. oldal

FELHŐ ÉS DEVOPS ALAPOK 02 / HALLGATÓI JEGYZET
16. Fogalmi kapaszkodók és források
Fogalom Rövid emlékeztető
Build context A build rendelkezésére bocsátott fájlok köre.
Runtime konfiguráció Az induló folyamat beállításai; nem mindegyik igényel új image-et.
Ephemerális állapot Olyan adat, amelynek elvesztése az adott életciklusban elfogadható.
Readiness Megadott feltételek szerinti használatra kész állapot.
Verification Megismételhető ellenőrzés egy pontosan megfogalmazott állításhoz.
A kurzuscsomagban
A heti 02/README.md a tanulási célokat, a 02/LABOR.md a részletes munkamenetet tartalmazza. A 
02/demo-repo/README.md az alkalmazás szerződését írja le. A saját munkapéldányban 
létrehozandó REPORT.md és AI-NOTES.md a bizonyítékokat és a döntéseket rögzíti. A külön 
CloudTasks-minta a reference-app könyvtárban található; a C1 leírása a challenges/01-
compose mappában van.
A már meglévő 02/onallo-feladat.md a runtime HIT_STEP bővítést adja továbbgyakorlásra, 
külön pont és határidő nélkül. A cél pozitív egész lépésköz (alapérték: 1), hibás értéknél 
egyértelmű indulási hiba, valamint konfigurációváltás ugyanabból az image-ből, az adat 
megőrzésével. A baseline ezt még nem tudja; a jelen jegyzet kísérletei a változatlan 
alapalkalmazáshoz tartoznak.
Hivatalos háttérolvasmányok
A fogalmi állításokat a Docker dokumentációja, a konkrét kísérleteket a kurzus aktuális 
forráskódja alapozza meg. A hivatkozások a szövegben kattinthatók; az alábbi címek az 
eredeti dokumentációhoz vezetnek. Ellenőrzés: 2026. szeptember 7.
[1] Docker overview – architektúra és alapfogalmak
[2] What is a container? – konténer és virtuális gép
[3] Docker Desktop FAQ – a Linux virtuális gép szerepe
[4] docker image pull – tagek és digest szerinti hivatkozás
[5] Dockerfile reference – az utasítások jelentése
[6] Build context – bemenetek és dockerignore
[7] Build cache invalidation – a cache érvénytelenedése
[8] Multi-stage builds – build és runtime szétválasztása
[9] Running containers – futtatás és jogosultságok
[10] Networking in Compose – service-nevek és portok
[11] Volumes – adatok élettartama és kezelése
[12] Bind mounts – hostkönyvtárak csatolása
[13] How Compose works – az alkalmazásmodell
[14] docker compose up – indítás és várakozás
[15] Control startup order – healthy függőségek
Docker • Compose • Ellenőrizhető működés 18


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


