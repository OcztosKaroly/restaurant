# 5. gyakorlat – DevSecOps

> Ez a fájl az adott gyakorlat jegyzetének és prezentációjának összevont, géppel olvasható változata. A teljes tananyag közvetlenül ebből a Markdown-fájlból olvasható; az eredeti PDF-ek a `..` könyvtárban maradnak hivatkozási alapként.

## Források

- Jegyzet: [`5. gyakorlat - DevSecOps - jegyzet.pdf`](../5. gyakorlat - DevSecOps - jegyzet.pdf)
- Prezentáció: [`5. gyakorlat - DevSecOps - prezentáció.pdf`](../5. gyakorlat - DevSecOps - prezentáció.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet – 1. oldal

FELHŐ ÉS DEVOPS ALAPOK
05 / SYLLABUS
Ismert összetevők.
Indokolt döntés.
Ellenőrzött bizalom.
DevSecOps — a működő csomagtól a vállalható kockázatig
A DevSecOps módszere és eszköztára: összetevő-leltár, sérülékenységi értékelés, 
döntési kapu, titokkezelés és eredetellenőrzés. Részletes magyarázatok, 
értelmezett parancsok és önellenőrző kérdések segítik az önálló tanulást.
Leltár  › Kockázat  › Bizonyíték
Pontos hatókör • Megőrzött jelentés • Indokolt bizalom
Részletes hallgatói olvasmány
Az 5. gyakorlat 26 diás, v2 elméleti prezentációjához
2026. őszi félév • 2. szövegváltozat • 2026. szeptember 23.
2026 ŐSZ  •  5. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ

### Jegyzet – 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
05. gyakorlat – DevSecOps és a szoftver 
ellátási lánca
Működő csomagból megalapozott bizalom
Egy alkalmazás sikeresen válaszol a kérésünkre. A tesztjei zöldek, a konténere elindul, a 
csomag letölthető. Ezek fontos eredmények, de még több kérdés nyitva marad: milyen 
összetevők kerültek a csomagba, milyen ismert hibák érinthetik őket, kik férhetnek hozzá az 
alkalmazás titkaihoz, és mi alapján hisszük el, hogy valóban a megfelelő kiadótól származik 
az artifact?
A DevSecOps a biztonsági szempontokat a fejlesztés és az üzemeltetés folyamatos munkájába 
illeszti. Nem egyetlen scanner telepítését jelenti, és nem is azt, hogy a fejlesztés végén egy 
másik csapat minden kockázatot eltüntet. A cél az, hogy a változtatásokhoz ellenőrizhető 
állítások, értelmezett eredmények és vállalható döntések tartozzanak.
Ez a jegyzet az 5. gyakorlat 26 diás elméleti prezentációjának önállóan feldolgozható, részletes
párja. Általános példákon magyarázza a fogalmakat, az eszközök szerepét és a 
következtetések határait. A parancsok előfeltételeit külön jelezzük.
Azonosítás  Vizsgálat  Döntés  Javítás  Új bizonyíték A bizalom értékét a pontosan → → → →
megfogalmazott és ellenőrzött állítások adják.
Hogyan érdemes olvasni?
Először a bizonyítékok közötti különbséget és a módszert értsd meg. Ezután kövesd egy 
csomag útját a leltártól a sérülékenységi döntésig. A titokkezelés és az aláírás külön 
problémákra válaszol; ezeket ne olvaszd össze a „biztonságos” jelzőben. A végén az 
automatizálás és az AI-val támogatott munka kapcsolja össze a témákat.
Prezentáció Kapcsolódó fejezetek
1–5. dia: bizonyíték, módszer, 
ellátási lánc és eszköztár 1–3. fejezet
6–9. dia: hatókör, SBOM, Trivy 
és leletolvasás 4–7. fejezet
10–14. dia: kockázat, kapu, 
kivétel és javítás 8–11. fejezet
15–18. dia: titokéletciklus és 
hozzáférés 12–15. fejezet
19–22. dia: hash, aláírás és 
eredet 16–18. fejezet
23–26. dia: automatizálás, 
ellenőrzött eszközök és AI 19. fejezet
A 20. fejezet kérdéseire először önállóan válaszolj, majd olvasd el a válaszvázlatokat. A 21. 
fejezet fogalomtárat és forrásokat ad.
SBOM • Kockázat • Titok • Eredet 2

### Jegyzet – 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
1. Négy kérdés, négyféle bizonyíték
A „megbízunk a csomagban” túl tág állítás ahhoz, hogy egyetlen teszttel ellenőrizhető legyen. 
Bontsuk kisebb kérdésekre. A funkcionális teszt azt vizsgálja, hogy egy meghatározott 
bemenetre a várt viselkedés következik-e. Az összetevő-leltár azt írja le, milyen felismerhető 
komponenseket tartalmaz a vizsgálat tárgya. A sérülékenységi elemzés ismert hibákat és azok
alkalmazhatóságát vizsgálja. Az aláírás és az eredetre vonatkozó állítás pedig a tartalomhoz, a
kulcshoz, az identitáshoz és az előállításhoz kapcsolódik.
Kérdés Bizonyíték Amit önmagában nem állít
Működik a vizsgált 
viselkedés? Teszteredmény. Minden lehetséges kódút helyes.
Mi van a csomagban? SBOM. Minden összetevő biztonságos.
Milyen ismert kockázatot
látunk? Scan és leletértékelés. Ismeretlen hiba nem létezhet.
Mihez és kihez 
kapcsoljuk a tartalmat?
Aláírás, identitás és 
provenance. Az aláírt program hibamentes.
Egy komponens lehet sérülékeny úgy, hogy az alkalmazás szokásos tesztjei sikeresek. Lehet 
egy csomag szabályosan aláírva úgy, hogy ismert sérülékenységet tartalmaz. Az SBOM pedig 
akkor is értékes, ha elkészítésének napján nincs ismert találat: később megjelent advisory 
alapján visszakereshetők az érintett kiadások.
Az eredményhez tartozzon pontos mondat
A „minden rendben” helyett például ezt állíthatjuk: „A megadott image-en a megnevezett 
scanner és adatbázis a beállított ellenőrzések szerint nem talált blokkoló leletet.” Ez hosszabb,
de világossá teszi a tárgyat és a határt. Másik, szintén pontos mondat: „A fájl aláírása 
ellenőrizhető ezzel az előzetesen megbízhatónak választott nyilvános kulccsal.”
A módszer nem a bizonyítékok lebecsülése. Éppen attól használhatók, hogy tudjuk, melyik 
milyen kérdésre ad választ. Egy jól körülhatárolt állításra lehet további döntést építeni; egy 
korlátlan ígéretre nem.
Gondold végig: egy sikeres HTTP-kérés mond-e bármit arról, hogy véletlenül bekerült-e egy 
privát kulcs a csomagba?
SBOM • Kockázat • Titok • Eredet 3

### Jegyzet – 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
2. A módszer: azonosításból visszaellenőrzés
A biztonsági munkafolyamat első lépése az azonosítás: mi a vizsgált artifact, melyik forrásból
származik, hol használják, és milyen kérdést teszünk fel róla? Egy változó image-tag vagy egy 
ismeretlen időpontban kimásolt jelentés nem elég pontos alap.
A vizsgálat adatot állít elő. Lehet leltárkészítés, sérülékenységkeresés, titokkeresés vagy 
aláírás-ellenőrzés. A lelet után értékelés következik: valóban az adott komponenst találtuk-e 
meg, fennállnak-e az advisory feltételei, és mi a lehetséges hatás? A döntés csak ezután lesz 
indokolható.
A döntés nem mindig ugyanaz a művelet
Lehet célzott frissítés, konfigurációs változtatás, hozzáférés szűkítése, ideiglenes elkülönítés 
vagy dokumentált kivétel. Előfordulhat, hogy további bizonyíték szükséges. A „még nem 
tudjuk” használható szakmai eredmény, ha megnevezi, mi hiányzik és hogyan szerezzük meg.
A javítás után ugyanazt az állítást újra ellenőrizzük. Ha új csomag készült, az új artifacthoz 
tartozó leltár, scan és működési próba kell. Ha egy token jogosultságát vontuk vissza, a régi 
token elutasítását is vizsgáljuk. Ha a kaput módosítottuk, ismert hibával próbáljuk ki, hogy 
valóban megállítja-e a folyamatot.
A felelősség és az idő is része a döntésnek
Egy döntési feljegyzésben legyen megnevezve a tárgy, az indok, a felhasznált bizonyíték, a 
felelős és a felülvizsgálat feltétele. Egyéni projektben is szükség van ezekre a nézőpontokra, 
akkor is, ha ugyanaz az ember látja el őket.
Az értékelés időben érvényes állítás. Új sérülékenységi adat, új hozzáférés vagy internet felé 
megnyitott szolgáltatás megváltoztathatja a korábbi következtetést. Ezért a folyamat 
körkörös: a megőrzött leltár és döntés az újraértékelést gyorsítja.
SBOM • Kockázat • Titok • Eredet 4

### Jegyzet – 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
3. Az ellátási lánc és a gyakorlati eszköztár
A futó szoftver nem kizárólag saját forráskódunkból áll. Tartalmazhat közvetlenül 
kiválasztott könyvtárakat, azok tranzitív függőségeit, operációs rendszerhez tartozó 
csomagokat és alapimage-rétegeket. Az eredményt a fordító, a csomagkezelő, a builder, a CI-
action és a letöltési forrás is befolyásolja. Ezek együtt alkotják a szoftver ellátási láncát.
A közvetlen függőséget mi választjuk ki; a tranzitív függőséget egy másik komponens igényli. 
Attól, hogy nem importálunk név szerint egy tranzitív könyvtárat, annak kódja még 
végrehajtódhat. Ugyanakkor a build során használt összes eszköz nem feltétlenül kerül bele a 
futási image-be. A buildkörnyezet és a végleges csomag két külön vizsgálati tárgy.
Eszköz vagy formátum Szerep Tipikus eredmény
Docker Konténerkép építése, azonosítása, mentése. Image, manifest, image-tar.
Docker Compose Szolgáltatások és futási beállítások leírása. Ismételhető indítási konfiguráció.
Trivy A kiválasztott cél leltározása és biztonsági vizsgálata. SBOM, sérülékenységi vagy titoklelet.
CycloneDX, SPDX Géppel feldolgozható leltárformátumok. Strukturált komponensadatok.
Python és JSON Jelentések olvasása, ellenőrzése, feldolgozása. Összefoglaló vagy policy-döntés.
Git és GitHub Actions Változáskövetés és automatizált végrehajtás. Commit, futás, log, artifact.
OpenSSL Kriptográfiai műveletek. Digest, kulcspár, aláírás, ellenőrzési eredmény.
Cosign / Sigstore Artifactok aláírásának és identitásának kezelése. Ellenőrizhető aláírás vagy attestation.
Az utolsó sor a teljesebb eredetellenőrzés felé mutat; nem szükséges minden feladathoz új 
infrastruktúrát bevezetni. A választást a megválaszolandó kérdés indokolja. Egy helyi aláírási 
próba OpenSSL-lel jól megmutatja a bájtok és a kulcs kapcsolatát, de ettől még nem lesz 
intézményi kiadási rendszerünk.
A scanner is futtatott program. Ugyanolyan kérdéseket kell feltennünk róla, mint más 
függőségről: honnan származik, milyen verziót használunk, ki fér hozzá a frissítéséhez, és 
milyen jogosultságot adunk neki?
SBOM • Kockázat • Titok • Eredet 5

### Jegyzet – 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
4. Előbb a vizsgálat hatókörét rögzítsük
A „megvizsgáltuk az alkalmazást” több eltérő dolgot jelenthet. Átnézhettük a 
forráskönyvtárat, a függőséglistát, az elkészült image-et vagy a futó szolgáltatás 
konfigurációját. Ezek nem automatikusan ugyanazt az összetevőkészletet és kitettséget 
mutatják.
A forrásbeli függőséglista szándékot fejez ki. A lockfile a feloldott függőségeket pontosíthatja. 
A tényleges build ettől még platform, konfiguráció vagy hibás folyamat miatt eltérhet. A 
végleges image vizsgálata közelebb visz ahhoz, ami csomagként rendelkezésre áll. A futási 
konfiguráció pedig további hozzáféréseket, csatolásokat és hálózati kitettséget adhat hozzá.
Mit rögzítsünk egy eredmény mellett?
Legalább a vizsgált tárgy azonosítóját, a scan idejét, a scanner verzióját, a bekapcsolt 
ellenőrzéseket, a lényeges konfigurációt és az adatbázis állapotát. A jelentéshez hozzá kell 
rendelni, hogy teljesen elkészült-e. A fájl létezése önmagában nem bizonyít sikeres 
vizsgálatot: lehet régi, részlegesen kiírt vagy másik artifacthoz tartozó eredmény.
Egy Docker socket hozzáférést kapó scanner a daemonon keresztül széles körű műveletekre 
lehet képes. Ha a feladat megoldható mentett image-tar olvasásával, ez szűkebb hozzáférési 
lehetőség. Ettől az olvasásra átadott adatok és a scanner megbízhatósága továbbra is fontosak.
A hiányos vizsgálat külön állapot
Ha nem töltődött le az adatbázis, nem támogatott a csomagtípus vagy nem olvasható a 
bemenet, nem szabad „nulla találatot” írni. Az értelmezhető eredmény ilyenkor a hiányos 
vagy sikertelen vizsgálat. A policy ennek megfelelően állíthatja meg a sikeres továbbhaladást.
Gondold végig: ha a forráskönyvtárban nincs titoktalálat, következik-e ebből, hogy a korábbi 
image-rétegekben vagy a Git-historyban sincs titok?
SBOM • Kockázat • Titok • Eredet 6

### Jegyzet – 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
5. SBOM: szoftverösszetevő-leltár
Az SBOM a Software Bill of Materials rövidítése. Strukturált leltár, amely a vizsgált szoftver 
összetevőit írja le. Tartalmazhat neveket, verziókat, ökoszisztémát, kapcsolati információkat, 
licenceket és további metaadatokat. A konkrét adattartalom a formátumtól, a készítő 
eszköztől és a vizsgálat hatókörétől függ.
Egy név önmagában félreérthető. Különböző csomagkezelőkben azonos nevű csomag 
létezhet, és ugyanannak a komponensnek több verziója is jelen lehet. A purl, vagyis package 
URL strukturált csomaghivatkozás: a csomagtípus mellett a nevet és jellemzően a verziót is 
megadja. Ez nem egyszerűen egy letöltési webcím.
Leltár és artifact kapcsolata
A leltárt konkrét artifacthoz kapcsoljuk. Ha csak azt őrizzük meg, hogy „az alkalmazás SBOM-
ja”, később nehéz megmondani, melyik kiadásról volt szó. A forráscommit, az image 
megfelelő digestje és a leltár előállításának adatai együtt segítik a visszakeresést.
A CycloneDX és az SPDX szabványos, géppel feldolgozható reprezentációt ad. Nem maguk 
végzik a keresést: egy eszköz, például Trivy állítja elő az adott formátumú dokumentumot. 
Más eszköz ugyanarról a célról eltérő részletességű leltárt készíthet. Ezért a mezők megléte 
mellett a készítés módja is számít.
Mire jó később?
Új advisory megjelenésekor a korábban eltárolt leltár segíthet megkeresni, mely kiadások 
tartalmazzák az érintett komponenst. Ez gyorsabb lehet, mint minden csomagot újra 
kibontani. A korábbi SBOM azonban nem feltétlenül írja le a futás közben letöltött 
bővítményeket vagy a buildből teljesen kimaradt eszközöket.
A leltár tehát hasznos nyilvántartás, nem biztonsági bizonyítvány. Ha egy komponens 
hiányzik belőle, először azt kérdezzük meg: a vizsgálat képes volt-e ezt a komponenst 
felismerni az adott helyen?
SBOM • Kockázat • Titok • Eredet 7

### Jegyzet – 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
6. Trivy: leltár és sérülékenységi jelentés
A Trivy többféle célt és ellenőrzési típust támogat. Ebben a részben két elkülönített 
eredményt készítünk: egy CycloneDX leltárt és egy sérülékenységi JSON-jelentést. A parancsok
egy már elkészült image.tar fájlt és a gépen elérhető, ellenőrzött Trivy telepítést 
feltételeznek. Nem építenek alkalmazást.
TERMINÁL · BASH
trivy image --input image.tar \
  --format cyclonedx --output sbom.cdx.json
trivy image --input image.tar --scanners vuln \
  --format json --output findings.json --exit-code 0
Az image a cél típusát jelöli. A --input miatt a scanner a mentett archívumot olvassa. A --
format a kimenet formátumát, a --output a fájl helyét adja meg. A --scanners vuln ebben a 
parancsban a sérülékenységi vizsgálatot választja ki; nem teljes titokkeresést vagy minden 
konfigurációs ellenőrzést kér.
Mit jelent itt a 0-s találati kilépési kód?
A második parancs jelentésgyűjtést végez. A --exit-code 0 azt jelenti, hogy a talált 
sérülékenységek önmagukban nem kérnek nem nulla kilépési kódot. Ez nem azt jelenti, hogy 
a csomag átment a kiadási policy-n. A policy-t külön lépés alkalmazza. A scanner működési 
hibáját ettől még kezelni kell; a hibát nem szabad sikerként továbbadni.
Ha egyszerű, közvetlen találati kaput szeretnénk, megadható nem nulla találati kilépési kód 
és kiválasztott súlyosság. Például a következő parancs egy szemléltető küszöb, nem általános
szervezeti előírás:
TERMINÁL · BASH
trivy image --input image.tar --scanners vuln \
  --severity HIGH,CRITICAL --exit-code 1
A választott szabály kizárólag a megadott kategóriákra épít. Ettől a többi lelet nem válik 
ártalmatlanná. Összetettebb döntéshez teljes jelentés, értelmezés és külön policy szükséges.
Az eredmény időpontja és frissessége
A scanner verziója például trivy --version paranccsal kérdezhető le. A jelentés mellé őrizzük
meg a használt adatbázis metaadatait és a tényleges vizsgálat idejét is. Külön futásokhoz 
külön eredménykönyvtár hasznos: egy megszakadt új futás így nem keveredik az előző 
sikeres kimenetével.
Nincs állandó, minden gépen elvárt CVE-darabszám. Az adatbázis frissül, az alapimage 
változhat, és az eltérő beállítások is számítanak. A hiányzó letöltés helyett felhasznált régi 
adatbázis eredményét az életkorával együtt kell értelmezni.
SBOM • Kockázat • Titok • Eredet 8

### Jegyzet – 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
7. Egy lelet visszakövetése és JSON-
feldolgozás
A sérülékenységi jelentés nem pusztán piros sorok listája. Egy találatnak azonosítható 
komponenshez, telepített verzióhoz és advisoryhoz kell kapcsolódnia. A Trivy JSON-jában a 
Results lista különböző vizsgált egységeket foghat össze, az egyes eredményekhez pedig 
Vulnerabilities lista tartozhat.
Mező Mit keressünk benne?
Target Melyik vizsgált egységhez tartozik a lelet?
PkgName Melyik komponensről beszélünk?
InstalledVersion Milyen verziót ismert fel a scanner?
VulnerabilityID Melyik CVE vagy más advisory azonosítja a hibát?
Severity Milyen súlyossági kategóriát közöl a jelentés?
FixedVersion Van-e jelzett javított verzió?
A hiányzó FixedVersion nem azt jelenti, hogy nincs probléma. Lehet, hogy a javítás még nem 
érhető el. A mezőben több javítási tartomány is szerepelhet, ezért ne kezeljük mindig egyetlen
egyszerű verziószámként. A karbantartói advisory részletesebb feltételeket és javítási 
információt adhat.
Rövid Python-példa az olvasáshoz
A következő részletet read_findings.py néven lehet menteni. Python 3-mal futtatható, nem 
igényel külső csomagot. Összefoglaló olvasó, nem kiadási kapu és nem teljes 
sémavalidátor. A bemenetként kapott fájl elkészültét és eredetét ettől függetlenül kell 
ellenőrizni.
SBOM • Kockázat • Titok • Eredet 9

### Jegyzet – 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
PYTHON
import json
from pathlib import Path
import sys
report = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
results = report.get("Results")
if not isinstance(results, list):
    raise ValueError("Hiányzó vagy hibás Results lista.")
count = 0
for result in results:
    for finding in result.get("Vulnerabilities") or []:
        print(
            result.get("Target", "?"),
            finding["PkgName"],
            finding["InstalledVersion"],
            finding["VulnerabilityID"],
            finding.get("Severity", "UNKNOWN"),
            finding.get("FixedVersion") or "nincs megadva",
            sep=" | ",
        )
        count += 1
print(f"Megjelenített rekordok: {count}")
TERMINÁL · BASH
python3 read_findings.py findings.json
A json.loads feldolgozza a JSON-t, a külső ciklus a vizsgálati egységeken, a belső a leleteken 
halad végig. A hiányzó vagy null értékű sérülékenységlistát itt üres listaként járjuk be, mert 
egy vizsgálati egységhez nem feltétlenül tartozik ilyen találat. A végső számláló kizárólag a 
megjelenített rekordokat számolja; nem biztonsági minősítés.
Egy valódi policy ennél többet ellenőriz: a jelentés sémáját, tárgyát, frissességét, a vizsgálat 
befejezettségét és a döntéshez szükséges mezőket is. A rövid olvasó szándékosan nem 
próbálja ezeket néhány sorba sűríteni.
SBOM • Kockázat • Titok • Eredet 10

### Jegyzet – 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
8. Súlyosság, érintettség és helyi kockázat
A súlyosság a sérülékenység jellemzőiről ad összefoglaló jelzést. A helyi kockázat ahhoz is 
kapcsolódik, hogyan használjuk az érintett komponenst. Elérhető-e a hibás funkció, honnan 
jön a bemenet, milyen jogosultsággal fut a kód, és milyen adat vagy szolgáltatás sérülhet?
Tegyük fel, hogy egy könyvtár egy bizonyos fájlformátum feldolgozásakor hibás. A csomag 
jelenléte fontos kiindulópont. Az alkalmazhatósághoz azonban meg kell vizsgálni, hogy a 
program használja-e ezt a feldolgozót, és kerülhet-e hozzá befolyásolható bemenet. A „mi nem
hívjuk” állítás sem elegendő, ha egy másik függőség közvetve meghívhatja.
Az advisory és a helyi kód találkozása
Olvassuk el az érintett verziótartományt, a támadás feltételeit és a javítás leírását. Ezután 
vessük össze a konkrét hívási úttal, konfigurációval és futási környezettel. Az értékelés 
hivatkozzon megfigyelhető tényre: fájlra, beállításra, tesztre vagy architekturális korlátra.
Három külön eredményt ismerjünk el: a feltételek igazoltan fennállnak; megfelelő bizonyíték 
alapján nem állnak fenn az adott környezetben; további információ szükséges. Az utolsó nem 
azonos a felmentéssel. Ha a konfiguráció megváltozik, az előző „nem érintett” értékelést újra 
kell nézni.
A címke nem helyettesíti a döntést
A HIGH vagy CRITICAL kategória jó rendezési szempont, de nem teljes kockázatmodell. 
Ugyanígy egy alacsonyabb kategóriájú lelet is fontos lehet egy különösen érzékeny 
rendszerben. A döntésnél az ismert bizonytalanságot is rögzítsük; ne írjunk nagyobb 
bizonyosságot a jelentésbe, mint amennyit az ellenőrzés adott.
Gondold végig: mi változik az értékelésben, ha egy korábban csak belső bemenetet fogadó 
funkciót internetes feltöltéshez kapcsolunk?
SBOM • Kockázat • Titok • Eredet 11

### Jegyzet – 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
9. A security gate: szabályból döntés
A security gate, vagyis biztonsági kapu előre meghatározott feltételek alapján engedi vagy 
állítja meg a folyamatot. Bemenete lehet teljes scan-jelentés, artifactazonosító és jóváhagyott 
kivétellista. A kapu a szabályt alkalmazza; nem találja ki a szervezet kockázatvállalását.
Állapot Jelentés Következő lépés
PASS Az értékelt bemenet az adott policy szerint elfogadható. A következő engedélyezett ellenőrzés vagy folyamatlépés.
BLOCK Értelmezhető, blokkoló feltétel áll fenn. Javítás, kockázatkezelés vagy szabályos döntés.
ERROR Nem készíthető megbízható értékelés. A vizsgálati vagy bemeneti hiba rendezése.
Ezek fogalmi állapotok, nem minden eszközben egységes számkódok. Saját programban 
választhatunk például 0-t sikerre, 1-et blokkolásra és 2-t hibára, de a hívó folyamatnak 
ismernie kell ezt a szerződést. A BLOCK és az ERROR egyaránt megszakíthatja a sikeres 
kiadási utat, miközben eltérő okot jelez.
A hibakód megőrzése
Ha egy blokkoló parancs után hibát elnyelő konstrukciót teszünk, a CI látszólag sikeressé 
válhat. A diagnosztika mentése ettől külön feladat: a hiba okát őrizzük meg úgy, hogy közben 
az eredeti sikertelen státusz megmaradjon. Az automatizmus működését a végső kilépési kód 
és a downstream lépések viselkedése is mutatja.
A küszöböt a projekt és a környezet alapján választjuk. A „minden HIGH lelet blokkol” 
lehetséges policy, de nem természeti törvény. A kivételkezelés, az adatbázis-frissesség és az 
ismeretlen súlyosság kezelése ugyanúgy része a szabálynak. Az elfogadás feltétele legyen 
visszaolvasható és tesztelhető.
SBOM • Kockázat • Titok • Eredet 12

### Jegyzet – 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
10. A kivétel legyen szűk, felelős és lejáró
Előfordul, hogy az azonnali frissítés még nem lehetséges, vagy új működési kockázatot 
vezetne be. Ilyenkor egy szervezet engedhet ideiglenes kivételt. Ez nem a találat eltüntetése, 
hanem vállalt, határolt döntés. A leletnek és a kivétel alkalmazásának is láthatónak kell 
maradnia.
Egy hasznos kivétel pontosan nevezi meg a komponenst, a verziót és a leletet. Szükség szerint 
a konkrét artifactot vagy környezetet is megköti. Tartalmaz indokot, bizonyítékot, felelőst, 
jóváhagyást, lejáratot és újraértékelési feltételt. Nem ugyanaz egy adott konfigurációhoz 
kötött megállapítás, mint egy csomagnévhez rendelt korlátlan ignore.
Miért veszélyes a túl tág felmentés?
Egy wildcard a később megjelenő, eltérő kockázatú találatot is elfedheti. Egy lejárat nélküli 
kivétel akkor is megmaradhat, amikor a javítás már rég elérhető. A szabályt ezért úgy 
tervezzük, hogy a lejárt, hibás vagy többértelmű rekord észrevehető legyen.
A lejárat határát egyértelműen definiálni kell. Az „október végéig” helyett géppel 
értelmezhető időpont és időzóna használható; azt is rögzíteni kell, hogy a határpillanat még 
elfogadott-e. Az automatizált teszt a határ előtt, a határon és utána is ellenőrizheti a 
viselkedést.
Amit a kivétel nem csinál meg
A kivétel nem javítja ki a csomagot, és nem csökkenti magától a jogosultságot vagy a hálózati 
kitettséget. Ha kompenzáló intézkedésre hivatkozik, annak tényleges alkalmazását is igazolni 
kell. Ha az intézkedés megszűnik, a kivétel indoka is megszűnhet.
Gondold végig: milyen új kockázatot rejt, ha egy kivételben szereplő csomagverziót frissítünk, de
a rekordot változatlanul hagyjuk?
SBOM • Kockázat • Titok • Eredet 13

### Jegyzet – 14. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
11. Célzott javítás és az ellenőrzés kontrollja
Egy sérülékeny komponens javítása általában változtatást igényel a függőségben, a kódban 
vagy a konfigurációban. A sikerfeltételt előre fogalmazzuk meg: melyik konkrét lelet vagy 
támadási feltétel szűnjön meg, és milyen működés maradjon változatlan?
A függőséglista szerkesztése nem módosítja a már elkészült image-et. Új build kell, az új 
artifactot pedig ismét leltározzuk és vizsgáljuk. Emellett a funkcionális teszteket is lefuttatjuk:
egy biztonsági frissítés elronthat kompatibilitást vagy viselkedést. A régi és új bizonyítékot 
külön tárgyhoz kapcsoljuk.
Célzott eredmény és teljes döntés
Ha a kiválasztott komponens hibája megszűnt, az fontos eredmény. A teljes kapu ettől még 
blokkolhat az alapimage másik csomagja miatt. Ezt nem oldja meg a megmaradó sorok 
törlése. A célzott javítás és a teljes kiadási döntés két külön következtetés.
A korábbinál újabb verzió nem időtlenül biztonságos verzió. A frissítés célját az advisory és 
az aktuális használat alapján értékeljük. Később új információ miatt ugyanaz a csomag ismét 
vizsgálandó lehet.
Pozitív és negatív kontroll
A jó bemenet elfogadása mellett azt is tudnunk kell, hogy az ellenőrzés elutasítja-e az ismert 
hibát. Ez a negatív kontroll szerepe. Kapunál lehet blokkoló lelet, hibás jelentés vagy lejárt 
kivétel; aláírásnál módosított fájl; hozzáférésnél visszavont token.
Jó állapot  Felismert hiba  Javítás  Újra jó állapot Ugyanaz a lényegi ellenőrzés maradjon → → →
meg a javítás előtt és után.
Szintetikus adatokkal jól tesztelhető a policy logikája, mert kiszámíthatók és megismételhetők.
Egy ilyen fixture azonban nem bizonyít semmit egy valódi image aktuális sérülékenységeiről. 
A kapu unit tesztje és a live scan két külön bizonyíték, mindkettő a saját helyén hasznos.
SBOM • Kockázat • Titok • Eredet 14

### Jegyzet – 15. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
12. A titoknak életciklusa van
Titok lehet API-token, jelszó, hozzáférési kulcs vagy aláíró privát kulcs. Nem mindegyik 
ugyanarra való, de közös bennük, hogy illetéktelen birtoklásuk hozzáférést vagy más személy
nevében végzett műveletet tehet lehetővé. A kezelésük ezért teljes életciklust igényel.
A létrehozáskor válasszunk megfelelő jogosultságot és élettartamot. Az átadásnál legyen 
ismert, ki és milyen csatornán kapja meg. A használatkor a folyamat csak a szükséges 
titkokhoz férjen hozzá. A megújítás és visszavonás pedig legyen végrehajtható és 
ellenőrizhető.
A titok ne váljon melléktermékké
Kockázatot jelenthet a forráskódba, a parancselőzménybe, a naplóba, a CI-artifactba vagy egy 
megosztott üzenetbe másolt érték. Ezeknek az adatoknak az olvasói köre eltérhet a futó 
alkalmazás jogosultsági körétől. A jelentésben általában a művelet és annak eredménye 
szükséges, nem maga a token.
A rövid élettartam és a legkisebb szükséges jogosultság csökkenti a következményt, de nem 
teszi elfogadhatóvá a szándékos kiszórást. A mintában használt, semmire nem jogosító adat 
és a valódi hitelesítő adat között egyértelmű határt kell tartani.
Mit nem old meg a maszkolás?
A logmaszkolás hasznos kiegészítés, de nem garantálja minden alakban megjelenő titok 
felismerését. Kódolt, darabolt vagy másképp átalakított érték kikerülheti a mintát. A jobb 
alapelv az, hogy az alkalmazás és az automatizmus eleve ne írjon ki szükségtelen hitelesítő 
adatot.
A privát aláírókulcs különösen fontos: ha kompromittálódik, az illetéktelen fél olyan aláírást 
készíthet, amely technikailag ellenőrizhető. A kulcs védelme ezért a bizalmi modell része, 
nem pusztán fájlrendszeri kényelmi beállítás.
SBOM • Kockázat • Titok • Eredet 15

### Jegyzet – 16. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
13. Git-history: törlés és visszavonás
A Git a változások történetét őrzi. Ha egy fájlból a következő commitban kitörlünk egy tokent, 
az előző commit még tartalmazhatja. Klónok, forkok és egyéb másolatok szintén 
megőrizhetik. A friss munkafa tisztasága ezért nem jelenti a korábbi tartalom eltűnését.
A .gitignore az újonnan figyelmen kívül hagyandó fájlok kezelésében segít. Nem törli a már 
követett fájlt a történetből, és nem von vissza semmilyen külső jogosultságot. A Git nem a 
token kibocsátója: az érvénytelenítést az a szolgáltatás végzi, amely a tokent elfogadja.
Valódi kiszivárgás esetén
A hitelesítő adat visszavonása vagy rotációja a lényegi jogosultsági intézkedés. Ezzel 
párhuzamosan vizsgálni kell, milyen hozzáférés történhetett, és hol maradhattak másolatok. 
A történet tisztítása külön feladat; együttműködő repóban a history átírása mások munkáját 
is érintheti.
A tisztítás nem ad teljes garanciát arra, hogy az érték sehol nem maradt meg. Éppen ezért 
nem helyettesítheti a visszavonást. A cél először az, hogy a birtokolt régi adat ne jogosítson 
további hozzáférésre.
Titokkeresés és hatókör
A jelenlegi könyvtáron végzett Trivy filesystem secret scan a kiválasztott tartalmat vizsgálja:
TERMINÁL · BASH
trivy fs --scanners secret --exit-code 1 ./source
Ez a példa létező source könyvtárat feltételez. Nem ígéri a teljes Git-history automatikus 
bejárását. Egy korábbi commit külön exportált pillanatképének vizsgálata is csak arra a 
pillanatképre ad eredményt. A keresési szabályoknak is van felismerési határuk: nem minden
tetszőleges jelszó alakja különböztethető meg egy közönséges szövegtől.
SBOM • Kockázat • Titok • Eredet 16

### Jegyzet – 17. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
14. Titokátadás buildkor és futáskor
A buildhez és a futó alkalmazáshoz szükséges hitelesítést külön kezeljük. Egy privát függőség 
letöltéséhez használt hozzáférésre például a végleges szolgáltatásnak nem feltétlenül van 
szüksége. A futó alkalmazás API-tokenjének pedig nem kell az image rétegeibe kerülnie.
A BuildKit secret mount átmenetileg hozzáférhetővé tesz egy titkot a megfelelő buildlépésben.
A buildkód ettől még kiírhatja vagy belemásolhatja egy kimeneti fájlba; az átadási 
mechanizmus nem javítja ki az ilyen műveletet. Az ARG és az ENV általános használata nem 
megfelelő helyettesítője a buildtitkok kezelésének.
Compose secret mint futáskori fájl
A következő általános Compose-részlet egy már létező app:local image-et és egy hostoldali 
fájlt feltételez. A programnak támogatnia kell az API_TOKEN_FILE beállítást és a fájl olvasását; a
Compose ezt nem valósítja meg helyette.
COMPOSE · YAML
services:
  app:
    image: app:local
    environment:
      API_TOKEN_FILE: /run/secrets/api_token
    secrets:
      - api_token
secrets:
  api_token:
    file: ./.local-secrets/api_token
A környezeti változó itt fájlutat, nem tokenértéket tartalmaz. A szolgáltatás csak a neki 
megadott secrethez kap hozzáférést. A helyi forrásfájl létezését és jogosultságait biztosítani 
kell, és a konténer felhasználójának olvasnia kell tudni a csatolt tartalmat.
Mi a különbség a központi titokkezelőhöz képest?
A lokális, fájlalapú Compose-megoldás önmagában nem titkosított központi vault. A hostoldali
fájlt is védeni kell. Egy központi rendszer további szolgáltatásokat adhat: jogosultságkezelést, 
auditnaplót, rövid életű hitelesítő adatokat és rotációt. Ezek pontos képességei a választott 
terméktől és beállításoktól függenek.
A titkosított konfigurációs fájl megint más szerepet tölt be. Például a SOPS és age a fájlok 
titkosított tárolásában segíthet; a visszafejtési jogosultságot ettől még kezelni kell, és az 
alkalmazás hozzáférését külön kell visszavonni. A titkosítás, az átadás és a rotáció nem 
csereszabatos fogalom.
SBOM • Kockázat • Titok • Eredet 17

### Jegyzet – 18. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
15. Rotáció: az új működjön, a régi ne
A rotáció a hitelesítő adat szabályozott cseréje. Nem elég létrehozni egy új értéket: a használó 
folyamatnak át kell állnia rá, a régi jogosultságnak pedig a megfelelő időben meg kell szűnnie.
A pontos sorrend a szolgáltatás képességeitől és az esemény sürgősségétől függ.
Tervezett cserénél egy rendszer megengedhet rövid átfedést a kiesés elkerülésére. 
Kiszivárgásnál a gyors visszavonás fontosabb lehet, mint az ilyen kényelmes átmenet. Az 
alkalmazásnak újra kell olvasnia a fájlt, frissítenie kell a konfigurációt vagy újra kell indulnia;
egy hostfájl megváltoztatása önmagában nem bizonyítja az alkalmazás átállását.
A kétoldali ellenőrzés
A rotáció végső próbájában a régi hitelesítő adat legyen elutasítva, az új pedig elfogadva 
ugyanazon lényegi művelethez. Tokenes HTTP API-nál ez például megfelelően definiált 401-es
és 200-as eredményt jelenthet. A pontos státusz az API szerződésétől függ.
A régi tokenre várt elutasítás a teszt szempontjából siker. Ezért különítsük el a szolgáltatás 
válaszkódját a tesztprogram kilépési kódjától. Egy ellenőrző kliens 0-val léphet ki akkor is, ha 
HTTP 401-et kapott, amennyiben éppen ezt kellett bizonyítania.
Az eredmény korlátja
A próba azt mutatja, hogy a vizsgált szolgáltatás a régi és az új hitelesítő adatról a várt módon 
dönt. Nem bizonyítja az összes másolat törlését, és nem feltétlenül fedi le más rendszerekhez 
vagy korábban kiadott munkamenetekhez tartozó hozzáféréseket. A visszavonás 
szemantikáját mindig az adott szolgáltatásnál kell megérteni.
Gondold végig: miért elégtelen bizonyíték az, hogy az új tokennel egyszer sikerült bejelentkezni?
SBOM • Kockázat • Titok • Eredet 18

### Jegyzet – 19. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
16. Hash és digest: melyik bájtokat 
azonosítjuk?
A kriptográfiai hash függvény egy tetszőleges hosszúságú bájtsorozatból rögzített méretű 
értéket számít. Ezt nevezzük digestnek. Azonos bájtokra ugyanazzal az algoritmussal azonos 
eredményt kapunk. Megfelelő hash esetén egy változtatás gyakorlati ellenőrzésben eltérő 
digestet eredményez; az algoritmus nem matematikailag egy-egy értelmű minden lehetséges 
bemenetre.
TERMINÁL · BASH
sha256sum artifact.bin
A parancs létező artifact.bin fájlt feltételez. A SHA-256 itt a fájl bájtjait azonosítja. Ha a fájl 
JSON, egy többlet szóköz vagy soremelés is változtatja ezeket a bájtokat akkor is, ha a 
feldolgozott adat jelentése ugyanaz marad.
Integritás és megbízható elvárás
A digest akkor segít az eltérés felismerésében, ha van mihez összevetni. Ha valaki a fájlt és a 
mellé tett checksumot is lecseréli, az új páros egymással továbbra is egyezhet. A várt digest 
forrásának megbízhatósága ezért külön kérdés.
A hash nem nevezi meg a kiadót, nem írja le a buildfolyamatot, és nem minősíti a program 
működését. Ezekhez más bizonyíték kell. A digest azonosító és integritási eszköz, nem önálló 
személyazonossági állítás.
Nem minden SHA-256 ugyanazt a tárgyat jelöli
A Git commitazonosító a forrásállapothoz kapcsolódik. A Docker image-ID a kép konfigurációs
objektumához, a registry manifest digest a manifesthez tartozik. Egy mentett image.tar fájl 
hash-e pedig az archívum konkrét bájtjait azonosítja. Bár több helyen szerepelhet SHA-256, 
nem szabad ezeket automatikusan egyenlőnek tekinteni.
Az azonosító mellé tehát mindig nevezzük meg a tárgyat: forrás, manifest, image-konfiguráció
vagy mentett fájl. Egy tag követhető név lehet, de a név később más tartalomra mutathat.
SBOM • Kockázat • Titok • Eredet 19

### Jegyzet – 20. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
17. Digitális aláírás és OpenSSL-kontroll
Digitális aláíráskor a privát kulcs segítségével a tartalomhoz kapcsolódó aláírás készül. A 
megfelelő nyilvános kulccsal ellenőrizhető, hogy az aláírás megfelel-e a vizsgált bájtoknak. Az
ellenőrzőnek megbízható módon kell tudnia, melyik nyilvános kulcsot fogadja el.
Az aláírás nem titkosítás: a fájl ettől még olvasható lehet. Nem is sérülékenységi scan. Egy 
hibás program ugyanúgy aláírható, mint egy jól működő. Ha a privát kulcs illetéktelen kézbe 
kerül, az aláírás technikai érvényessége önmagában nem elég a bizalomhoz.
Teljes, elkülönített helyi példa
A Bash-blokk OpenSSL-t és mktemp parancsot igényel. Külön shell-környezetben, ideiglenes 
könyvtárban mesterséges tartalmat és próba-RSA-kulcspárt készít.
TERMINÁL · BASH
(
  set -eu
  work=$(mktemp -d)
  trap 'rm -rf -- "$work"' EXIT
  cd "$work"
  umask 077
  printf 'tanulasi artifact\n' > artifact.bin
  openssl genpkey -algorithm RSA \
    -pkeyopt rsa_keygen_bits:2048 -out private.pem
  openssl pkey -in private.pem -pubout -out trusted.pub
  openssl dgst -sha256 -sign private.pem \
    -out artifact.sig artifact.bin
  openssl dgst -sha256 -verify trusted.pub \
    -signature artifact.sig artifact.bin
  cp artifact.bin changed.bin
  printf '!\n' >> changed.bin
  if openssl dgst -sha256 -verify trusted.pub \
      -signature artifact.sig changed.bin; then
    echo 'HIBA: a módosított fájlt elfogadta.' >&2
    exit 1
  else
    echo 'Elvárt eredmény: a módosított fájl elutasítva.'
  fi
)
A umask 077 szűkíti az új fájlok alapértelmezett jogosultságát. A genpkey létrehozza a privát 
kulcsot, a pkey -pubout a nyilvános részt írja ki. A dgst -sign aláír, a dgst -verify ellenőriz. 
Az eredeti fájlra Verified OK várható. A módosított másolatnál nem nulla ellenőrzési kód a 
kívánt eredmény.
A feltételes ág kezeli a várt sikertelenséget. A negatív kontroll előfeltétele az ugyanazzal a 
kulccsal és aláírással sikeres pozitív ellenőrzés. A hibakimenetet is olvasd el: a nem nulla kód 
működési hibát is jelezhet, amit üzemi ellenőrzéskor külön kell kezelni.
A trap törli az ideiglenes könyvtárat és a próbakulcsot. A trusted.pub helyi referencia, nem 
igazolt kiadói identitás. A módosított fájl újraaláírása már más állítást ellenőrizne.
SBOM • Kockázat • Titok • Eredet 20

### Jegyzet – 21. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
18. Eredet, attestation és Cosign/Sigstore
Az integritás azt kérdezi, változott-e a tárgy a megadott elváráshoz képest. Az eredet 
vizsgálata további kérdéseket tesz fel: milyen forrásból, milyen builderrel és milyen 
folyamattal készült? A provenance ilyen előállítási adatokról szóló strukturált állítás.
Az attestation egy meghatározott tárgyról tett, ellenőrizhető formában közölt állítás. Szólhat 
például az eredetről vagy más vizsgálati eredményről. A pontos formátum és az aláírási keret 
számít: az állítás tartalmát, az aláíróját és a megnevezett artifactot együtt kell ellenőrizni.
A különbségek egymás mellett
Bizonyíték Mire irányul?
SBOM Milyen összetevőket ismertünk fel?
Fájlaláírás Ehhez a tartalomhoz érvényes-e az aláírás az elfogadott kulccsal?
Provenance Milyen előállítási folyamatot állítanak az artifactról?
Identitásellenőrzés A várt kiadóhoz vagy folyamathoz kötjük-e az aláírót?
Egy SBOM aláírása nem automatikusan teljes build-provenance. A leltár bájtjainak 
sértetlenségét ellenőrizhetjük úgy is, hogy továbbra sem tudunk eleget a buildkörnyezetről. 
Fordítva: az eredetadat nem helyettesíti a sérülékenységi értékelést.
Cosign és Sigstore szerepe
A Cosign a szoftverartifactok aláírásának és ellenőrzésének eszköze. A Sigstore ökoszisztéma 
identitáshoz kapcsolt tanúsítványokat és átláthatósági mechanizmusokat is használhat. 
Identitásalapú ellenőrzésnél nem elegendő „valamilyen érvényes tanúsítványt” elfogadni: a 
várt identitást és kibocsátót is meg kell kötni.
A „keyless” megnevezés nem azt jelenti, hogy nincs kriptográfiai kulcs. A hangsúly a rövid 
életű kulcsokon és az identitáshoz kötött működésen van, nem egy tartós privát kulcs kézi 
terjesztésén. Az elfogadott identitást és a bizalmi gyökereket ettől még meg kell határozni.
Ez a témakör a helyi aláírási kontrolltól a szervezeti kiadási bizalom felé vezet. A megfelelő 
szintet az igény határozza meg: ne nevezzünk egy egyszerű helyi próbát teljes ellátásilánc-
bizonyítéknak.
SBOM • Kockázat • Titok • Eredet 21

### Jegyzet – 22. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
19. Automatizálás, a scanner bizalma és AI-
val támogatott munka
A CI-ben célszerű elkülöníteni az artifact előállítását, a bizonyítékgyűjtést, a policy 
alkalmazását és az eredmények megőrzését. A kapu valódi, az adott artifacthoz tartozó 
jelentést értékeljen. A szintetikus tesztadat a kapu tesztelésére való, nem az aktuális csomag 
helyettesítő bizonyítéka.
GitHub Actions és diagnosztika
A scan után a policy parancsa őrizze meg a blokkoló kilépési kódot. A jelentések feltöltése 
hibás futásnál is hasznos: GitHub Actionsben az always() feltétel erre alkalmazható egy 
megfelelően kiválasztott diagnosztikai lépésnél. A feltöltés sikerét ne keverjük össze a 
biztonsági ellenőrzés sikerével.
A reporthoz tartozzon artifactazonosító, forrásazonosító, időpont, scannerverzió, adatbázis-
metaadat és konfiguráció. A hozzáférést és megőrzési időt is tervezzük meg, mert egy 
részletes lelet vagy log érzékeny rendszerinformációt tartalmazhat. A titkok és privát kulcsok 
nem diagnosztikai mellékletek.
Egy workflow önmagában nem állít be kötelező merge-szabályt, és nem jelenti 
automatikusan, hogy deploy történt. A repóvédelmi és kiadási szabályt külön kell 
összekapcsolni a tényleges ellenőrzésekkel. A kihagyott lépés nem ugyanaz a bizonyíték, mint 
a sikeresen végrehajtott vizsgálat.
Az ellenőrző eszközt is ellenőrizzük
A scanner verziójának vagy image-digestjének rögzítése segít abban, hogy ne változzon 
észrevétlenül a használt program. Nem tesz megbízhatóvá egy eleve ellenőrizetlen változatot,
és nem helyettesíti a későbbi frissítést. Ellenőrzött beszerzési forrás, szűk jogosultság és 
tervezett frissítési rend együtt szükséges.
A program és az adatbázis frissessége külön kérdés. Egy rögzített scanner használhat új 
adatbázist; egy aktuális program pedig működhet régi adatokkal. Az adatbázis frissítésének 
hibája ne legyen csendben zöldre alakítva.
AI: hipotézis, majd bizonyítás
Az agent segíthet a jelentés áttekintésében, az advisory feltételeinek összefoglalásában és a 
kódút megkeresésében. Kérj tőle konkrét hivatkozást, minimális javítást és olyan próbát, 
amely megcáfolhatja a saját állítását. Egy hasznos utasítás például:
Kösd a kiválasztott leletet a komponenshez és a tényleges kódúthoz. Nevezd meg, mit tudunk és 
mi bizonytalan. Javasolj kis javítást, majd pozitív és negatív ellenőrzést. A policy-t és a teszt 
elvárását ne gyengítsd a siker kedvéért.
Az AI magyarázatát a diff és a tényleges futási eredmény alapján értékeld. Valódi titok és 
privát kulcs helyett maszkolt vagy szintetikus adatot adj neki.
SBOM • Kockázat • Titok • Eredet 22

### Jegyzet – 23. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
20. Önellenőrző kérdések és válaszvázlatok
Kérdések
1. Miért lehet egyszerre zöld a funkcionális teszt és indokolt egy biztonsági blokkolás?
2. Miben különbözik a forráskönyvtár, az image és a futó rendszer vizsgálata?
3. Miért kell az SBOM-ot konkrét artifacthoz kapcsolni?
4. Mi a különbség a CycloneDX és a Trivy között?
5. Jelent-e biztonsági PASS-t a sikeresen elkészült findings.json?
6. Mely adatokat keresnéd ki egy konkrét sérülékenységi leletből?
7. Miért nem elegendő a súlyossági kategória a helyi érintettség eldöntéséhez?
8. Miben különbözik a BLOCK az ERROR állapottól?
9. Mitől lesz egy kivétel ellenőrizhető és korlátozott?
10. Miért szükséges új build egy függőséglista módosítása után?
11. Mit bizonyít a szintetikus negatív kontroll, és mit nem?
12. Miért nem oldja meg a kiszivárgást a token Gitből való törlése?
13. Mi a különbség a BuildKit secret és a lokális Compose secret szerepe között?
14. Miért kell a régi hitelesítő adattal is próbát végezni rotáció után?
15. Miért nem nevezi meg a kiadót a csomag mellé tett checksum?
16. Mit kell változatlanul hagyni az aláírás negatív kontrolljában?
17. Miben különbözik az aláírt SBOM és a build-provenance?
18. Milyen bizonyítékot kérnél egy AI által javasolt biztonsági javításhoz?
Válaszvázlatok
1. Más kérdésre válaszolnak. A funkcionális teszt meghatározott működést vizsgál; a 
biztonsági lelet olyan komponensre vagy kódútra is vonatkozhat, amelyet a teszt nem fed le.
2. A forrás és lockfile a deklarált vagy feloldott bemeneteket, az image a csomagolt 
környezetet, a futó rendszer pedig további konfigurációt és kitettséget mutathat. Az egyik 
eredménye nem terjeszthető automatikusan a másikra.
3. A név vagy a változó tag nem elég a későbbi visszakereséshez. Tudni kell, melyik konkrét 
kiadás összetevőit írja le a dokumentum.
4. A CycloneDX adatcsere-formátum és szabványos modell; a Trivy vizsgáló eszköz, amely 
ilyen formátumú leltárt is előállíthat.
5. Nem. A fájl gyűjtési eredmény; a tárgy, a frissesség és a befejezettség ellenőrzése után a 
policy külön dönt. A nulla találati kilépési kód sem automatikus kiadási engedély.
SBOM • Kockázat • Titok • Eredet 23

### Jegyzet – 24. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
6. Target, csomagnév, telepített verzió, advisoryazonosító, súlyosság és javított 
verzióinformáció. Ezeket a leltárral és az advisory feltételeivel kapcsolnám össze.
7. A kódút elérhetősége, a bemenet befolyásolhatósága, a jogosultság és a helyi hatás külön 
vizsgálat. A nem érintett állításhoz is bizonyíték szükséges.
8. BLOCK esetén értelmezhető szabály alapján blokkolunk. ERROR esetén nem áll 
rendelkezésre megbízható értékelés. Mindkettő megállíthatja a sikeres továbbhaladást, de 
más javítást igényel.
9. Pontos hatókör, komponens/verzió/lelet, indok, bizonyíték, felelős és jóváhagyás, lejárat, 
valamint újraértékelési feltétel tartozik hozzá. Nem törli el a leletet.
10. A kész image tartalmát a forráslista átírása nem cseréli le. Új artifact, annak új leltára és 
scanje, valamint működési próba szükséges.
11. Azt vizsgálja, hogy az ellenőrző mechanizmus felismeri-e az ismert hibát. Nem bizonyítja 
egy valódi csomag aktuális sérülékenységi állapotát.
12. A történet és másolatok megőrizhetik az értéket, a jogosultságot pedig nem a Git kezeli. A 
kibocsátónál kell visszavonni vagy rotálni.
13. A BuildKit secret buildlépésben ad át titkot; a Compose secret a futó szolgáltatásnak 
biztosíthat fájlt. Egyik sem helyettesíti automatikusan a központi titokkezelés minden 
képességét.
14. Az új adat működése önmagában nem bizonyítja a régi jogosultság megszűnését. A két 
eredmény együtt mutatja a kívánt átállást a vizsgált szolgáltatásban.
15. A fájl és a checksum együtt lecserélhető. A digest nem tartalmaz kiadói identitást; a várt 
érték megbízható forrása is szükséges.
16. A korábban sikeresen használt nyilvános kulcsot és az eredeti aláírást. Csak a vizsgált fájl 
másolatát módosítjuk. Újraaláírással már nem ugyanazt az állítást tesztelnénk.
17. Az aláírt SBOM a leltár tartalmához kapcsol aláírást; a provenance az artifact 
előállításáról tesz állítást. A két dokumentumtípus nem helyettesíti egymást.
18. Reprodukálható hibát, kódra és advisoryra hivatkozó indokot, kis diffet, változatlanul 
érdemi pozitív/negatív ellenőrzést és valódi futási eredményt. A megmaradó bizonytalanságot
is kérném.
SBOM • Kockázat • Titok • Eredet 24

### Jegyzet – 25. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
21. Fogalomtár és továbbolvasás
Fogalom Rövid jelentés
Artifact Előállított, azonosítható eredmény, például image vagy archívum.
Advisory Biztonsági hibáról, feltételeiről és javításáról szóló tájékoztató.
Attestation Egy meghatározott tárgyról strukturáltan közölt, ellenőrizhető állítás.
CVE Nyilvánosan ismert sérülékenységhez rendelt azonosító.
DevSecOps Biztonsági szempontok beépítése a fejlesztés és üzemeltetés folyamatos munkájába.
Digest Egy meghatározott bájtsorozathoz számított hash-érték.
Kitettség Az érintett felület elérhetősége és a befolyásolható bemenethez való kapcsolata.
Negatív kontroll Olyan próba, amelyben egy ismert hibának elutasítást kell okoznia.
Policy Az elfogadás, blokkolás és kivételkezelés rögzített szabálya.
Provenance Az artifact előállításának eredetéről szóló adat vagy állítás.
purl Package URL; strukturált csomaghivatkozás.
Rotáció Hitelesítő adat szabályozott cseréje és a régi hozzáférés megszüntetése.
SBOM Szoftverösszetevő-leltár.
Security gate A folyamat továbbhaladását biztonsági szabály szerint értékelő kapu.
Tranzitív függőség Másik komponens által igényelt függőség.
Visszavonás Egy korábbi hitelesítő adat vagy jogosultság érvénytelenítése.
Elsődleges dokumentáció
Az alábbi források a fogalmak és parancsok hivatalos dokumentációjához vezetnek. Az 
eszközök felülete és támogatása változhat; a használt változat dokumentációját is ellenőrizd. 
A jegyzet szakmai ellenőrzésének dátuma: 2026. szeptember 23.
• Trivy: SBOM-előállítás.
• Trivy: jelentésformátumok.
• Trivy: találati kilépési kód és általános beállítások.
• Trivy: secret scanning.
• CycloneDX: a szabvány áttekintése.
• SPDX: specifikációk.
• Package URL: specifikáció.
SBOM • Kockázat • Titok • Eredet 25

### Jegyzet – 26. oldal

FELHŐ ÉS DEVOPS ALAPOK 05 / HALLGATÓI JEGYZET
• Docker: build secrets.
• Docker: Compose secrets használata.
• GitHub: érzékeny adatok eltávolítása egy repositoryból.
• GitHub Actions: kifejezések és státuszfüggvények.
• OpenSSL: dgst parancs.
• Sigstore: aláírás-ellenőrzés.
• SLSA: provenance.
• SOPS: titkosított fájlok kezelése.
A tananyag végére azt érdemes biztosan el tudni mondani: mit vizsgáltunk, mit bizonyít az 
eredmény, mi maradt bizonytalan, és mi legyen a következő ellenőrizhető lépés? Ez köti 
össze az eszközök használatát a megalapozott döntéssel.
SBOM • Kockázat • Titok • Eredet 26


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


