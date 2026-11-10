# 1. gyakorlat – Git és AI-támogatott fejlesztés

> Ez a fájl az adott gyakorlat jegyzetének és prezentációjának összevont, géppel olvasható változata. A teljes tananyag közvetlenül ebből a Markdown-fájlból olvasható; az eredeti PDF-ek a `..` könyvtárban maradnak hivatkozási alapként.

## Források

- Jegyzet: [`1. gyakorlat - Git és AI-támogatott fejlesztés - jegyzet.pdf`](../1. gyakorlat - Git és AI-támogatott fejlesztés - jegyzet.pdf)
- Prezentáció: [`1. gyakorlat - Git és AI-támogatott fejlesztés - prezentáció.pdf`](../1. gyakorlat - Git és AI-támogatott fejlesztés - prezentáció.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet – 1. oldal

FELHŐ ÉS DEVOPS ALAPOK
01 / SYLLABUS
Kis változtatás.
Érthető történet.
Bizonyított működés.
DevOps-szemlélet, Git és tudatos AI-használat
Egy apró címnormalizáló példáján tanuljuk meg, hogyan lesz a fejlesztési igényből 
ellenőrizhető változtatás. Nem parancsokat gyűjtünk: a döntések, a tesztek és a 
visszajelzések összefüggését értjük meg.
Megértés  › Változtatás  › Bizonyíték
Működő kiindulópont • Kis, átnézhető diff • Megismételhető ellenőrzés
Hallgatói tanulási útmutató
Az 1. gyakorlat aktuális diasorához és feladataihoz
2026. őszi félév • Szövegváltozat: 2026. szeptember 7.
2026 ŐSZ  •  1. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ

### Jegyzet – 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
Hogyan használd ezt a jegyzetet?
Ez a syllabus az első gyakorlat magyarázó tanulási útmutatója. Akkor is követhető, ha az 
óráról hiányoztál, de nem helyettesíti a saját kísérleteket. Olvasás közben időnként állj meg, 
fogalmazd meg a várt eredményt, és csak utána futtasd a példát. A cél az, hogy ne csupán 
végrehajts egy parancsot, hanem el tudd mondani, milyen állapotot változtatott meg, és mit 
bizonyított.
A történetünk egy apró Python-függvény köré épül. A normalize_title() felhasználói címeket 
készít elő, és most új feltételt kap: ne engedjen át sortörést. Ez elég kicsi feladat ahhoz, hogy a 
teljes változást átlásd, mégis megmutatja a professzionális munkavégzés lényegét: ismert 
kiindulópont, megfogalmazott igény, célzott teszt, minimális javítás, ellenőrzött történet és 
indokolt AI-használat.
Olvasási térkép
Fejezet Erre a kérdésre keresünk választ
1. DevOps-szemlélet Miért nem elég, hogy a kód a gépemen működik?
2. A Git állapotmodellje Hol van most a változtatásom?
3. Branch és commit Hogyan lesz a munkából érthető történet?
4. Projekt és környezet Mit kaptam, és honnan tudom, hogy működik?
5–6. Szerződés és teszt Mit kell megváltoztatni, és hogyan bizonyítom?
7–9. Review, AI, hibakeresés Mi alapján fogadok el egy javítást?
10–11. Önellenőrzés és 
fogalomtár Át tudom vinni a tudást új helyzetre?
Előismeret: fájlok és könyvtárak kezelése, egyszerű terminálhasználat, függvények és 
feltételek alapszintű ismerete. Docker, adatbázis, cloud account vagy fizetős AI az első heti 
feladathoz nem kell. Az ismeretlen angol kifejezésekhez a 11. fejezet ad kapaszkodót.
Hol helyezkedik el ez a félévben?
A heti alapfeladat és a challenge nem ugyanaz. A C1 az első két hét Git-, Docker- és Compose-
anyagára épül, határideje 2026. október 4., vasárnap 23:59. A kurzusban a challenge-ek 60, 
az egyéni projekt további 60 pontot érnek; mindkettőből külön legalább 30 pont kell. A 14. 
heti CooSpace-védés challenge-enként legalább 50% helyes válasszal érvényesíti az adott 
beadás pontját; külön védéspont nincs. Sikertelen blokk esetén csak annak a challenge-nek a 
pontszáma lesz nulla.
A projektnek egy végleges beadása van: 2026. december 13. 23:59. Projektbemutató és első 
heti részbeadás nincs. Ez a jegyzet nem állapít meg új követelményt vagy határidőt; a teljes 
szabályozást az ERTEKELES.md, HATARIDOK.md és PROJEKT.md tartalmazza.
Amit a végére tudnod kell: egy kis változtatás szándékát, kockázatát és ellenőrzését a saját 
szavaiddal megmagyarázni — akkor is, ha a kód megírásában AI segített.
DevOps • Git • AI-assisted engineering 2

### Jegyzet – 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
1. DevOps: a változtatás egész útjáért 
felelünk
Képzeld el, hogy kijavítasz egy hibát, a program pedig a saját gépeden már helyesen működik. 
Elkészültél? A felhasználó szempontjából még nem: a módosításnak el kell jutnia a közösen 
használt változatba, ellenőrizhetően ki kell adni, majd működés közben is figyelni kell a 
hatását. A DevOps-szemlélet ezt az összefüggő utat tekinti a munka tárgyának. Nem egyetlen 
eszközt vagy mindenért egyedül felelős munkatársat jelent.
A megközelítés közösségi történetének fontos állomása a 2009-es genti DevOpsDays. Ez nem 
egy szakma hivatalos „születésnapja”: az elnevezés, a munkamódszer és a munkakörök 
fokozatosan alakultak ki. A kurzusban ennél fontosabb a probléma, amelyre választ adnak: 
hogyan lehet a fejlesztés, a tesztelés és az üzemeltetés között a változást és a visszajelzést 
megbízhatóan továbbítani? [1]
Miért számít a kiadások gyakorisága?
Egy szemléltető, nem valós terméknaptárban hétfőn az 1.4.0 új funkciót hoz, szerdán az 
1.4.1 javít egy hibát, pénteken az 1.4.2 további korrekciót ad. Ha minden lépés kézi 
emlékezetre épül, hamar bizonytalanná válik, melyik forrást teszteltük, mi került ki, és mire 
állhatunk vissza. A verziószám önmagában nem bizonyíték: hozzá kell tudni kötni a forrást, 
az ellenőrzés eredményét és a kiadott csomagot.
A Git ezért már az első héten DevOps-eszköz: összekapcsolja a változtatást annak történetével. 
A teszt gyors visszajelzést ad a viselkedésről. A későbbi CI ugyanennek az ellenőrzésnek az 
automatizált, közös környezetben futó változata lesz. Nem kell ma pipeline-t építenünk 
ahhoz, hogy ezt a logikát már most gyakoroljuk.
Igény  › Kis változtatás 
›
Ellenőrzés  › Kiadás  › Megfigyelés
A megfigyelésből új kérdés, teszt vagy következő változtatás születik.
Három elv, amely a kis laborban is működik
Flow — áramlás: a munkát kis, áttekinthető egységekben visszük előre. Ha egyszerre 
validálunk, formázunk, átnevezünk és új függőséget vezetünk be, az ellenőrzés nehezebb lesz. 
A kis változtatás könnyebben review-zható, vagyis érdemben átnézhető.
Feedback — visszajelzés: minél korábban legyen releváns jelünk. Egy célzott teszt néhány 
pillanat alatt megmutathatja, hogy a sorvégi sortörés még átjut. Ez pontosabb információ, 
mint az, hogy „a program fut”. Learning — tanulás: a megtalált hiba után maradjon jobb 
teszt vagy érthetőbb dokumentáció, ne csak egy átmenetileg zöld állapot.
Ha öt perc módosítás két napig vár ellenőrzésre, a gépelés gyorsítása nem oldja meg az 
átfutási problémát. Ugyanezért nem teszünk minden heti eszközt kötelezően ugyanabba a 
projektbe: a technika akkor hasznos, ha valódi kockázatot, várakozást vagy ismétlődő kézi 
munkát csökkent.
DevOps • Git • AI-assisted engineering 3

### Jegyzet – 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
2. Git: négy hely, négy külön kérdés
A fájl mentése és a változtatás verziókövetése nem azonos. A szerkesztőben elmentett 
tartalom a munkafában van. A következő commit tartalmát külön választod ki a staging 
area, más néven index segítségével. A commit lezárt állapotot rögzít a helyi repositoryban. A 
remote pedig egy másik repository, amelyhez például megosztás céljából kapcsolódsz. A Git 
alapvetően állapotképekben gondolkodik; a diff két kiválasztott állapot különbségét mutatja. 
[2]
Munkafa  › Staging area  › Helyi történet  › Remote
Szerkesztés után: git add • majd git commit • szükség esetén git push
Hely Mit jelent? Mit kérdezz magadtól?
Munkafa A fájlok mostani tartalma Pontosan mit szerkesztettem?
Index A következő commitba kiválasztott állapot Ezt akarom rögzíteni?
Helyi történet A már elkészült commitok Melyik döntés mikor került be?
Remote Másik, gyakran megosztott repository A többiek már elérik ezt a commitot?
A git add a megadott fájl aktuális tartalmát teszi az indexbe. Ha ezután újra szerkeszted a 
fájlt, az új módosítás nem kerül automatikusan az előkészített változatba. Ezért egyetlen 
fájlnak lehet egyszerre staged és unstaged eltérése. Az ismételt git add már az újabb 
tartalmat választja ki. [3]
A status és a diff együtt ad tájékozódást
A git status megmutatja, mely fájlok újak, módosultak vagy előkészítettek. A sima git diff a 
munkafa és az index között hasonlít; a git diff --cached az index és az aktuális commit 
között. Ha mindent stage-eltél, a sima diff üres lehet, miközben a következő commit jelentős 
változást tartalmaz. Egy még nem követett fájl tartalmát a sima diff általában nem sorolja fel: 
ehhez előbb a statusban kell észrevenned, majd megnyitnod. [4, 5]
TERMINÁL · BASH
git status
git diff
git add test_app.py
git diff --cached
Képzelj el két új tesztet: az egyiket már stage-elted, a másikat csak utána írtad meg. Melyiket 
rögzítené most a commit? Csak az előkészített állapotot. Ez nem kellemetlen kivétel, hanem az 
index értelme: te határozod meg a következő változtatás határát.
A git commit helyben rögzít; nem tölt fel és nem telepít. A git push megosztja a commitokat, de 
nem bizonyítja, hogy a változtatás helyes. Az ellenőrzés és a publikálás két külön döntés.
DevOps • Git • AI-assisted engineering 4

### Jegyzet – 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
3. A branch és a commit egy érvelés 
szerkezete
A branch egy külön fejlesztési irányt jelöl. Nem teljes projektmásolatot kell kézzel készítened: 
ugyanabban a repositoryban dolgozol, de egy megnevezett változtatáshoz tartozó történetet 
építesz. A git switch -c új branchet hoz létre, és át is vált rá. A nevet a célhoz kösd, ne az 
éppen használt géphez vagy a „végleges” szóhoz. [6]
TERMINÁL · BASH
git status
git switch -c feat/hallgato-multiline-title
A példában a hallgato részt a saját azonosítódra cseréld. Branchváltás előtt értsd a munkafa 
állapotát: az új branch nem tünteti el az ismeretlen helyi módosításokat, és önmagában nem 
választja külön a már összekevert munkát.
Egy commit egy világosan elmondható szándék
A commit nem egyszerűen „mentés”, hanem később megvizsgálható állítás. Jó cím esetén egy 
mondatban elmondható, miért létezik. Az első heti önálló feladat három commitja ezért 
különíti el a kívánt viselkedést, annak megvalósítását és a bizonyíték dokumentálását. A 
commit az indexben kiválasztott állapotot rögzíti; ne hagyatkozz pusztán a címére, a 
tartalmát is ellenőrizd. [7]
Commit Mit fejez ki?
test: reject multiline 
titles Megmutatja, melyik új elvárás még nem teljesül.
fix: validate line breaks 
before trimming A legkisebb javítással teljesíti az elvárást.
docs: record verification 
and AI review Elmondja a döntést és a futtatott ellenőrzést.
Ebben a tanulási feladatban az első commit szándékosan piros tesztet tartalmaz. Ezzel 
megmutatjuk, hogy a teszt a javítás nélkül valóban hibát jelez. Ez nem általános 
csapatszabály: más projektek minden közös commitra zöld ellenőrzést várhatnak. Az ilyen 
köztes tanulási állapotot ne keverd a kiadásra kész főággal.
Mi a pull request hozzáadott értéke?
A pull request, röviden PR, nem Git-állapot és nem maga a branch. A tárhelyszolgáltató 
felülete, ahol a módosítás szándéka, diffje, ellenőrzései és kérdései együtt áttekinthetők. 
Egyéni munkában is hasznos ez a gondolkodás: a self-review során úgy nézed át a saját 
diffedet, mintha valaki másnak kellene megértenie.
A nagy, vegyes módosítás visszavonása a jó részeket is érintheti. A kis commit ezért nem 
pusztán esztétika: segít eldönteni, mi okozott egy regressziót, és melyik döntést kell 
felülvizsgálni. A cél nem a lehető legtöbb commit, hanem az érthető, indokolható 
változtatástörténet.
DevOps • Git • AI-assisted engineering 5

### Jegyzet – 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
4. Ismerd meg a projektet, mielőtt javítasz
A heti demo-repo nem webalkalmazás. Nem kell hozzá HTTP-végpontot, Docker-containert 
vagy adatbázist indítanod. Az app.py tartalmazza a címnormalizálót, a test_app.py a 
viselkedés ellenőrzéseit, a requirements-dev.txt pedig a teszteléshez szükséges pytest 
függőséget. A kis méret szándékos: most nem az alkalmazás architektúrájának összetettsége, 
hanem a változtatás minősége a tanulási cél.
Az eredeti függvény a bemenetet szöveggé alakítja, levágja a szélső whitespace-t, majd hibát 
jelez, ha a megmaradó cím üres vagy 120 karakternél hosszabb. A belső szóközöket még nem 
vonja össze. A sortörés elutasítása sem kész funkció: ezt kell bevezetni.
A saját környezet és az ismert kiindulópont
Az oktatótól kapott gyakorlórepository saját példányában dolgozz, abban a mappában, ahol 
az app.py található. A klónozás címét az oktató adja; ezt a jegyzet nem helyettesíti kitalált 
URL-lel. Ha ZIP-et kaptál és nincs Git-történet, előbb a kijelölt Git-repositoryt vagy az 
inicializálás módját egyeztesd, ne a teljes tananyaggyökérben kezdj véletlen repositoryt 
létrehozni.
Linuxon, macOS-en vagy megfelelő Bash-környezetben:
TERMINÁL · BASH
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m pytest -q
A virtuális környezet elkülöníti a projekt Python-csomagjait más munkáidtól; nem virtuális 
gép és nem container. Aktiválás után a python -m pip és a python -m pytest ugyanahhoz a 
kiválasztott interpreterhez kapcsolódik. Windows PowerShellben a létrehozás tipikusan py -m 
venv .venv, az aktiválás pedig .\.venv\Scripts\Activate.ps1. Ha az aktiválás tiltott, a fenti 
telepítési és tesztparancsban a python helyett közvetlenül a .\.venv\Scripts\python.exe 
útvonalat használd. Emiatt nem kell rendszerszinten fellazítani a házirendet. [8]
A változatlan starterben három teszt sikeres. Ezt nevezzük baseline-nak: ismert kiinduló 
állapotnak, amelyhez a változtatást viszonyítjuk. Ha ModuleNotFoundError miatt nincs 
tesztfutás, még nem az alkalmazás új követelménye bukott meg. Előbb a környezetet és a 
munkakönyvtárat kell ellenőrizni.
A zöld baseline nem azt jelenti, hogy a program hibátlan. Azt jelenti, hogy az eddig megírt három 
ellenőrzés az aktuális környezetben teljesül. Az új igényhez új bizonyíték kell.
DevOps • Git • AI-assisted engineering 6

### Jegyzet – 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
5. A feladatból viselkedési szerződés lesz
A változtatási igény egyszerű: a cím később egysoros felületen jelenik meg, ezért bármely \n 
vagy \r karakter jelenléte ValueError kivételt okozzon. A „bármely” itt fontos: a karakter 
lehet középen, az elején vagy a végén. A többi, már elvárt viselkedés maradjon meg. Nem az a 
cél, hogy a sortörést eltüntessük, hanem az, hogy az ilyen bemenetet elutasítsuk.
Mielőtt implementációt választasz, fordítsd a mondatot példákká. A következő táblázatban a 
backslash-sel írt jelölések Python-stringekben tényleges vezérlőkaraktereket jelentenek, nem 
két külön, látható karaktert.
Bemenet Elvárt eredmény Mit véd a példa?
'  demo  ' 'demo' A korábbi szélső tisztítás megmarad.
'Release\ncandidate' ValueError A belső sortörés tiltott.
'Release\rcandidate' ValueError Nem csak a \n karakterre figyelünk.
'\nRelease' ValueError Az elején sem tűnhet el nyomtalanul.
'Release\r\n' ValueError A sorvégi és CRLF eset is tiltott.
' ' ValueError Az üresre tisztított cím továbbra is hibás.
'x' * 120 120 karakteres cím A felső határ még megengedett.
'x' * 121 ValueError A felső határ túllépése hibás.
Miért veszélyes a műveletek sorrendje?
A Python strip() argumentum nélkül a szöveg két széléről whitespace-karaktereket távolít el. 
Ebbe a sortörés is beletartozik. Ha előbb levágod a sorvégi \n-t, majd csak utána keresel 
sortörést, a vizsgált szöveg már elvesztette a szabálysértés bizonyítékát. A program akár 
zöldnek is tűnhet, ha a teszted csak a szöveg közepére helyezte a sortörést. [9]
A megoldás gondolati sorrendje ezért: szöveggé alakítás; a tiltott karakterek keresése az 
eredeti szöveges értékben; szélső whitespace eltávolítása; üresség és hossz ellenőrzése. A 
meglévő str(value) viselkedését nem változtatjuk meg mellékesen például kizárólag stringet 
elfogadó interfésszé.
Az invariáns olyan szabály, amelynek a változtatás után is teljesülnie kell. Itt ilyen az üres 
cím tiltása és a 120 karakteres határ. A jó tesztkészlet nemcsak az újdonságot mutatja meg, 
hanem azt is megakadályozza, hogy a javítás közben elrontsunk valamit, ami korábban már 
működött.
DevOps • Git • AI-assisted engineering 7

### Jegyzet – 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
6. A teszt előbb kérdez, a javítás utána 
válaszol
A teszttel vezérelt kis ciklusban először megmutatod a hiányzó viselkedést, majd a legkisebb 
változtatással teljesíted. A piros teszt akkor hasznos, ha a várt okból piros: itt azért, mert nem 
keletkezik ValueError. Egy elírt import miatti hiba nem bizonyítja a sortöréskezelés hiányát.
A következő mintát az eredeti test_app.py végére illesztheted; a fájl már importálja a pytestet 
és a függvényt. A paraméterezés ugyanazt az ellenőrzést több bemenetre futtatja. A 
pytest.raises azt vizsgálja, hogy a blokkban a megadott kivétel bekövetkezik-e. [10]
PYTHON
@pytest.mark.parametrize("raw", [
    "Release\ncandidate", "Release\rcandidate",
    "\nRelease", "Release\n", "\rRelease", "Release\r",
])
def test_line_break_rejected(raw):
    with pytest.raises(ValueError):
        normalize_title(raw)
TERMINÁL · BASH
python -m pytest -q test_app.py -k line_break
A változatlan starteren mind a hat új eset elbukik: a függvény nem utasítja el őket. Nézd meg 
a hibaüzenetet, mentsd a lényegi kimenetet, majd a tesztet külön commitban rögzítsd. Az 
alábbi implementáció magyarázó minta, nem előre beépített starterfunkció:
PYTHON
def normalize_title(value):
    value = str(value)
    if "\n" in value or "\r" in value:
        raise ValueError("title must be a single line")
    value = value.strip()
    if not value or len(value) > 120:
        raise ValueError("title must contain 1..120 characters")
    return value
Most ismét a célzott ellenőrzés következik, utána a teljes python -m pytest -q. Ha csak ezt a 
hat esetet adtad a három eredetihez, kilenc tesztnek kell sikerülnie. Saját további tesztekkel 
a darabszám más lehet; a lényeg a releváns lefedettség, nem egy szám reprodukálása.
Piros  minimális javítás  zöld. Ez a sorrend bizonyítja a teszt érzékenységét. A teljes tesztfutás → →
pedig a korábban rögzített viselkedést is ellenőrzi, nem csak az új esetet.
DevOps • Git • AI-assisted engineering 8

### Jegyzet – 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
7. A diff és a jelentés együtt teszi 
átadhatóvá a munkát
A működő kód még nem feltétlenül jól átadható változtatás. Az olvasónak látnia kell a célt, a 
változás határát és a bizonyítékot. A diff-review ezért négy kérdést tesz fel: mit javítunk; 
mely sorok szükségesek ehhez; milyen viselkedést kockáztatunk; és melyik ellenőrzés bukna 
el a javítás nélkül?
Az első heti funkcionális módosítás az app.py és test_app.py fájlokra korlátozódik. A 
REPORT.md és AI-NOTES.md külön dokumentáció; ezek nem új alkalmazásfunkciók. A teljes 
repository átformázása, egy új keretrendszer vagy a függőségek indokolatlan frissítése nem 
segítene a sortöréses követelmény bizonyításában.
Mit ellenőrizz commit előtt?
TERMINÁL · BASH
git status
git diff --check
git diff
git diff --cached --check
git diff --cached
python -m pytest -q
A --check formai eltéréseket, például bizonyos whitespace-hibákat jelez, nem üzleti 
helyességet. A két diff a még nem stage-elt és a már kiválasztott változtatást külön mutatja. 
Előfordulhat, hogy a teszt zöld, de egy fölöslegesen módosított fájlt is előkészítettél: ezt a teszt 
nem feltétlenül veszi észre, a review igen. [4, 5]
A teszt- és implementációs commitot az adott lépésnél, a megfelelő fájl tudatos git add 
kiválasztása után készítsd el. Ne a munka legvégén próbáld emlékezetből eljátszani a piros 
állapotot. A három commit együttes rövid áttekintéséhez használható a git log -3 --oneline 
--stat; egy konkrét commit részleteit a git show mutatja meg.
Például a teszt elkészítése és kipróbálása után, még az implementáció előtt:
TERMINÁL · BASH
git add test_app.py
git diff --cached
git commit -m "test: reject multiline titles"
REPORT: nem napló, hanem rövid mérnöki érvelés
Problem: „A sorvégi sortörés a tisztítás során eltűnt, ezért a tiltott cím átjutott.” Decision: „Az 
ellenőrzést az eredeti szöveges értéken végezzük.” Fix: „Külön guard került a strip elé; a 
hossz- és ürességfeltétel változatlan.” Verification: „A hat új teszt előtte elbukott, utána a 
teljes kilences készlet sikeres.” Ezt saját, tényleges kimenettel támaszd alá, ne mintaszöveget 
adj be mért eredményként.
Az AI-NOTES.md ehhez képest egy döntés nyomát őrzi: mi volt a javaslat, elfogadtad-e, miért, és 
mi ellenőrizte. Nem kell többoldalas beszélgetést bemásolni. Egy konkrét, bizonyítékkal 
összekötött elutasítás többet ér, mint sok általános mondat arról, hogy „az AI segített”.
DevOps • Git • AI-assisted engineering 9

### Jegyzet – 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
8. AI-val dolgozni: gyorsabb segítség, 
változatlan felelősség
Az AI jól használható egy ismeretlen repository feltérképezésére, tesztötletek gyűjtésére és a 
diff kérdésalapú átnézésére. Ettől azonban még nem lát automatikusan minden fájlt és 
környezeti feltételt. Kérdezz rá, mely állítását vezeti le a forrásból, és melyiket feltételezi. Ha 
például webszervert javasol indítani ehhez a feladathoz, a repository tartalma azonnal cáfolja 
a tanács relevanciáját.
Chat és coding agent: nem ugyanaz a hozzáférés
A beszélgetős felületen jellemzően te adod át a vizsgálandó részleteket. Egy coding agent 
megfelelő engedélyekkel fájlokat olvashat, szerkeszthet és parancsokat futtathat. Emiatt 
nemcsak a válasz szövegét, hanem a műveletek hatókörét is szabályozni kell. A konkrét 
lehetőséget mindig a használt környezet és jogosultság határozza meg; az „agent” elnevezés 
önmagában nem garancia semmilyen képességre.
Az AI-val programozás ebben a laborban azt jelenti, hogy az eszköz a te munkádat segíti. Az 
AI/agent programozása másik feladat: ott a készülő alkalmazás hív modelleket vagy 
eszközöket. Most nincs szükség ilyen alkalmazás vagy API-integráció beépítésére. A kurzus 
hozzáférési lehetőségeit az oktató külön, frissíthető listában tartja nyilván; ez a jegyzet nem 
rögzít változó árakat és kvótákat.
Először megértést kérj, aztán változtatást
PROMPTMINTA
Térképezd fel az app.py és test_app.py működését.
Cél: minden \n és \r karaktert tartalmazó cím elutasítása.
Most ne módosíts fájlt. Ne adj új függőséget.
Nevezz meg három peremesetet és egy sorrendi kockázatot.
Válaszd külön a kódból bizonyítható tényt és a feltételezést.
Adj célzott tesztötletet, a javítás előtti várt eredménnyel.
Ez a prompt nem varázsformula. Azért hasznos, mert kijelöli a kontextust, a célt, a 
megengedett műveletet és az ellenőrzés igényét. Ha később implementációt kérsz, külön 
engedélyezd azt a két kijelölt fájlra, majd a teljes diffet olvasd el.
Egy tipikus hibás javaslat: „Tisztítsuk a szöveget strip()-pel, utána keressünk sortörést.” A 
sorvégi negatív teszt mutatja meg, miért rossz a sorrend. Egy jó javaslat lehet ugyanezen 
peremeset tesztbe foglalása. Az elfogadás alapja mindkét helyzetben ellenőrzés, nem a válasz 
magabiztossága.
Secretet, hozzáférési tokent és érzékeny adatot ne másolj promptba. Az AI által javasolt törlés, 
telepítés vagy hálózati művelet célját futtatás előtt értsd meg. A „mindent javíts meg” nem 
biztonságos munkahatár.
DevOps • Git • AI-assisted engineering 10

### Jegyzet – 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
9. Break/fix: a tünetből bizonyított ok lesz
A hibakeresésben könnyű túl hamar megoldást választani. A „piros a teszt” tünet, nem 
magyarázat. Az „eltűnt az üres címet elutasító feltétel” már lehetséges ok, de ezt a forrással és 
a teszt eredményével össze kell kapcsolni. Az órai break/fix kísérletben pontosan ezt 
gyakoroljuk.
Egy már ismert, zöld állapotból indulunk. Az oktató ideiglenesen eltávolítja a not value részt 
az üresség- és hosszvizsgálatból, így csak a túl hosszú cím marad tiltott. A szóközökből álló 
bemenet tisztítás után üres lesz, de már nincs feltétel, amely elutasítaná. Ezt kell 
megértenünk, nem az egész függvényt újraírnunk.
Gondolkodási lépés A kísérletben ezt jelenti
Tünet Az üres címet ellenőrző teszt elbukik.
Megfigyelés A függvény kivétel helyett üres stringet ad vissza.
Hipotézis Az üres érték védelme hiányzik a validációból.
Döntő bizonyíték A diffből hiányzik a not value; a célzott teszt ezt az ágat vizsgálja.
Javítás és kontroll A guard visszakerül; célzott, majd teljes tesztfutás következik.
TERMINÁL · BASH
git diff -- app.py
python -m pytest -q test_app.py -k empty
A kísérlet előtt legyen visszakereshető, elmentett jó állapotod. Egyszerre csak ezt az egy 
feltételt változtasd meg. A helyreállítás során a saját próbaváltoztatásodat fordítsd vissza, ne 
töröld a teljes munkafát vagy egy másik feladat megoldását. A git reset --hard nem 
általános hibakeresési lépés: mentetlen munkát is eltüntethet.
Ha egy már commitolt, megosztott változtatást kell visszafordítani, a git revert új 
commitban rögzítheti az ellenkező változást. Ez nem ugyanaz, mint a régi history átírása, és 
konfliktussal is járhat. Előbb azonosítsd a célzott commitot és a hatását, majd a visszafordítás 
után is tesztelj. [11]
A hamis javítás felismerése
Ha az AI vagy a fejlesztő kikapcsolja a sikertelen tesztet, a tesztfutás lehet zöld, miközben az 
alkalmazás hibás marad. Hasonló a helyzet, ha a teszt elvárását cseréli le úgy, hogy elfogadja 
az üres címet. A helyes javítás a szerződést teljesíti, nem a hibajelzést tünteti el.
Egy jó zárómondat: „Az üres cím azért jutott át, mert a tisztítás utáni értéket nem védte 
ürességfeltétel; ezt a diff és a célzott teszt bizonyította, a visszaállítás után pedig a teljes 
tesztkészlet is zöld lett.”
DevOps • Git • AI-assisted engineering 11

### Jegyzet – 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
10. Önellenőrzés: valóban összeállt a 
gondolatmenet?
Először az alábbi kérdésekre válaszolj saját szavakkal, a megoldásrészt letakarva. Nem az 
számít, hogy fel tudsz-e idézni egy szakkifejezést, hanem az, hogy meg tudod-e jósolni a 
rendszer következő állapotát és ki tudod-e választani a megfelelő ellenőrzést.
Öt helyzet, amelyben döntened kell
1. Módosítottad az app.py-t, lefuttattad a git add app.py parancsot, majd még egy sort átírtál. 
Mi kerülne a következő commitba, és hol látszik az újabb módosítás?
2. A program átengedi a 'Release\n' címet, de elutasítja a 'Release\ncandidate' értéket. 
Melyik műveleti sorrendre gyanakszol, és milyen teszttel vizsgálnád?
3. Az új teszt a javítás előtt ModuleNotFoundError hibával áll le. Ez már a szükséges piros 
bizonyíték? Mi legyen a következő lépés?
4. Az AI módosította a validációt, de közben törölte a hosszkorlát tesztjét. Minden megmaradt 
teszt zöld. Elfogadható-e a változtatás?
5. Öt perc programozást követően két napig vártok review-ra. Mit mond erről a DevOps-
szemlélet? A gyorsabb kódgenerálás önmagában megoldaná a problémát?
Magyarázatok — ellenőrizd az érvelésedet
1. Az indexben kiválasztott korábbi tartalom kerülne commitba. A későbbi szerkesztés a 
munkafában marad, ezért a sima diffben látszik; a staged változatot a --cached nézi. Újabb 
git add nélkül a második módosítást nem választottad ki.
2. Valószínű, hogy előbb fut a strip(), és csak utána a tiltott karakterek keresése. Ez még 
hipotézis: a forrás és az eleji, végi, illetve belső sortörésre írt tesztek együtt ellenőrzik. A 
guardnak az eredeti szöveget kell látnia.
3. Nem: az alkalmazás viselkedéséig sem jutottál el. Ellenőrizd a munkakönyvtárat, a használt 
interpretert és a függőségek telepítését. A keresett piros jel az elmaradó kivétel, nem a 
tesztkörnyezet hibája.
4. Nem pusztán a zöld eredmény alapján. A diffből látható, hogy eltűnt egy korábbi 
követelmény védelme. Vissza kell állítani a releváns ellenőrzést, megérteni az 
implementációt, és a teljes szerződést újratesztelni.
5. A várakozás az átfutási idő része. A kód elkészítésének gyorsítása nem rövidíti 
automatikusan a review előtti sort. Kisebb, könnyebben áttekinthető változtatás és korábbi 
visszajelzés segíthet.
DevOps • Git • AI-assisted engineering 12

### Jegyzet – 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 01 / HALLGATÓI JEGYZET
11. Fogalomtár, források és továbblépés
A hét legfontosabb kifejezései
Fogalom Ebben a gyakorlatban ezt jelenti
Baseline Ismert, ellenőrzött állapot a változtatás előtt.
Invariáns A módosítás mellett is megőrzendő szabály.
Regresszió Korábban működő viselkedés elromlása.
Root cause A tünetet magyarázó, bizonyítékkal alátámasztott ok.
Verification Megnevezett ellenőrzés és annak értelmezett eredménye.
Artifact Létrehozott, azonosítható kimenet, például később egy buildcsomag.
Hivatalos háttérolvasmányok
A szöveg számozott hivatkozásai az alábbi, kattintható elsődleges forrásokra mutatnak. A 
tanulási példák és a feladatszerződés a kurzus saját anyagából származnak; az alábbi oldalak 
a technikai fogalmak és parancsok hátterét adják. Ellenőrzés: 2026. szeptember 7.
[1] DevOpsDays Ghent 2009 — történeti kapaszkodó
[2] Pro Git: What is Git? — állapotképek és helyi működés
[3] git add — az index tartalmának kiválasztása
[4] git diff — összehasonlítás és formai ellenőrzés
[5] git status — a munkafa és index áttekintése
[6] git switch — branchváltás és új branch
[7] git commit — az előkészített állapot rögzítése
[8] Python venv — elkülönített fejlesztői környezet
[9] Python stringműveletek — strip és split
[10] pytest — assert és kivételek ellenőrzése
[11] git revert — commit hatásának visszafordítása
Kapcsolódó kurzusanyagok
Az első heti feladat és indítás: 01/demo-repo/README.md; a háromcommitos önálló munka: 
01/onallo-feladat.md; az AI-döntés munkalapja: AI-HASZNALAT.md. A diákat a 
01/prezentacio/01-git-ai.pptx tartalmazza. A hozzáférési lehetőségek aktuális kurzuslistája: 
llm_agent_lehetosegek_2026_osz.md.
A következő héten Dockerrel és Compose-zal tesszük explicitté a futtatási környezetet. A 
gondolatmenet nem változik: előbb megnevezzük a várt viselkedést, majd olyan bizonyítékot 
keresünk, amely a hibás feltételezést is képes leleplezni.
DevOps • Git • AI-assisted engineering 13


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



### Prezentáció – 29. oldal



### Prezentáció – 30. oldal


