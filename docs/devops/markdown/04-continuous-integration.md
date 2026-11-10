# 4. gyakorlat – Continuous Integration

> Ez a fájl az adott gyakorlat jegyzetének és prezentációjának összevont, géppel olvasható változata. A teljes tananyag közvetlenül ebből a Markdown-fájlból olvasható; az eredeti PDF-ek a `..` könyvtárban maradnak hivatkozási alapként.

## Források

- Jegyzet: [`4. gyakorlat - Continuous Integration - jegyzet.pdf`](../4. gyakorlat - Continuous Integration - jegyzet.pdf)
- Prezentáció: [`4. gyakorlat - Continuous Integration - prezentáció.pdf`](../4. gyakorlat - Continuous Integration - prezentáció.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet – 1. oldal

FELHŐ ÉS DEVOPS ALAPOK
04 / SYLLABUS
Követhető forrás.
Ellenőrzött csomag.
Értelmezhető siker.
Continuous Integration — változtatásból bizonyíték
A folyamatos integráció módszere és eszköztára: forráskezelés, GitHub Actions, 
Python, Ruff, unittest, Docker és Compose. Részletes magyarázatokkal követjük az 
ellenőrzés, a csomagátadás és a bizonyított javítás kapcsolatát.
Változtatás  › Ellenőrzés  › Bizonyíték
Azonosított forrás • Vizsgált csomag • Értelmezett eredmény
Részletes hallgatói olvasmány
A 4. gyakorlat 28 diás, v3 elméleti prezentációjához
2026. őszi félév • 2. szövegváltozat • 2026. szeptember 22.
2026 ŐSZ  •  4. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ

### Jegyzet – 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
04. gyakorlat – Continuous Integration
Változtatásból ellenőrizhető eredmény
Egy program tegnap még működött. Ma megváltozott néhány sora, frissült egy függősége, 
vagy más környezetben indult el. A korábbi sikerből nem következik, hogy most is ugyanazt 
az eredményt adja. A folyamatos integráció abban segít, hogy a változtatások hatását 
rendszeresen, következetesen és mások számára is látható módon ellenőrizzük.
Ez a jegyzet a 28 diás elméleti prezentáció részletes, otthoni olvasásra szánt párja. Önállóan is 
feldolgozható: bevezeti a fogalmakat, bemutatja az eszközök feladatát, és megmagyarázza a 
rövid kódpéldákat. A példák általános szemléltetések; a megértésükhöz nem szükséges egy 
konkrét órai projekt elindítása.
Az olvasás során négy kérdéshez térünk vissza: mit vizsgáltunk, melyik forrásból, melyik 
csomagon, és milyen bizonyítékkal? A zöld jel értékét az adja, hogy ezekre pontos választ 
tudunk mondani. A vizsgálat határainak felismerése ugyanilyen fontos: egy sikeres teszt nem 
állítja, hogy a rendszer minden lehetséges helyzetben hibátlan.
Változtatás  › Ellenőrzés  › Bizonyíték
A visszajelzés akkor használható, ha ismert a tárgya és a hatóköre.
Hogyan érdemes olvasni?
Először a módszertant és az eszköztérképet értsd meg. Ezután olvasd végig a workflow 
szerkezetét, majd különítsd el a statikus ellenőrzést, az egységtesztet és az integrációs tesztet. 
A csomagátadásról és a hibakeresésről szóló részek ezekre épülnek. A fejezetvégi rövid 
kérdések segítenek megállni egy-egy fogalomnál; a jegyzet végén összefoglaló kérdések és 
válaszvázlatok találhatók.
A prezentáció része A jegyzet kapcsolódó fejezetei
1–4. dia: cél és módszertan 1–2. fejezet
5–13. dia: eszköztár, forrás, 
workflow, környezet 3–7. fejezet
14–21. dia: tesztek, csomagok, 
adatátadás 8–12. fejezet
22–26. dia: futási környezet és 
diagnosztika 13–16. fejezet
27–28. dia: bizalmi határok és 
igazolt javítás 17–18. fejezet
CI • Teszt • Csomag • Bizonyíték 2

### Jegyzet – 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
1. Miért kell újra ellenőrizni a változtatást?
Egy módosítás új viselkedést vezethet be, de korábban működő viselkedést is elronthat. Az 
utóbbit regressziónak nevezzük. A hiba helye nem feltétlenül azonos azzal a funkcióval, 
amelyen dolgoztunk: egy közös segédfüggvény módosítása több hívóra is hatással lehet.
A kézi ellenőrzés hasznos a felfedezéshez és az új helyzetek megértéséhez. Ismétlődő 
feladatként azonban könnyen eltér két ember között, és időnyomás alatt kimaradhat. Az 
automatizált ellenőrzés ugyanazt a megfogalmazott állítást tudja újra megvizsgálni. Ezzel 
következetesebb visszajelzést ad, de nem találja ki helyettünk, mi számít helyes működésnek.
Elvárás nélkül nincs értelmezhető siker
A „program lefutott” és a „program helyesen működött” külön állítás. Ha egy függvény 
számmal tér vissza, attól még nem biztos, hogy a megfelelő számot adta. Ha egy szerver HTTP-
választ küld, attól még a státusz vagy a tartalom lehet hibás. Először tehát megfigyelhető 
sikerfeltételt választunk, utána automatizáljuk a vizsgálatát.
Egy jó teszt legalább három dolgot tesz világossá: milyen bemenetet adunk, milyen műveletet 
végzünk, és milyen kimenetet várunk. A környezet is számít: ugyanaz a program más 
függőségekkel vagy más konfigurációval eltérően viselkedhet.
Gyors visszajelzésből kisebb keresési tér
Ha sok módosítás után derül ki a hiba, több lehetséges ok közül kell választani. Ha kis 
változtatás után rövid időn belül kapunk jelzést, könnyebb a változás és a következmény 
kapcsolatát megvizsgálni. A gyorsaság ezért nem pusztán kényelmi szempont: a hibakeresés 
költségét is befolyásolja.
A nagyon gyors, de lényegtelen teszt kevés értéket ad. Ugyanígy egy minden alkalommal 
hosszú ideig futó ellenőrzés késleltetheti a visszajelzést. A cél értelmes, megfelelő sorrendbe 
rendezett próbák kialakítása.
Gondold végig: egy sikeres fordítás melyik állítást bizonyítja, és melyik alkalmazási 
követelményről nem mond még semmit?
CI • Teszt • Csomag • Bizonyíték 3

### Jegyzet – 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
2. CI, continuous delivery és continuous 
deployment
A continuous integration, röviden CI, fejlesztési gyakorlat: a változtatásokat gyakran 
integráljuk a közös kódba, és az összeillesztett állapotot automatikusan ellenőrizzük. Az 
integráció nem csak fájlok összemásolása. A külön elkészült módosítások kölcsönhatását is 
meg kell vizsgálni.
Egy YAML-fájl vagy egy tesztfuttató szolgáltatás önmagában nem biztosít folyamatos 
integrációt. Ha a fejlesztők hosszú ideig egymástól elszigetelten dolgoznak, a végső 
összeillesztés továbbra is nagy kockázatú lehet. A kis változtatások, a gyakori integráció és az 
automatikus visszajelzés együtt adják a módszer lényegét.
Mit jelent a kétféle CD?
A continuous delivery célja, hogy a szoftver kiadható állapotban legyen, és a kiadás folyamata
megbízhatóan végrehajtható maradjon. Az élesítésről ettől még ember dönthet. A continuous 
deployment esetében a megfelelő ellenőrzéseken átjutó változtatás automatikusan eljut az 
éles környezetbe.
Fogalom Központi kérdés
CI Együtt működik-e az integrált változtatás a meghatározott próbák szerint?
Continuous delivery Elő tudjuk-e készíteni és végre tudjuk-e hajtani megbízhatóan a kiadást?
Continuous deployment Automatikusan élesítjük-e az elfogadott változtatást?
A sikeres CI-futás tehát nem jelenti automatikusan, hogy kiadás vagy telepítés történt. Egy 
pipeline készíthet csomagot úgy is, hogy annak telepítését egy másik folyamat végzi. A 
használt elnevezés helyett mindig a ténylegesen végrehajtott lépéseket nézzük.
CI • Teszt • Csomag • Bizonyíték 4

### Jegyzet – 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
3. Eszköztérkép: melyik eszköz mire való?
Az eszközök feladatokhoz kapcsolódnak. Így könnyebb megérteni őket, mint egymástól 
független parancsnevek listájaként. A bemutatott eszköztár Python-alapú alkalmazások és 
konténeres futtatás ellenőrzésére alkalmas; más nyelvek vagy platformok ugyanazokat az 
elveket más programokkal valósíthatják meg.
Eszköz Szerep Tipikus bemenet vagy kimenet
Git Forrásverziók és változtatások kezelése. Commit, ág, diff.
GitHub Kódtár és együttműködés. Repository, pull request, review.
GitHub Actions Automatizált folyamatok indítása és követése. Workflow-fájl, futás, lépésnapló.
Python és pip Programfuttatás és csomagtelepítés. Python-modul, függőséglista.
Ruff Python-kód statikus vizsgálata. Szabálykód, fájl és sorszám.
unittest Tesztesetek futtatása és értékelése. Elvárások, sikeres vagy hibás teszt.
Docker Image építése és konténer futtatása. Dockerfile, image, konténer.
Compose Összetartozó szolgáltatások futási leírása. Szolgáltatások, portok, környezeti beállítások.
Bash Parancsok összekapcsolása és eredménykezelés. Shellszkript, kilépési kód.
Módszer és megvalósítás
A „statikus ellenőrzés” módszer, a Ruff egy erre használható eszköz. Az „egységteszt” 
vizsgálati szint, a unittest egy tesztkeretrendszer. A „csomagátadás” feladat, az artifact-tároló 
és a registry lehetséges megoldások. Ha ezt a különbséget látjuk, más eszköztárra is át tudjuk 
vinni a tudást.
A CI-szolgáltatás összehangolja a lépéseket, de nem végzi el automatikusan a szakmai 
tervezést. Nekünk kell meghatároznunk, milyen tesztet indítson, milyen csomagot őrizzen 
meg, és milyen eredményt tekintsen elfogadhatónak.
CI • Teszt • Csomag • Bizonyíték 5

### Jegyzet – 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
4. Git, GitHub és a vizsgált forrásállapot
A Git a forrás változástörténetét kezeli. Egy commit azonosítható állapotot rögzít a 
történetben. A GitHub ehhez tárhelyet és együttműködési lehetőségeket ad. A pull request egy
változtatási javaslat: megmutatja a különbséget, beszélgetést és reviewt tesz lehetővé, és 
hozzákapcsolhatók az automatikus ellenőrzések eredményei.
A zöld jel mindig egy konkrét vizsgálathoz tartozik. Ha új commit érkezik a pull requestre, a 
korábbi eredmény nem bizonyítja az új változatot. Hasonlóan, a helyi munkakönyvtárban 
lehetnek még nem commitolt módosítások. Ilyenkor a helyben vizsgált fájlok eltérhetnek 
attól, amit a CI később letölt.
Melyik commitot tölti le a workflow?
Az esemény és a checkout beállítása együtt határozza meg a vizsgált forrást. GitHub Actions 
pull_request eseménynél az alapértelmezett forrás lehet a célággal összeolvasztott, szintetikus
merge commit. Így az ellenőrzés nem feltétlenül csak a javasolt ág utolsó commitját vizsgálja. 
Ez hasznos, mert az összeillesztett állapot is hozhat hibát. [1]
A jelentésben ezért az eseményt, a tényleges forrásazonosítót és a futást érdemes együtt 
megőrizni. Ugyanazt a commitot többször is ellenőrizhetjük, miközben a külső függőségek 
vagy a runner környezete megváltozik.
A forrás azonosítása nem teljes buildleírás
A commit SHA a forrástörténethez kötődik. Nem rögzíti automatikusan egy letöltött csomag, 
egy mozgó Docker-alapimage vagy egy külső szolgáltatás állapotát. A forrás követhetősége 
fontos, de a teljes build megismételhetőségéhez a további bemeneteket is ismerni kell.
Ellenőrző kérdés: két futás ugyanazt a commit SHA-t mutatja. Mi változhatott még közöttük?
CI • Teszt • Csomag • Bizonyíték 6

### Jegyzet – 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
5. Workflow, job, step és runner
A GitHub Actionsben a workflow az automatizált folyamat leírása. A workflow egy vagy több 
jobot tartalmaz, a job pedig stepekből, azaz lépésekből áll. A jobot egy runner, a végrehajtó 
környezet futtatja. A konkrét esemény hatására elindult végrehajtást workflow runnak 
nevezzük. [2]
A lépés lehet shellparancs, amelyet a run kulcs ír le, vagy újrafelhasználható action, amelyet a 
uses hív meg. Egy action például letöltheti a forrást vagy előkészítheti a szükséges 
futtatókörnyezetet. A lépések alapértelmezés szerint sorrendben követik egymást.
Hol találjuk a leírást?
A workflow YAML-fájl a repository .github/workflows könyvtárában található. A fájlnév 
választható; a könyvtár helye a lényeg. Mivel a fájl verziókezelt, a folyamat módosítása 
ugyanúgy áttekinthető diffként, mint az alkalmazáskód változtatása.
A YAML behúzással fejezi ki az egymásba ágyazást. A kettőspont egy kulcs és az értéke 
kapcsolatát jelöli, a kötőjel gyakran listaelemet vezet be. A rossz behúzás megváltoztathatja a 
szerkezetet, ezért a formázás itt jelentést hordoz.
Egy teljes, minimális példa
Az alábbi workflow olyan repositoryhoz használható, amelynek gyökerében unittest által 
felfedezhető, külső függőséget nem igénylő Python-tesztek vannak:
COMPOSE · YAML
name: checks
on: [push, pull_request]
permissions:
  contents: read
jobs:
  unit:
    runs-on: ubuntu-latest
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@v6
      - uses: actions/setup-python@v6
        with:
          python-version: '3.12'
      - run: python -m unittest -v
A name a folyamat megjelenített neve. Az on eseményeket jelöl. A jobs alatt a unit a job 
azonosítója, a runs-on pedig a végrehajtó környezetet választja ki. A timeout-minutes 
korlátozza a futás idejét. A checkout letölti a forrást, a setup-python előkészíti a Pythont, az 
utolsó lépés pedig elindítja a teszteket.
Az actionök főverziója az olvashatóságot szolgálja ebben a példában. A teljes commit-SHA 
szerinti rögzítés és annak frissítése külön tervezési döntés. A példa önmagában nem telepít 
külső Python-csomagokat, és nem teszi kötelezővé a sikeres futást a merge előtt.
CI • Teszt • Csomag • Bizonyíték 7

### Jegyzet – 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
6. Események, függőségek és elkülönített 
környezetek
Egy workflowt elindíthat például push, pull request frissítése, kézi kérés vagy időzítés. A helyi
fájlmentés önmagában nem GitHub-esemény. A konfiguráció szűrheti az ágakat, az érintett 
fájlokat és az eseménytípusokat. A szűrés csökkentheti a felesleges futásokat, de nem 
hagyhatja ki a szükséges ellenőrzéseket.
A push és a pull request együttes használatakor egy változtatáshoz több futás is tartozhat. Ez 
nem feltétlenül hiba, de a futások célját érteni kell: ugyanazt a helyzetet ellenőrzik, vagy 
eltérő forrásállapotot és szabályt vizsgálnak?
A pipeline függőségi gráf
A pipeline nem szükségszerűen egyetlen hosszú parancssor. A független jobok párhuzamosan
futhatnak, a másik eredményét igénylő jobnak pedig várnia kell. Egy lehetséges szervezésben 
a lint és a unit független, a build mindkettő sikerére vár, az integráció pedig a build kimenetét
használja.
CÍM / SZÖVEGES PÉLDA
lint ──┐
       ├── build ── integration
unit ──┘
GitHub Actionsben a needs: [lint, unit] kifejezheti a build függőségét. Az alapértelmezett 
sikerfeltételek mellett a hibás előfeltétel miatt a függő job kimaradhat. Diagnosztikai 
feladatnál eltérő futási feltétel is indokolt lehet. A gráfnak a valódi függéseket kell tükröznie, 
nem egy kötelezően lemásolandó mintát.
A needs nem másol fájlokat
A jobok külön runneren is futhatnak. Az egyik jobban létrehozott fájl, telepített program vagy 
helyi Docker-image ezért nem jelenik meg automatikusan a következőben. A sorrendi 
függőség és az adatátadás két külön kapcsolat.
Egy jobon belül a lépések hozzáférhetnek a közös munkakönyvtárhoz, de a külön 
shellfolyamatok nem ugyanaz a shell. Egy korábbi lépésben végrehajtott export önmagában 
nem állítja be a következő lépés környezetét. Tartósabb átadáshoz a platform erre szolgáló 
mechanizmusait vagy megfelelően beállított env értékeket kell használni.
A self-hosted runneren megmaradhat korábbi helyi állapot. Erre hallgatólagosan 
támaszkodni könnyen nem ismételhető folyamatot eredményez. Minden jobnál nevezzük 
meg a szükséges bemeneteket és az előkészítést.
CI • Teszt • Csomag • Bizonyíték 8

### Jegyzet – 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
7. Python és pip: előbb legyen megfelelő 
környezet
A Python-verzió befolyásolhatja a nyelvi lehetőségeket és a csomagok működését. A választott
verziót ezért érdemes láthatóvá tenni. A setup-python a CI-ben a megfelelő interpreter 
előkészítését végzi; a helyi gépen ugyanezt a kérdést a saját telepített környezetünkben kell 
megoldanunk.
A pip Python-csomagokat telepít. A python -m pip alak előnye, hogy a kiválasztott Python 
interpreter pip modulját indítja. Így világosabb, melyik környezethez kerülnek a függőségek.
Helyi, elkülönített munkakörnyezet
Linuxon vagy macOS-en, egy projekt gyökerében a következő minta hozhat létre virtuális 
környezetet, ha a kiválasztott Python telepítve van:
TERMINÁL · BASH
python3.12 -m venv .venv
. .venv/bin/activate
python -m pip install -r requirements-dev.txt
A virtuális környezet elkülöníti a projekt Python-csomagjait más projektekétől. Nem virtuális 
gép, nem konténer, és nem változtatja meg a hálózati nézőpontot. Más operációs rendszerben 
az aktiválás parancsa eltérhet.
A példa feltételezi a requirements-dev.txt fájl meglétét. Egy egyszerű fejlesztői függőséglista 
például egy konkrét Ruff-verziót tartalmazhat: ruff==0.12.12. Ez egy választott verzió 
bemutatása, nem állítás arról, hogy ez a legújabb kiadás. A == pontos verziót kér; a 
függőségkezelés további részletei, például a tranzitív csomagok rögzítése, szintén 
befolyásolják az ismételhetőséget.
A helyi és a CI-parancsok lehetőleg ugyanazokat a projektben rögzített eszközöket és 
beállításokat használják. Ettől még az operációs rendszer, a külső szolgáltatás vagy más 
környezeti feltétel eltérhet.
CI • Teszt • Csomag • Bizonyíték 9

### Jegyzet – 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
8. Ruff: mit tud a statikus ellenőrzés?
A linter a forráskódot elemzi meghatározott szabályok alapján. A Ruff Pythonhoz használható
ilyen eszköz. Gyorsan jelezhet például nem használt importot vagy egyes problémás 
kódszerkezeteket. Az alkalmazás üzleti viselkedését azonban nem próbálja ki.
TERMINÁL · BASH
python -m ruff check .
A pont az aktuális könyvtárat jelöli. A vizsgált fájlokat és szabályokat a projekt konfigurációja 
is befolyásolja. A parancs feltételezi, hogy Ruff telepítve van a használt Python-környezetbe.
Szabályok és diagnosztika
A pyproject.toml több Python-eszköz közös projektfájlja lehet. Egy Ruff-részlet például így 
nézhet ki:
CÍM / SZÖVEGES PÉLDA
[tool.ruff]
target-version = "py312"
[tool.ruff.lint]
select = ["E4", "E7", "E9", "F"]
Ez TOML-formátumú beállítás, nem YAML és nem Python-program. A kiválasztott 
szabálycsoportok határozzák meg a vizsgálat terjedelmét. [3]
Ha egy fájl csak egy fölösleges import os sort tartalmaz, a Ruff F401 jelzést adhat a nem 
használt importra. A diagnózisban a fájlt, a helyet, a szabálykódot és a magyarázatot együtt 
olvassuk. A javítást a szándék alapján választjuk: valóban fölösleges a sor, vagy hiányzik az a 
művelet, amely használni akarta?
A lint sikeréből nem következik, hogy a program helyes eredményt számol. Egy teljesen 
szabályos return 0 is lehet hibás megvalósítás.
CI • Teszt • Csomag • Bizonyíték 10

### Jegyzet – 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
9. unittest: elvárások futtatható formában
Az egységteszt egy körülhatárolt egység viselkedését vizsgálja. Az egység lehet függvény, 
osztály vagy kis komponens. A teszt értékét az adja, hogy a megfogalmazott követelményt 
ellenőrzi, nem pusztán lemásolja a megvalósítás részleteit.
A Python standard könyvtárának unittest modulja teszteseteket szervez és futtat. A TestCase 
tesztosztályt ad, az assertEqual egyezést, az assertRaises pedig meghatározott kivételt 
ellenőriz. A tesztfuttató a szokásos névkonvenciókat követve találja meg az eseteket. [4]
Egy kis, önálló példa
Legyen a követelmény: egy függvény egész számként megadott portot fogadjon el 1 és 65535 
között. Más típust TypeError, tartományon kívüli számot ValueError jelezzen. Ez a függvény 
saját bemeneti szerződése; nem állítja, hogy az adott porton szolgáltatás is figyel.
A ports.py tartalma:
PYTHON
def validate_port(value):
    if type(value) is not int:
        raise TypeError("integer required")
    if not 1 <= value <= 65535:
        raise ValueError("port out of range")
    return value
A pontos típusvizsgálat itt tudatos választás: a Python bool típusa az int leszármazottja, de a 
függvény szerződésében a True és False nem elfogadott portérték. A követelmény határozza 
meg a viselkedést.
A mellette lévő test_ports.py:
PYTHON
import unittest
from ports import validate_port
class TestPort(unittest.TestCase):
    def test_regular_value(self):
        self.assertEqual(validate_port(8080), 8080)
    def test_boundaries(self):
        for value in (1, 65535):
            with self.subTest(value=value):
                self.assertEqual(validate_port(value), value)
    def test_out_of_range(self):
        for value in (0, 65536):
            with self.subTest(value=value):
                with self.assertRaises(ValueError):
                    validate_port(value)
    def test_wrong_type(self):
        for value in ("8080", True):
            with self.subTest(value=value):
                with self.assertRaises(TypeError):
                    validate_port(value)
CI • Teszt • Csomag • Bizonyíték 11

### Jegyzet – 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
Mindkét fájlt ugyanabba a könyvtárba helyezve onnan futtatható:
TERMINÁL · BASH
python -m unittest -v
A négy tesztmetódus normál, határérték-, tartományon kívüli és hibás típusú bemeneteket 
vizsgál. A subTest segít megnevezni, melyik bemenetnél sérült az elvárás. Ha egy tiltott 
bemenet a várt kivételt adja, a teszt sikeres: a program megfelelően utasította el az adatot.
Mit jelent a piros teszt?
Az assertion failure azt jelzi, hogy egy állítás nem teljesült. A teszt közben fellépő váratlan 
kivétel más jellegű hibát is mutathat. Először az elvárt és a tényleges eredményt, valamint a 
hibához vezető hívást olvassuk el.
A nulla megtalált teszttel záruló futás külön figyelmet igényel: egy sikeres kilépési kód 
önmagában nem bizonyítja, hogy érdemi ellenőrzés történt. Nézzük meg a tesztek számát és 
nevét is. A fenti példában négy tesztmetódust kell felismernie a futtatónak.
CI • Teszt • Csomag • Bizonyíték 12

### Jegyzet – 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
10. Integrációs teszt és smoke teszt
Az integrációs teszt komponensek együttműködését vizsgálja. Ide tartozhat egy HTTP-kliens 
és szerver adatcseréje, egy alkalmazás adatbázis-hozzáférése vagy könyvtárak 
együttműködése. Nem szükségszerűen konténeres, és nem feltétlenül a teljes rendszert járja 
be.
A smoke teszt egy szűk, alapvető működési ellenőrzés. Arra ad gyors jelzést, hogy a rendszer 
legfontosabb útja használható-e. A pontos tartalmát a projekt határozza meg. Nem az összes 
integrációs teszt másik neve.
Egy HTTP-próba állításai
Egy kérésnél külön értékelhető, hogy létrejött-e a kapcsolat, megérkezett-e a válasz, 
megfelelő-e a státusz, helyes-e a tartalom, és az elvárt változat válaszolt-e. A „kaptunk 
valamit” ennél sokkal gyengébb állítás.
Próba Elvárás Mit vizsgál?
Érvényes kérés A szerződés szerinti sikeres válasz. Az alapművelet működését.
Hibás bemenet A szerződés szerinti elutasítás. A hibakezelést.
Verziólekérdezés, ha van 
ilyen felület A várt változat jelzése. A vizsgált példány azonosíthatóságát.
Egy előírt hibastátusz lehet a helyes eredmény. Ha a teszt érvénytelen bemenetet küld, és azt 
ellenőrzi, hogy a szerver elutasítja-e, a megfelelő elutasítás zöld tesztet eredményezhet. A 
HTTP-hiba és a teszt kudarca tehát nem felcserélhető fogalmak.
A tesztelhetőséghez megfigyelhető kimenet szükséges. A jól meghatározott válaszok, 
hibajelzések és változatazonosítók megkönnyítik az ellenőrzést. Ettől még a tesztnek a valódi 
követelményeket kell vizsgálnia, nem csupán a diagnosztikai felületek létezését.
CI • Teszt • Csomag • Bizonyíték 13

### Jegyzet – 14. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
11. Docker, Compose és a build eredménye
A Dockerfile az image előállításának leírása. Az image csomagolt fájlokat és metaadatokat 
tartalmaz; a konténer ebből létrehozott példány, amelynek lehet futó folyamata. A Compose 
szolgáltatásokat és futási beállításokat ír le, például image-hivatkozást, portokat vagy 
környezeti változókat.
A három fogalom eltérő kérdésre válaszol. A Dockerfile azt írja le, hogyan készüljön a csomag.
Az image az elkészült csomag. A Compose azt segít megadni, milyen környezetben és milyen 
kapcsolatokkal használjuk. A Compose buildet is indíthat, ha erre konfiguráljuk; ettől a build 
és a futás szerepe még külön marad.
A build sikerének határa
Egy sikeres build azt mutatja, hogy az előállítás lépései a megadott bemenetekkel lefutottak. 
Nem bizonyítja, hogy a konténer elindul, megfelelő címen figyel vagy helyes HTTP-választ ad. 
Ezért az elkészült csomagot is ellenőrizni kell.
A build kimenetére a forráson kívül hatással lehet az alapimage, a fordító, a csomagfüggőség 
és a buildparaméter. Ugyanabból a commitból más időpontban újraépítve ezért eltérő 
eredmény is keletkezhet.
Négy különböző azonosító
Azonosító Mihez kapcsolódik? Korlát
Commit SHA A Git-forrásállapothoz. Nem rögzít minden külső buildbemenetet.
Image tag Egy image-re mutató névhez. Átállítható más tartalomra.
Image-ID
A helyi Docker-image 
tartalomhoz kötött 
azonosságához.
Nem azonos a registry manifest digestjével.
Fájl SHA-256 Egy exportált fájl bájtjaihoz. Nem bizonyítja a készítő személyét.
A commitot tartalmazó tag követhető elnevezés, de technikailag továbbra is tag. Az image-ID, 
a registry digest és az exportált tar ellenőrzőösszege külön objektumot azonosít; nem 
várhatjuk, hogy ugyanaz a karakterlánc legyen.
CI • Teszt • Csomag • Bizonyíték 14

### Jegyzet – 15. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
12. Artifact, cache és a csomag azonossága
Az artifact egy futás megőrzött kimenete: lehet buildcsomag, napló vagy tesztjelentés. A 
GitHub Actions upload-artifact action feltölti, a download-artifact letölti a megadott 
kimenetet. Az átadásnál a név, az elérési út és a kiválasztott futás is számít. [5]
A külön jobban előállított Docker-image eredetileg az ottani Docker daemonhoz tartozik. 
Másik runneren való használatához át kell adni. Egy lehetséges út a docker image save által 
készített archívum és annak későbbi docker image load betöltése. Másik megoldás egy 
registry használata. [6]
Szemléltető csomagút
Az alábbi részlet feltételezi, hogy a sample-app:checked nevű image már létezik. A parancsokat
nem egy teljes pipeline helyettesítésére mutatjuk, hanem az adatátadás megértésére.
TERMINÁL · BASH
docker image save -o image.tar sample-app:checked
sha256sum image.tar > image.tar.sha256
Az archívumot és az ellenőrzőösszegét együtt adjuk át. A fogadó oldalon, ugyanabban a 
könyvtárban:
TERMINÁL · BASH
sha256sum --check image.tar.sha256
docker image load -i image.tar
Az ellenőrzőösszeg a fájl konzisztenciájáról ad bizonyítékot. Ha valaki a fájlt és a hozzá adott 
összeget együtt módosíthatja, az egyezés nem igazolja a megbízható eredetet. A származás 
hitelesítése külön bizalmi kérdés.
Az integrációs tesztnek az átadott csomagot kell vizsgálnia, ha erre vonatkozik az állításunk. 
Egy észrevétlen újraépítés más csomagot eredményezhet. Az, hogy ugyanazt a kész csomagot 
használjuk, nem azonos azzal, hogy egy új build biztosan bitazonos lenne.
A cache gyorsít, az artifact eredményt őriz
A cache újra felhasználható adatokat tárol, például letöltött csomagokat vagy buildrétegeket. 
Célja a munka gyorsítása. Kulcsának követnie kell azokat a bemeneteket, amelyek 
meghatározzák a tárolt adat használhatóságát. Egy cache-találat nem érvényesít 
automatikusan korábbi teszteredményt. [7]
A pip letöltési cache-e nem helyettesíti a szükséges csomagok telepítését az aktuális Python-
környezetbe. Üres cache esetén a folyamatnak helyesen kell működnie, legfeljebb lassabban. 
Ha csak korábbi futásokból megmaradt adatokkal sikerül, rejtett előfeltételt érdemes keresni.
Az artifact létezése önmagában nem jelenti, hogy a csomag már minden teszten átjutott. A 
buildkimenethez a megfelelő ellenőrzési eredményt is hozzá kell rendelni.
CI • Teszt • Csomag • Bizonyíték 15

### Jegyzet – 16. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
13. A hálózati nézőpont a CI-ben is számít
A runneren futó teszt kliens ugyanúgy címet, portot és protokollt használ, mint a helyi gépen 
indított kérés. A CI nem teszi automatikusan közössé a host és a konténerek hálózati névterét.
Ha a teszt a runner hostján fut, egy publikált hostportot használhat. Ha a teszt és a 
szolgáltatás közös konténerhálózaton van, szolgáltatásnév és belső port lehet megfelelő. A 
localhost mindig annak a hálózati névtérnek a helyi nézőpontja, amelyben a kliens fut.
A címválasztás előtt nevezzük meg a klienst
A kliens helye Egy lehetséges cél
Runner hostja A szolgáltatás publikált hostcíme és hostportja.
Közös konténerhálózat Szolgáltatásnév és a szolgáltatás belső portja.
A kiszolgáló saját hálózati 
névtere A saját loopbackjén elérhető listener.
Ezek minták, nem minden környezetre érvényes konkrét címek. Távoli Docker Engine, 
megosztott névtér vagy eltérő szolgáltatáselhelyezés más feltételeket adhat. A konfiguráció és 
a tényleges futási hely alapján döntünk.
Ha a célport hibás, a készültségre váró ciklus sem tudja megjavítani a kapcsolatot. Ilyenkor a 
hosszabb timeout csak később adja vissza ugyanazt a hibát. A szolgáltatás naplója és a kliens 
által használt URL összevetése gyakran többet mond, mint a várakozási idő növelése.
CI • Teszt • Csomag • Bizonyíték 16

### Jegyzet – 17. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
14. Elindult, válaszol, használatra kész
Egy folyamat elindulhat úgy, hogy még inicializál. Például konfigurációt olvas, kapcsolatot 
épít vagy belső adatot készít elő. Emiatt az elindult folyamat, a válaszoló szerver és a 
használatra kész alkalmazás külön állapot lehet.
A liveness az életképességről, a readiness a forgalom vagy feladat fogadásának feltételeiről ad
jelzést. A pontos jelentést az ellenőrzés megvalósítása határozza meg. Egy végpont neve 
önmagában nem garantálja, hogy mit vizsgál.
Feltételre várunk, határidővel
A megfelelő várakozásnak három összetevője van: megfigyelhető készültségi feltétel, teljes 
időkeret és az egyes próbák időkorlátja. A próbálkozások közötti rövid szünet 
megakadályozza a fölöslegesen sűrű terhelést.
Eltelt idő mérésére monoton óra alkalmas: a számítás nem a falióra esetleges átállítására 
támaszkodik. A teljes határidő betartásához az aktuális kérés időkorlátját és az alvást is a még
rendelkezésre álló időhöz kell igazítani.
A készültségig tartó ismétlés csak olyan átmeneti állapotokra indokolt, amelyeket a rendszer 
indulása során várunk. Egy végleg hibás konfiguráció, hitelesítési hiba vagy helytelen 
alkalmazási eredmény nem válik javítássá attól, hogy sokszor újrapróbáljuk.
Readiness után is kell teszt
A készenléti válasz azt jelzi, hogy a megadott feltétel teljesült. A tényleges művelet helyességét
ezután külön vizsgáljuk. Az üzleti tesztet nem ismételjük korlátlanul addig, amíg véletlenül 
sikeres lesz.
A fix várakozás, például harminc másodperc alvás, gyors rendszerben fölösleges 
időveszteség, lassú rendszerben pedig kevés lehet. A feltételhez kötött várakozás jobban 
megmutatja, mire várunk, és miért állt meg a folyamat.
CI • Teszt • Csomag • Bizonyíték 17

### Jegyzet – 18. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
15. Bash: a kilépési kód is bizonyíték
A Bash parancsokat kapcsol össze. Egy parancs eredménye nem csak a képernyőre írt szöveg: 
kilépési kódot is ad. A szokásos megállapodás szerint a nulla siker, a nem nulla kód hibát 
jelez. A CI ennek alapján is értékeli a lépést.
Egy hibásan összeállított szkript elnyelheti az eredeti hibát. Ha a teszt után egy sikeres 
üzenetkiírás lesz az utolsó parancs, és a szkript nem őrzi meg a teszt kódját, az összesítés 
tévesen sikeres lehet. A naplómentés és a takarítás ezért nem írhatja felül észrevétlenül a fő 
művelet eredményét.
Kicsi, önálló hibakódkezelési példa
Az alábbi részlet egy megadott parancsot futtat, menti a kimenetét, és ugyanazzal az 
eredménnyel lép ki. A fájl lehet például capture.sh.
TERMINÁL · BASH
#!/usr/bin/env bash
if [ "$#" -eq 0 ]; then
  echo "Usage: bash capture.sh command [args...]" >&2
  exit 2
fi
result=0
"$@" > command.log 2>&1 || result=$?
cat command.log || true
exit "$result"
A "$@" a kapott parancsot és argumentumait őrzi meg. A 2>&1 a hibakimenetet is a fájlba 
irányítja. Ha a fő parancs hibázik, a result megkapja a kódját. A napló megjelenítésének 
hibája nem tünteti el a már rögzített eredményt.
Ez szándékosan kis példa: nem kezel konténereket, nem hoz létre teljes diagnosztikai 
rendszert, és a command.log fájlt minden futás felülírja. Egy összetett pipeline-ban a naplók 
egyedi elnevezése és a takarítási hibák külön jelzése is tervezést igényel.
A takarítás hatóköre
A takarítás csak az adott futáshoz tartozó erőforrásokat érintse. A futási azonosítóval 
elkülönített munkakönyvtár vagy Compose-projekt segíthet ebben. A globális törlés nem 
megfelelő helyettesítője a pontos erőforrás-kezelésnek.
Az eredeti hibakód megőrzése nem jelenti azt, hogy a takarítás hibáit el kell rejteni. Ezeket 
külön naplózhatjuk és szabályozhatjuk. A lényeg, hogy az alkalmazásteszt kudarca ne 
változzon pusztán egy sikeres naplómentéstől zöld eredménnyé.
CI • Teszt • Csomag • Bizonyíték 18

### Jegyzet – 19. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
16. Hol olvassuk a hibát?
A GitHub Actions felületén a repository Actions részéből a konkrét futáshoz, azon belül a 
jobhoz és a stephez jutunk. Először az eseményt és a forrásállapotot ellenőrizzük: biztosan azt
a változatot nézzük-e, amelyről beszélünk?
A hibás lépésen belül az első érdemi hibaüzenetet keressük. A végső „process exited” 
összefoglaló gyakran csak következmény. Egy korábbi importálási hiba, hiányzó fájl vagy 
kapcsolatmegtagadás többet mond az okról.
A státuszok eltérő jelentésűek
Állapot Mit mond?
Success A végrehajtott lépés a beállított feltételek szerint sikeres.
Failure A végrehajtás hibát jelzett.
Skipped A lépés vagy job nem futott le.
Cancelled A futást megszakították.
A kihagyott teszt nem sikeres teszt. Ha egy függő job az előző kudarc miatt nem indult el, a 
benne lévő vizsgálatokról nincs futási bizonyíték. A folyamatszintű zöld vagy piros 
összefoglalót ezért a ténylegesen végrehajtott ellenőrzésekkel együtt értelmezzük.
Napló és artifact
A step-log a végrehajtás kimenetét mutatja. Az artifact külön feltöltött fájlokat őrizhet: 
részletes jelentést, alkalmazásnaplót vagy buildkimenetet. Egy fájl létrehozása a runneren 
még nem jelenti, hogy a futás után letölthető marad.
Hiba utáni diagnosztikai lépéshez használható megfelelő feltétel, például if: $
{{ always() }}. Ez megkísérelheti a mentést, de nem garantálja a végrehajtást elveszett 
runner vagy más súlyos környezeti probléma esetén. A megőrzési időt és a sikertelen feltöltés 
kezelését tudatosan kell megadni.
CI • Teszt • Csomag • Bizonyíték 19

### Jegyzet – 20. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
17. Jogosultság és a merge feltételei
A workflow a repositoryból és külső actionökből származó kódot futtat. Ez bizalmi határ: egy 
még át nem tekintett változtatás nem kaphat automatikusan olyan hozzáférést, amelyre az 
ellenőrzéshez nincs szüksége.
A minimális jogosultság elve szerint a job csak a feladatához szükséges jogokat kapja. Egy 
egyszerű forrásolvasó teszthez például nincs magától értetődő szükség kiadási vagy élesítési 
jogosultságra. A titkokat csak indokolt és megbízható végrehajtási helyzetben tegyük 
elérhetővé.
Azonosított action, kezelt frissítés
Egy mozgó verzióhivatkozás később más kódra mutathat. A teljes commit-SHA pontosabb 
végrehajtási hivatkozást adhat. Ez nem bizonyítja önmagában az action megbízhatóságát, és 
nem szünteti meg a frissítési feladatot. A külső automatizálást is át kell tekinteni. [8]
Nem megbízható szöveget, például egy PR címét, nem célszerű ellenőrizetlenül shellprogram 
szövegévé alakítani. A változóként átadott adat és a végrehajtandó kód szerepét el kell 
különíteni. Ugyanezért a napló és a jelentés sem tartalmazhat titokértékeket.
A workflow nem egyenlő a repository szabályával
A workflow végrehajtja az ellenőrzést és eredményt ad. Azt, hogy a sikeres ellenőrzés 
feltétele-e a merge-nek, repository-szabály, például ruleset vagy branch protection írhatja elő.
A ténylegesen elérhető lehetőségek a repository és a szolgáltatói környezet beállításaitól 
függnek.
Az emberi review külön értéket ad: megvizsgálja a szándékot, a tervezési döntést és azt is, 
mire nem készült teszt. Egy hiányzó követelményre az a tesztkészlet nem fog jelezni, amely 
ezt a követelményt soha nem ellenőrizte.
CI • Teszt • Csomag • Bizonyíték 20

### Jegyzet – 21. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
18. AI-val támogatott, bizonyított javítás
Az AI segíthet egy workflow áttekintésében, a napló értelmezésében és a lehetséges okok 
összegyűjtésében. Hasznos akkor is, amikor egy kicsi, indokolt változtatást szeretnénk 
megfogalmazni. A döntő bizonyíték azonban a tényleges vizsgálat eredménye marad.
Hiba esetén először nevezzük meg, melyik elvárás sérült. Más következő lépés indokolt lint-
hibánál, elvárt és kapott érték eltérésénél, hiányzó artifactnál vagy hálózati timeoutnál. A 
„piros a CI” még nem diagnózis.
Kérjünk cáfolható magyarázatot
Egy hasznos kérés az AI-nak: fogalmazza meg a feltételezett okot, nevezze meg az azt 
elkülönítő próbát, és mondja el, milyen eredmény cáfolná a feltevést. A javítás legyen kis 
terjedelmű, és az eredetileg hibás próbával ellenőrizzük.
A teszt törlése, a hibakód elnyelése vagy az elvárás indokolatlan gyengítése eltüntetheti a 
jelzést anélkül, hogy a követelmény teljesülne. A követelmény változása természetesen 
módosíthatja a tesztet is, de ezt külön, indokolt döntésként kell kezelni.
Jó–hibás–helyreállított
Kontrollált környezetben három állapot segíti a vizsgálatot. Jó állapotban a próba sikeres. 
Ismert hiba mellett jelez. A javítás után ugyanazzal az elvárással ismét sikeres. Ez 
megmutatja, hogy a vizsgálat legalább az adott hibafajtára érzékeny.
A bizonyíték röviden is leírható: melyik parancs vagy teszt futott, mit vártunk, mit kaptunk, 
mi változott, és mi lett az ismételt próba eredménye. A futásazonosító, forrásazonosító és 
csomagazonosító segíti a későbbi visszakeresést.
A zöld jel csak a vizsgált feltételeket igazolja. Egy megbízható CI-folyamat értéke az is, hogy a 
hibát helyesen jelzi és megérthetővé teszi.
CI • Teszt • Csomag • Bizonyíték 21

### Jegyzet – 22. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
19. Önellőrző kérdések és válaszvázlatok
A kérdéseket először a válaszok letakarásával gondold végig. Próbálj mindegyikhez saját 
példát mondani.
1. Miért nem egyenlő egy workflow-fájl megléte a folyamatos integrációval?
2. Miben különbözik a Git, a GitHub és a GitHub Actions szerepe?
3. Mit jelent a runs-on, a uses és a run?
4. Átkerül-e egy fájl a következő jobba a needs beállítástól?
5. Miért lehet zöld a Ruff, miközben hibázik az egységteszt?
6. Miért lehet sikeres egy kivételt váró teszt?
7. Mit nem bizonyít a nulla megtalált teszttel záruló futás?
8. Miért nem elég az image tagje a tartalom azonosságának igazolásához?
9. Mi a különbség a cache és az artifact között?
10. Mitől függ a CI-ben használt helyes szolgáltatáscím?
11. Miért kell külön readiness-várakozás és alkalmazási teszt?
12. Miért nem jó javítás a teszt hibakódjának elnyelése?
13. Miért nem sikeres teszt a skipped állapot?
14. Mi teszi kötelezővé az ellenőrzést a merge előtt?
15. Milyen bizonyítékot vársz egy AI által javasolt javításhoz?
Válaszvázlatok
1. A CI munkamód is: gyakori integrációt és használható visszajelzést igényel. A fájl csak az 
automatizált rész leírása.
2. A Git verziókezel, a GitHub tárhelyet és együttműködést ad, az Actions automatizált 
folyamatot hajt végre.
3. Futtatókörnyezetet választ, actiont hív, illetve shellparancsot indít.
4. Nem. A needs függőséget ad; a fájlátadást külön kell megoldani.
5. A két vizsgálat más állításra vonatkozik. A statikusan elfogadható kód számolhat hibás 
eredményt.
6. A megfelelő hibajelzés a program előírt viselkedése lehet.
7. Nem bizonyítja, hogy az elvárt viselkedést ténylegesen ellenőriztük.
8. A tag átállítható más image-re. Tartalomhoz kötött azonosítóval és a megfelelő futás 
bizonyítékával kell összekapcsolni.
CI • Teszt • Csomag • Bizonyíték 22

### Jegyzet – 23. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
9. A cache gyorsít; az artifact futási kimenetet őriz vagy ad át. Üres cache mellett is működő 
folyamat kell.
10. A kliens futási helyétől, hálózati névterétől, a szolgáltatás elhelyezésétől és a 
portbeállításoktól.
11. A készültség egy előfeltétel; a művelet helyessége külön követelmény.
12. A hiba jelzését tünteti el, nem a hibás működést javítja.
13. Az ellenőrzés nem futott le, ezért nincs róla sikeres futási bizonyíték.
14. A megfelelő repository-szabály. A workflow eredménye önmagában nem ilyen szabály.
15. Indokolt kis változtatást, előtte megfigyelt hibát és azonos sikerfeltétellel elvégzett, javítás 
utáni ellenőrzést.
CI • Teszt • Csomag • Bizonyíték 23

### Jegyzet – 24. oldal

FELHŐ ÉS DEVOPS ALAPOK 04 / HALLGATÓI JEGYZET
20. Fogalomtár és továbbolvasás
Fogalom Rövid meghatározás
Regresszió Változtatással elrontott, korábban működő viselkedés.
Workflow Automatizált folyamat leírása.
Job Egy végrehajtó környezethez rendelt lépések csoportja.
Step Egy parancsot vagy actiont végrehajtó lépés.
Runner A jobot végrehajtó környezet.
Assertion A teszt által ellenőrzött elvárás.
Artifact Megőrzött vagy átadott futási kimenet.
Cache Újrafelhasználható adat a végrehajtás gyorsításához.
Readiness A feladat vagy forgalom fogadásának vizsgált készültsége.
Negatív kontroll Ismert hibás feltétel, amelyet a próbának jeleznie kell.
Elsődleges források
A jegyzet a működési elveket tanítja. Az eszközök kapcsolói, verziói és szolgáltatói lehetőségei 
változhatnak; az alábbi hivatalos dokumentációk adnak részletes hivatkozási alapot.
[1] GitHub Actions: események és forrásállapot
[2] GitHub Actions: workflow-szintaxis
[3] Ruff: projektkonfiguráció
[4] Python 3.12: unittest
[5] GitHub Actions: artifactok tárolása és átadása
[6] Docker: image save
[7] GitHub Actions: függőségek gyorsítótárazása
[8] GitHub Actions: biztonságos használat
További eszközleírások: setup-python, checkout, Docker Compose, Bash kézikönyv.
Az önálló megértés próbája: válassz egy automatizált ellenőrzést, és mondd el saját szavaiddal
a vizsgálat tárgyát, előfeltételeit, sikerfeltételét és korlátját. Ez a gondolkodás más nyelvvel, 
más CI-szolgáltatóval és más futtatókörnyezettel is használható.
CI • Teszt • Csomag • Bizonyíték 24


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


