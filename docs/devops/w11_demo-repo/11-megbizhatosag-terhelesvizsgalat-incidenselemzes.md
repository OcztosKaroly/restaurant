# 11. gyakorlat – Megbízhatóság, terhelésvizsgálat és incidenselemzés

> Ez a f?jl az adott gyakorlat jegyzet?nek g?ppel olvashat? v?ltozata. A teljes tananyag k?zvetlen?l ebb?l a Markdown-f?jlb?l olvashat?; az eredeti PDF-ek hivatkoz?si alapk?nt ugyanebben a k?nyvt?rban maradnak.

## Források

- Jegyzet: [`11. gyakorlat - Megbízhatóság, terhelésvizsgálat, incidenselemzés - jegyzet.pdf`](./11. gyakorlat - Megbízhatóság, terhelésvizsgálat, incidenselemzés - jegyzet.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet - 1. oldal

2026 ŐSZ  •  12. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ
FELHŐ ÉS DEVOPS ALAPOK
12 / SYLLABUS
Reprodukálható terhelés.
Igazolt helyreállítás.
Tartós tanulság.
Megbízhatóság, recovery és postmortem
Részletes hallgatói olvasmány a terheléses mérés, az incidenskezelés és a 
helyreállítás megértéséhez. Magyarázott k6-példa, Kubernetes-eszközök, timeout, 
retry, idempotencia és ellenőrizhető postmortem-teendők.
Mérés  › Helyreállítás  › Tanulás
Összehasonlítható feltételek • Bizonyított eredmény • Ellenőrizhető kontroll
Részletes hallgatói olvasmány
A 12. gyakorlat 24 diás, v2 elméleti prezentációjához
2026. őszi félév • 2026. szeptember 24.

### Jegyzet - 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 2
12. gyakorlat – Megbízhatóság, helyreállítás 
és postmortem
Terhelésből megértés, helyreállításból bizonyíték
Egy szolgáltatás kis forgalomnál kifogástalanul működik. Amikor sokan használják, a 
válaszok lassulnak, egyre több kérés jár időtúllépéssel, a kliensek pedig újra próbálkoznak. Az 
üzemeltető visszaállít egy korábbi verziót, a műszerfal javulni kezd. Mikor mondható ki, hogy 
a szolgáltatás helyreállt? Elég, ha a konténerek futnak, vagy meg kell nézni azt is, hogy a 
felhasználók ismét be tudják fejezni a műveleteiket?
A kérdés nem pusztán technikai. Egyszerre kell érteni a mérés feltételeit, a rendszer korlátait, 
a beavatkozás hatását és a következtetés bizonyítékait. Ez a jegyzet a 12. gyakorlat 24 diás, v2 
elméleti prezentációjának részletes párja. A korábbi megfigyelhetőségi ismeretekre épít, de 
önálló olvasmányként is végigvezeti a gondolatmenetet: mit terhelünk, mit mérünk, hogyan 
csökkentjük a hatást, és mitől lesz egy tanulság ténylegesen működő védelem?
Mérési szerződés  › Igazolt helyreállítás  › Tartós kontroll
A módszertan és az eszköz ugyanarra a kérdésre válaszoljon: milyen bizonyíték alapján döntünk?
A példák általános tanulási helyzetek, nem egy konkrét órai alkalmazás futtatási útmutatói. A 
megadott számok szemléltetők; az elfogadási küszöböt, a terhelést és az időkorlátot minden 
rendszerhez külön kell megválasztani. A konfigurációs részletek értelmezése ugyanolyan 
fontos, mint a parancsok alakja.
Olvasási útvonal
A prezentáció része A jegyzet fejezetei
1–4. dia: felhasználói eredmény, 
időtávok és munkafolyamat 1–3. fejezet
5–8. dia: mérési szerződés, 
terhelési modellek és k6 4–8. fejezet
9–12. dia: megfigyelés, sorok, 
CPU és kubectl 9–12. fejezet
13–16. dia: koordináció, 
hipotézis, mitigation és rollback 13–16. fejezet
17–20. dia: timeout, retry, 
idempotencia és hibaterjedés 17–20. fejezet
21–24. dia: recovery, 
postmortem, kontroll és AI 21–24. fejezet
A 25. fejezet húsz önellenőrző kérdést és magyarázott választ tartalmaz. A 26. fejezet 
fogalomtárral és elsődleges forrásokkal segíti az ismétlést. A számozott forrásjelölések a 
dokumentum végén található listára mutatnak.

### Jegyzet - 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 3
1. A megbízhatóság felhasználói eredmény
A megbízhatóságot könnyű összekeverni azzal, hogy valami fut. Egy alkalmazásfolyamat 
azonban akkor is élhet, amikor nem tud adatot menteni. Egy hálózati végpont válaszolhat 
úgy, hogy a kért tartalom hibás. Egy háttérfeldolgozó átveheti a feladatot, miközben a sorban 
várakozó munka már csak órák múlva készül el. A technikai életjel ezért szükséges 
megfigyelés lehet, de más állítást támaszt alá, mint a felhasználói siker.
Először mondatban írjuk le az elvárt eredményt. Például: „A jogosult felhasználó az érvényes 
adatokat el tudja menteni, és az eredményt a megadott időn belül vissza tudja olvasni.” Ez 
már megmutatja, milyen műveletet kell mérni. A puszta „az API elérhető” állítás ennél 
kevesebbet követel meg, ezért önmagában nem elegendő a szolgáltatás teljes értékeléséhez.
A jó mérés határai
A health végpont szerepe az, hogy egy meghatározott technikai állapotról gyors visszajelzést 
adjon. A tartalma az alkalmazás megvalósításától függ: lehet egyszerű folyamatjel, de 
ellenőrizhet függőségeket is. Attól, hogy a végpont neve health, még nem ismerjük a 
lefedettségét. Mindig a mögöttes ellenőrzést kell megérteni. [1]
Képzeljünk el egy szolgáltatást, amelynek technikai végpontja ezerszer sikeresen válaszol, 
miközben tíz valódi mentési kérésből öt hibás. Ha minden kérést együtt számolunk, a 
sikerarány kedvezőnek tűnik. A felhasználói műveletek felének hibája azonban ettől nem lesz 
kisebb. A mérési kör meghatározása tehát a helyes következtetés alapja.
A helyreállítás megfogalmazásakor ugyanez a gondolat tér vissza. Nem elég azt mondani, 
hogy „újra zöld a rendszer”. Meg kell nevezni, mely műveletek milyen terhelés és milyen 
időablak mellett adtak megfelelő eredményt. Ez a pontosítás teszi az üzemeltetési állítást 
ellenőrizhetővé.

### Jegyzet - 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 4
2. SLI, SLO és a helyi teszt eredménye
Az SLI egy szolgáltatási tulajdonság mérőszáma. Lehet sikerességi arány, határidőn belüli 
teljesülés vagy megfelelő frissességű adatok aránya. Az SLO az ehhez választott cél és 
időablak. A mérőszám és a cél külön fogalom: attól, hogy kiszámoltuk a hibaarányt, még nem 
mondtuk meg, milyen értéket tartunk elfogadhatónak. [2]
Egy szemléltető sikerességi SLI képlete: sikeres jogosult műveletek száma osztva az összes 
jogosult művelet számával. Ha ezer műveletből kilencszázkilencven sikeres, az arány 99%. A 
nevezőből nem szabad utólag azért kihagyni a kellemetlen eseteket, hogy a mutató jobban 
nézzen ki. A jogosultsági szabályt a mérés előtt rögzítjük.
Mit jelent egy sikeres terheléses teszt?
Egy egyperces kísérlet azt igazolhatja, hogy a vizsgált verzió a megadott tesztadatokkal és 
terhelési profillal teljesítette az előre választott feltételeket. Nem bizonyítja, hogy harminc 
napon át minden felhasználónál ugyanez történik. A helyi környezet nem feltétlenül 
tartalmazza az összes hálózati útvonalat, adattípust, integrációt és csúcsterhelést.
Ez nem teszi értéktelenné a rövid tesztet. Egy célzott regressziós ellenőrzés éppen azért 
hasznos, mert gyorsan és ismételhetően vizsgál egy fontos feltételt. A hiba az lenne, ha a 
bizonyíték hatókörét észrevétlenül kiterjesztenénk. A „helyreállt a vizsgált művelet a 
megadott profil mellett” pontosabb állítás, mint a korlátlan „minden rendben”.
A hibakeret is az adott célból értelmezhető. 99,9%-os kérésalapú célhoz 0,1% megengedett 
rossz esemény tartozik. A rövid tesztben látott 1% hiba e megengedett arány tízszerese, de a 
teljes időablak felhasznált hibakeretéhez a forgalom és az időbeli lefedettség is szükséges. A 
számolást mindig a választott eseménydefinícióhoz kötjük.

### Jegyzet - 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 5
3. Hatáscsökkentés, helyreállítás és tartós 
javítás
Incidens alatt az első fontos eredmény a felhasználói hatás csökkenése. Ezt nevezzük 
mitigationnek. Lehet forgalomkorlátozás, egy problémás funkció ideiglenes kikapcsolása vagy 
egy ismert korábbi állapot visszaállítása. A művelet akkor is hasznos lehet, ha a kiváltó ok 
minden részlete még nem ismert. A gyorsaság azonban nem jelenthet ellenőrizetlen 
találgatást. [3]
A helyreállítás ennél konkrétabb eredmény: a szolgáltatás ismét a választott elfogadási 
feltételek szerint működik. A tartós javítás pedig azt a rendszerbeli problémát vagy hiányzó 
védelmet kezeli, amely az esemény kialakulásához hozzájárult. Ugyanaz a változtatás néha 
mindhárom szerepet betölti, máskor több külön lépésre van szükség.
Eredmény Alapkérdés Példa a bizonyítékra
Hatáscsökkentés Kevesebb felhasználót érint-e a hiba? A hibás műveletek és a várakozás csökkenése.
Helyreállítás Ismét teljesül-e a szolgáltatási feltétel? Összehasonlítható terhelés melletti sikeres mérés.
Tartós javítás Mi változott az ismétlődés ellen? Új kontroll és annak pozitív, negatív próbája.
Miért nem várunk mindenre egyszerre?
Tegyük fel, hogy egy változtatás után hibák jelentek meg, és az előző verzió kompatibilisen 
visszaállítható. A visszaállítás csökkentheti a hatást, miközben az elemzés később tárja fel, 
melyik kódrészlet vagy beállítás volt döntő. A két tevékenység különválasztása segít az idő 
kezelésében: a felhasználók helyreállítását nem tartjuk fel egy hosszabb vizsgálat miatt.
A beavatkozás közben viszont bizonyítékot kell megőrizni. A korábbi állapot, a pontos 
időpont, a változtatás tartalma és az előtte látott jelek később már nehezebben 
rekonstruálhatók. Az incidens lezárása így nem egy dokumentum megírásával kezdődik: a 
későbbi tanulás feltételeit már a reagálás alatt teremtjük meg.

### Jegyzet - 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 6
4. A terheléses mérés szerződése
A terhelési teszt nem pusztán sok kérés elindítása. Olyan kísérlet, amelynek meg kell neveznie 
a vizsgált kérdést. Egy adott profil mellett romlik-e a sikerarány? Mekkora késleltetés jelenik 
meg? Melyik erőforrás vagy függőség válik korláttá? Más kérdéshez más munkaterhelés és 
más megfigyelés lehet megfelelő.
A mérési szerződés itt rövid, verziózott megállapodást jelent. Nem szabványos fájlformátum, 
hanem a félreértések megelőzésének eszköze. Tartalmazza a műveletet és a tesztadatokat, a 
kliens viselkedését, az időtartamot, az elfogadási és megállási feltételeket. Rögzíti azt is, 
milyen verziót és környezetet vizsgáltunk.
Rögzítendő elem Miért szükséges?
Művelet és jó eredmény A státuszkód önmagában kevés lehet.
Adatmennyiség és adateloszlás Ugyanaz az útvonal más adatokkal más költségű.
Terhelési modell Megkülönbözteti a felhasználószámot az érkezési rátától.
Bemelegítés és mérési idő A hideg és stabil állapot külön értelmezhető.
Verzió és erőforrások Segít a változás hatását elkülöníteni.
Megállási feltétel Korlátot ad az elfogadhatatlan hatásnak.
Az összehasonlítás rejtett változói
Két azonos parancs még nem feltétlenül két azonos mérés. Az első futás feltöltheti a cache-t, 
megnyithatja a kapcsolatokat vagy módosíthatja az adatbázist. A második már más állapotból 
indul. Ha közben a háttérfeladatok vagy a gép más folyamatai is változnak, további eltérés 
keletkezik.
A cél nem minden környezeti változó tökéletes megszüntetése. Inkább az, hogy ismerjük a 
fontosakat, és ne tulajdonítsunk minden különbséget a vizsgált módosításnak. Jelentős 
következtetéshez több futás és az ingadozás megfigyelése is indokolt lehet. Egyetlen kedvező 
szám helyett az ismételhető viselkedés érdekes.
A tesztet olyan környezetre és forgalomra tervezzük, amelynek terhelése a feladat része. Az 
előre rögzített megállási feltétel lehet például tartósan elfogadhatatlan hibaarány vagy 
gyorsan növekvő várakozó munka. Így a mérés nem válik céltalan erőforrás-felhasználássá.

### Jegyzet - 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 7
5. Zárt és nyílt terhelési modell
Zárt modellben adott számú virtuális felhasználó dolgozik. Egy VU következő iterációja az 
előző befejezése után indul. Ha a válasz lassul, az adott VU ritkábban indít új munkát. Nyílt 
modellben az iterációk kezdése ütemezett, és nem az előző iteráció befejezéséhez igazodik. A 
két modell eltérő használatot ír le. [4]
Egy virtuális felhasználó nem feltétlenül jelent valós embert. A script egy végrehajtási szála, 
amelynek viselkedését mi határozzuk meg. Lehet benne egyetlen HTTP-kérés, több egymást 
követő művelet, várakozás vagy adatfeldolgozás. Emiatt a VU, az iteráció és a HTTP-kérés 
számát külön kell olvasni.
Kézzel követhető gondolatkísérlet
Öt VU egyenként egy kérést küld iterációnként, külön várakozás nélkül. Ha egy kör átlagosan 
fél másodperc, ideális egyszerűsítéssel összesen körülbelül tíz kérés indul másodpercenként. 
Ha ugyanaz a kör két másodpercesre lassul, a ráta körülbelül kettő és félre csökken. A 
szolgáltatás lassulása tehát visszaveszi a generátor által adott terhelést.
Nyílt modellben ezzel szemben megcélozhatunk másodpercenként tíz körindítást. Ha a körök 
tovább tartanak, több egyidejű végrehajtásra lesz szükség. Az érkezési cél változatlan lehet, 
de ennek teljesítéséhez a generátornak is elegendő erőforrással kell rendelkeznie. A modell 
nem szünteti meg a fizikai korlátokat.
A zárt modell nem rossz, a nyílt pedig nem automatikusan jobb. Ha egy rögzített 
felhasználócsoport egymás után végzett műveleteit vizsgáljuk, a zárt modell értelmes lehet. 
Ha külső események adott érkezési ütemére vagyunk kíváncsiak, a nyílt modell közelebb 
állhat a kérdéshez. A választást a használati feltételezés indokolja.

### Jegyzet - 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 8
6. k6: terhelési profil és tényleges forgalom
A k6 scriptben leírható terhelésgenerátor. A konfiguráció megadja az iterációk szervezését, a 
script pedig a végrehajtott műveleteket. A constant-arrival-rate executor adott ütemű 
iterációindítást céloz. A rate és timeUnit együtt adja az ütemet, a duration a szakasz hosszát, a 
preAllocatedVUs az előre biztosított végrehajtókat. [5]
Egy tíz iteráció/s cél és egyperces időtartam névleg hatszáz körindítást jelent. Ez nem hatszáz 
garantáltan sikeres művelet. Kör maradhat el, kérés hibázhat, vagy egy iteráció több kérést 
tartalmazhat. A mért iterations, http_reqs és a hibajelek alapján ellenőrizzük, mi valósult 
meg.
Mit mond az el nem indított iteráció?
A dropped_iterations azt jelzi, hogy ütemezett iterációk nem indulhattak el. Arrival-rate 
végrehajtónál a rendelkezésre álló VU-k elégtelensége lehet az ok. Ez azonban nem feltétlenül 
csak a generátor hibája: a kiszolgáló lassulása meghosszabbíthatja a köröket, ezért több VU 
marad foglalt. Az ok megértéséhez mindkét oldalt nézzük. [6]
Ha száz tervezett körből húsz elmarad, a megvalósult nyolcvan kedvező válaszideje nem 
bizonyítja az eredeti célterhelés teljesítését. Az elmaradt munka nem jelenik meg sikeres vagy 
hibás HTTP-válaszként, mert a kérés el sem indult. A riportban ezért az eredmény minősége 
mellett a terhelés teljesülése is szerepeljen.
A túl kevés VU megemelése javíthatja a generátor képességét, de nem javítja meg 
automatikusan a szolgáltatást. Ha a cél valóban a változatlan érkezési ütem, több VU mellett a 
rendszer még erősebb terhelést kaphat. A kapacitás és a megállási feltétel együtt határozza 
meg, meddig folytatható a kísérlet.

### Jegyzet - 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 9
7. k6: check, threshold és üzleti siker
A check egy válaszra vagy más értékre vonatkozó logikai ellenőrzés. Megvizsgálhatja a 
státuszkódot, a válasz tartalmát vagy egy mező összefüggését. A threshold egy metrika 
összesített értékére adott elfogadási feltétel. A sikertelen check önmagában nem teszi 
sikertelenné a k6 folyamatot; a futás gépi minősítéséhez küszöböt is meg kell adni. [7]  [8]  
A kettő más szintet ír le. A „válasz státusza 200” egy konkrét eredmény vizsgálata. A „sikeres 
ellenőrzések aránya legyen 99% fölött” már a teljes mérésre vonatkozó feltétel. Több checket 
is futtathatunk egyetlen kérésre, ezért az összes check sikeraránya nem feltétlenül azonos a 
sikeres üzleti műveletek arányával.
Miért kellhet külön metrika?
Egy válaszon ellenőrizhetjük, hogy jó a státusz, érvényes a JSON és megfelelő az üzleti mező. 
Három checkből kettő sikerülhet úgy, hogy a művelet összességében nem elfogadható. Ha 
műveletarányt akarunk, egyetlen összetett sikerfeltételt is képezhetünk, és ennek eredményét 
minden jogosult művelet után egyszer rögzíthetjük.
A k6 saját Rate metrikája logikai vagy nem nulla értékek arányának összesítésére alkalmas. 
Ez más jelentés, mint a Prometheus rate() függvénye, amely counterből időegységre eső 
növekedést számol. Az azonos szó eltérő eszközökben eltérő fogalmat jelölhet. A metrika 
jelentését nem a nevéből, hanem a definíciójából olvassuk ki. [9]
A küszöbök egységét is mondjuk ki. A k6 http_req_duration értékei milliszekundumosak, így a 
p(95)<500 feltétel fél másodpercnél kisebb p95-öt kér. Egy arányhoz adott rate>0.99 szigorúan 
99% fölötti értéket jelent. A határesetek kezelését tudatosan válasszuk, mert kis mintánál 
egyetlen esemény is átlépheti a küszöböt.

### Jegyzet - 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 10
8. Egy terhelési példa soronként értelmezve
Az alábbi teljes k6 script egyetlen olvasási műveletet vizsgál. A célcímet a környezetből kapja; 
nincs beégetett szolgáltatás. A válasz szerződése ebben a szemléltető példában: HTTP 200 és 
olyan JSON, amelyben az id szövegként 42, a state pedig ready. Más művelethez ezt a feltételt 
is módosítani kell. A példa célja a mérési gondolkodás bemutatása, nem egy általános üzleti 
API előírása. [10]  [11]  
JAVASCRIPT
import http from 'k6/http';
import { check } from 'k6';
import { Rate } from 'k6/metrics';
const success = new Rate('business_success');
const target = __ENV.TARGET_URL;
if (!target) throw new Error('TARGET_URL is required');
export const options = {
  scenarios: {
    steady: {
      executor: 'constant-arrival-rate',
      rate: 10,
      timeUnit: '1s',
      duration: '1m',
      preAllocatedVUs: 20,
      maxVUs: 40,
    },
  },
  thresholds: {
    business_success: ['rate>0.99'],
    http_req_duration: ['p(95)<500'],
    dropped_iterations: ['count==0'],
  },
};
export default function () {
  const response = http.get(target, {
    timeout: '2s',
    redirects: 0,
    tags: { name: 'read-result' },
  });
  let body = null;
  try { body = response.json(); } catch (_) {}
  const ok = check(response, {
    'business result is valid': (r) =>
      r.status === 200 && body !== null &&
      body.id === '42' && body.state === 'ready',
  });
  success.add(ok);
}
Mit csinál, és mit nem csinál a kód?
A business_success metrika iterációnként egyszer kap mintát. Egy iterációban egy HTTP-
kérés van, az automatikus átirányítás ki van kapcsolva, és nincs alkalmazási retry. Így a 
tervezett kör, a kérés és a megvizsgált üzleti eredmény kapcsolata könnyen követhető. A 
hibás vagy nem JSON-válasz nem szakítja meg a tartalomellenőrzést: az eredmény 
sikertelenként kerül a metrikába.

### Jegyzet - 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 11
A profil tíz körindítást céloz másodpercenként. A húsz előre létrehozott VU és a negyvenes 
felső keret szemléltető beállítás; nem kapacitásajánlás. A kétmásodperces kérés-timeout 
szintén tesztparaméter. Nem következik belőle, hogy a szolgáltatás saját belső időkorlátjait is 
erre kell állítani.
A name tag stabil műveletnevet ad. Ez segíthet az azonos művelet eredményeinek 
összegzésében; nem minden lehetséges URL-címke vagy más dimenzió automatikus 
eltávolítását jelenti. Ha sokféle dinamikus azonosító van a forgalomban, a riportok 
címkézését külön is meg kell tervezni. [12]
Futtatás előtt a saját tesztkörnyezet valódi címét adjuk meg. Az alábbi service.example csak 
helyőrző:
TERMINÁL · BASH
k6 run -e TARGET_URL=https://service.example/result/42 load.js
A script nem telepíti a szolgáltatást, és a példacím létezését sem feltételezi. A három küszöb 
külön kérdésre válaszol: helyes-e az üzleti eredmény, elfogadható-e a válaszidő, és 
megvalósult-e minden tervezett körindítás? Sikeres futáskor is megőrizzük a tényleges 
kérésszámot és a környezet adatait. A p95 küszöb itt az összes HTTP-kérésre vonatkozik; a 
hibás válaszokat nem rejtjük el egy csak sikeres kéréseket tartalmazó szűrővel.

### Jegyzet - 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 12
9. Kliensmérés, metrika, log és trace együtt
A k6 kívülről figyeli a vizsgált műveletet. A Prometheus időben követhető metrikákat gyűjt, a 
Grafana pedig lekérdezésekből nézetet készít. A log egy esemény részleteit, a trace az 
összetartozó végrehajtási szakaszokat mutatja. Ezek az eszközök nem ugyanazt az adatot más 
színben rajzolják: eltérő megfigyelési pontokat adnak.
A k6 http_req_duration a kérés küldésének, a válaszra várakozásnak és a fogadásnak az 
idejéből áll; például a kapcsolat felépítésének minden költsége nem ebben a mutatóban 
szerepel. Egy iteráció teljes ideje további műveleteket is tartalmazhat. A szerveren belül mért 
idő megint más határok között keletkezik. A számok összevetése előtt tisztázzuk a mérési 
pontokat. [6]
Közös időablak, külön jelentések
Ha a külső késleltetés nő, miközben a kiszolgáló belső feldolgozási ideje változatlan, a 
kimaradt szakaszok is vizsgálandók. Lehet várakozás a belépési pontnál vagy hálózati 
probléma. Ha egy trace szerint a függőség hívása viszi el az idő nagy részét, célzottabban 
kérdezhetünk rá annak állapotára. Ez hipotézisalkotás, nem automatikus bizonyítás.
A p95 egy eloszlás összefoglalója, a trace egy konkrét végrehajtásé. A leglassabbnak látott 
trace nem feltétlenül reprezentálja a teljes forgalmat. Ugyanígy a logokból kiválasztott 
néhány hiba nem ad megbízható hibaarányt, ha nem ismerjük a teljes eseményhalmazt és a 
megőrzés szabályait.
A közös idővonalon jelöljük a terhelési szakaszt, a release-t és a beavatkozás idejét. Őrizzük 
meg a lekérdezés szűrőit is: mely útvonal, verzió vagy szolgáltatás szerepelt a nézetben? Ha 
két screenshot más szűrőt és más ablakot használ, a grafikonok eltérése önmagában semmit 
sem bizonyít a javításról.

### Jegyzet - 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 13
10. Kapacitás, sorban állás és túlterhelés
A rendszer korlátozott mennyiségű munkát képes feldolgozni. Ha a beérkező feladatok 
tartósan gyorsabban érkeznek, mint ahogy elkészülnek, a várakozó munka növekszik, 
amennyiben a rendszer sorba engedi őket. A felhasználói válaszidő ilyenkor a tényleges 
feldolgozásnál jóval hosszabb lehet. A sorban töltött idő is fogyasztja a rendelkezésre álló 
határidőt. [13]
Tegyük fel, hogy egy feldolgozó átlagosan másodpercenként nyolc feladatot fejez be, 
miközben tíz érkezik. Egyszerűsített, állandó ütemű modellben másodpercenként két 
feladattal nő a sor. Fél perc alatt hatvan befejezetlen feladat halmozódhat fel. A számolás nem 
jósolja meg egy valós rendszer minden részletét, de megmutatja, miért nem közömbös az 
érkezés és feldolgozás különbsége.
A sorhossz önmagában nem minden
Ugyanannyi várakozó feladat különböző munkatípusoknál eltérő késést jelenthet. Tíz rövid 
olvasás és tíz hosszú feldolgozás nem azonos terhelés. Az életkor, a feldolgozási sebesség és a 
munka összetétele ezért legalább olyan fontos lehet, mint a darabszám.
Az időtúllépések további munkát hozhatnak létre, ha a kliens újra próbálkozik, miközben az 
eredeti kérés a szerveren még fut. Ilyenkor a várakozás és az ismétlés egymást erősítheti. 
Nem minden rossz válaszidő oldható meg több retry-val; a túlterhelésnél éppen a további 
munka csökkentése lehet szükséges.
A szűk keresztmetszet helyét mérés dönti el. Lehet CPU, adatbáziskapcsolat, zárolás, külső 
szolgáltatás vagy korlátos munkaszálkészlet. A több alkalmazáspéldány akkor segít, ha a 
tényleges korlát ott van, és a közös függőségek elbírják a többletet. Ellenkező esetben csak 
több kérés versenyez ugyanazért a szűk kapacitásért.

### Jegyzet - 14. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 14
11. CPU request, limit és throttling
Kubernetesben a CPU request az ütemezéshez használt erőforrásigény. A CPU limit felső 
korlátot ad, amelyet a futtatási környezet CPU-idő korlátozásával érvényesít. A 1000m egy CPU-
nak megfelelő mennyiség, az 50m ennek huszada. A beállítás jelentését azonban nem szabad 
az alkalmazás mért viselkedésével összekeverni. [14]
Egy alacsony limit lehet megfelelő nagyon kis munkához, és elégtelen intenzív feldolgozáshoz. 
Ha a szolgáltatás lassulása egy limitcsökkentéssel esik egybe, az fontos nyom, de még nem 
teljes bizonyíték. Vizsgáljuk meg, hogy a terhelés, a korlátozási jel és a felhasználói eredmény 
összhangban van-e a magyarázattal.
Használat és korlátozás
Az átlagos CPU-használat elfedhet rövidebb csúcsokat. A limit és a mintavételezett használat 
különbségéből ezért nem mindig lehet megmondani, volt-e időszakos korlátozás. A 
throttlingot célzott, a környezetben valóban rendelkezésre álló jellel kell vizsgálni. Egy 
műszerfalon látható „CPU” felirat még nem nevezi meg, mit mér a grafikon.
A memória limitje másképp viselkedik: a túllépés folyamatmegszüntetéshez is vezethet. A 
CPU és memória korlátait ezért nem azonos történettel magyarázzuk. A restartok, az OOM-ra 
utaló állapot és a CPU-korlátozás más bizonyítékot és más beavatkozást kíván.
Egy jó összehasonlító kísérletben ugyanaz a verzió és terhelési profil fut, miközben a vizsgált 
erőforrás-beállítás változik. Ha egyszerre növeljük a replikaszámot, átírjuk a kódot és 
módosítjuk a limitet, a javulás oka nehezebben választható szét. A cél az oksági magyarázat 
erősítése, nem a lehető legtöbb változtatás kipróbálása.

### Jegyzet - 15. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 15
12. kubectl: célzott állapotvizsgálat
A kubectl a Kubernetes API-ján keresztül kérdez és módosít. Incidensnél először a célpontot 
kell helyesen azonosítani: melyik cluster, namespace, workload és konténer érintett? A jó 
parancs rossz környezetben nem a keresett bizonyítékot adja. Az alábbi parancsok olvasó 
jellegű megfigyeléseket mutatnak; a neveket saját értékekre kell cserélni. [15]
TERMINÁL · BASH
kubectl config current-context
kubectl -n team-space get pods
kubectl -n team-space describe pod service-pod
kubectl -n team-space logs service-pod --since=10m
kubectl -n team-space top pods
kubectl -n team-space rollout history deployment/service
A get rövid állapotképet ad, a describe részletesebb állapotot és kapcsolódó eseményeket 
mutat, a logs pedig az alkalmazás kimenetéhez visz. Többkonténeres Podnál a megfelelő 
konténert is ki kell választani. A logok időbélyegének és megőrzésének ismerete szükséges az 
idővonal összeállításához.
Az eszköz bizonyítási határa
A top CPU- és memóriahasználati adatot jelenít meg, működő Metrics Serverre támaszkodva. 
Nem közvetlen throttling-elemző eszköz. Ha a parancs nem ad adatot, az nem nulla erőforrás-
használatot jelent, hanem a mérési adatút állapotát is vizsgálni kell. [16]
A rollout history a Deployment megőrzött revízióiról tájékoztat. Nem teljes auditnapló az 
alkalmazás összes külső beállításáról. Egy adatbázisváltozás vagy egy hivatkozott 
konfiguráció tartalmának módosítása más helyen lehet követhető. A „mi változott?” 
kérdéshez a repository, a release-folyamat és a futási adatok együtt adhatnak választ.
A parancskimenet mellé érdemes elmenteni a pontos parancsot, a futtatás idejét és a 
célkörnyezetet. Így később nem kell találgatni, hogy egy log vagy állapotlista melyik 
példányhoz tartozott. A bizonyíték értéke jelentősen csökken, ha elveszik a környezete.

### Jegyzet - 16. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 16
13. Incidenskoordináció és közös idővonal
Egy incidensben nem csak a műszaki nehézség okozhat késést. A párhuzamos, 
összehangolatlan változtatások, az elvesző megfigyelések és a bizonytalan felelősségek is 
növelhetik a hatást. Ezért legyen világos, ki koordinál, ki végez beavatkozást és ki 
gondoskodik a tájékoztatásról. Kis csapatban egy személy több szerepet is elláthat, de a 
feladatok attól még különböznek. [17]
A közös idővonal nem utólagos emlékezetgyakorlat. Már az esemény alatt rögzítjük, mikor 
jelentkezett a tünet, mit mértünk, milyen döntést hoztunk és mi változott utána. Az 
időpontokat egyeztethető formában tároljuk; ha az egyik adat UTC, a másik helyi idő, ezt 
jelöljük.
Mit mondjon a státuszüzenet?
Egy rövid, hasznos üzenet megnevezi a felhasználói hatást, a biztosan ismert tényeket, az 
aktuális beavatkozást és a következő tájékoztatás várható idejét. Nem kell biztos okot ígérni, 
amíg azt nem támasztja alá adat. Az „ennek az okát még vizsgáljuk” pontosabb lehet egy 
korai, később visszavont magyarázatnál.
Például: „A mentési műveletek egy része lassú. Az érintett időszakban nőtt a várakozó munka. 
A forgalmi korlátozás hatását mérjük; a függőség lassulása még vizsgált hipotézis.” Ez a 
szöveg megkülönbözteti az észlelt hatást, a mérést, a cselekvést és a feltételezést.
A koordináció célja nem a kommunikáció mennyiségének növelése. Az a fontos, hogy a 
műszaki munka követhető maradjon, ne induljon két egymásnak ellentmondó beavatkozás, 
és a következő döntéshez rendelkezésre álljon a szükséges adat. Egy tömör, naprakész 
incidensnapló gyakran többet ér, mint sok elszórt üzenet.

### Jegyzet - 17. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 17
14. Tény, hipotézis és cáfoló vizsgálat
A tény egy megfigyelés, amelyhez forrást és időpontot tudunk kapcsolni. A hipotézis 
magyarázat arra, hogyan jöhetett létre a megfigyelt állapot. A kettő együtt szükséges, de nem 
felcserélhető. A „megnőtt a p95” lehet tény; az „elfogyott a CPU” már olyan értelmezés, amely 
további ellenőrzést igényel.
Egy jól megfogalmazott hipotézis megmondja, milyen jelre számítunk, ha igaz, és mi 
gyengítené. Nem csak bizonyítékot keresünk mellette, hanem olyan megfigyelést is, amely 
mellett újra kell gondolnunk. A cáfolható állítás sokkal használhatóbb, mint egy minden 
kimenetellel összeegyeztethető történet.
Hipotézis Támogató jel lehet Ami gyengítheti
CPU-korlát miatt lassul a 
feldolgozás.
Limitváltozás és terheléshez 
kötődő korlátozás.
A releváns szakasz ideje változatlan, másutt 
jelenik meg a késés.
A függőség válaszol 
lassabban.
Downstream idő növekedése az 
érintett kéréseknél.
A függőségi idők változatlanok, a várakozás 
előtte keletkezik.
A kísérlet előre megírt értelmezése
A táblázat nem univerzális igazságtábla. Például lassú függőség mellett is lehet másodlagos 
CPU-változás. A jelek az adott hipotézis vizsgálatához adnak irányt; az összefüggéseket a 
rendszer felépítése alapján értelmezzük. A vizsgálat célja a bizonytalanság csökkentése, nem 
egyetlen grafikonból biztos történet gyártása.
A kísérlet előtt írjuk le a várt eredményt. Ha például csak a vizsgált limitet módosítjuk, milyen 
változást várunk a feldolgozási időben és a felhasználói hibában? Mi lenne az a kimenet, 
amelynél nem folytatjuk ugyanazt a magyarázatot? Ez segít elkerülni, hogy minden utólagos 
eredményt a kezdeti vélemény igazolásának tekintsünk.
Éles hatást érintő helyzetben a megfigyelés és a kontrollált beavatkozás szerepét külön 
nevezzük meg. A kis, visszafordítható változtatás előnye, hogy a hatása jobban értelmezhető. 
Ha azonnali stabilizálás szükséges, a részletes elemzés egy része későbbre maradhat, de a 
bizonyítékokat akkor is megőrizzük.

### Jegyzet - 18. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 18
15. Hatáscsökkentés: a beavatkozás 
kiválasztása
A megfelelő beavatkozás attól függ, hol keletkezik a hatás, mi változott, és milyen tartalékok 
állnak rendelkezésre. A rollback egy korábbi állapotot hozhat vissza. A forgalomkorlátozás a 
rendszerbe jutó munkát csökkenti. Egy nem alapvető funkció ideiglenes elhagyása erőforrást 
szabadíthat fel a fontos műveleteknek. Ezek eltérő döntések, eltérő mellékhatásokkal.
A döntéshez legalább négy dolgot nevezzünk meg: milyen tünetet akarunk csökkenteni, 
milyen változást hajtunk végre, milyen eredményt várunk, és hogyan állunk meg vagy térünk 
vissza, ha a helyzet romlik. Ez a rövid szerkezet a runbookban és az incidensnaplóban is 
használható.
A legkisebb változás nem mindig a legkevesebb karakter
Egyetlen beállítás átírása is nagy hatású lehet, ha minden felhasználót vagy egy közös 
függőséget érint. A változás kockázatát ezért nem a diff sorainak száma határozza meg. A 
hatókör, a visszafordíthatóság, az adatkompatibilitás és a megfigyelhetőség fontosabb 
szempont.
A forgalom csökkentése javíthatja a kiszolgált kérések válaszidejét, miközben több kérés kap 
visszautasítást. Ezt a hatást a riportnak láthatóvá kell tennie. Nem tekintjük teljes 
helyreállításnak azt, hogy a megmaradt kevés kérés gyors, ha közben a felhasználók jelentős 
része nem fér hozzá a szolgáltatáshoz.
Hasonlóan, a skálázás sem általános ellenszer. Ha a közös adatbázis telített, több 
klienspéldány növelheti a versenyt. Ha a hiba adatkompatibilitási eredetű, a több példány 
csak többször hajtja végre ugyanazt a hibás műveletet. A beavatkozást a vizsgált okhoz és a 
csökkenteni kívánt hatáshoz illesztjük.

### Jegyzet - 19. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 19
16. Rollback és a visszaállíthatóság határa
A Kubernetes Deployment rollback egy megőrzött korábbi Pod-template revízióhoz térhet 
vissza. Ez fontos lehetőség, de nem a teljes rendszer időgépének megfelelője. Az adatbázis 
állapota, egy külső szolgáltatás változása vagy egy hivatkozott konfiguráció tartalma nem 
feltétlenül áll vissza vele. [18]
A következő parancsok szemléltető, állapotmódosító és ellenőrző párt alkotnak. A namespace, 
az erőforrásnév és a revízió nem általános ajánlás: a tényleges környezet ismeretében kell 
őket választani.
TERMINÁL · BASH
kubectl -n team-space rollout undo deployment/service --to-revision=3
kubectl -n team-space rollout status deployment/service --timeout=120s
A második parancs várakozási határa 120 másodperc. Ennek lejárta nem vonja vissza 
automatikusan az első műveletet, és a sikeres rollout státusz sem helyettesíti az üzleti 
ellenőrzést. A telepítés kész állapotát és a felhasználói eredményt külön bizonyítjuk.
Kompatibilitás és kívánt állapot
Ha az új verzió olyan adatot írt, amelyet a régi nem tud olvasni, a visszaállítás új hibát hozhat 
létre. Ezért a visszafordíthatóság a változás tervezésének része. Az adatbázis-séma és az 
alkalmazás együttműködése például átmeneti kompatibilitást kívánhat. Nem elég megőrizni 
egy régi image-et, ha az már nem képes a jelenlegi adatokkal dolgozni.
GitOps-környezetben a vezérlő a repositoryban deklarált állapotot érvényesítheti. Egy 
közvetlen klasztermódosítás ezért később felülíródhat, különösen önjavító szinkronizáció 
mellett. A sürgős beavatkozás és a kívánt állapot forrása legyen összhangban; az alkalmazott 
eljárást az adott vezérlő és beállításai alapján válasszuk. [19]
A jó rollback-terv tehát tartalmazza a visszaállítható egységet, az előfeltételeket, a célt, az 
ellenőrzést és a maradó eltéréseket. Az adatvesztéssel vagy visszafordíthatatlan külső 
mellékhatással járó változás más helyreállítási stratégiát igényelhet. A „van rollback” állítás 
csak e határok megnevezésével értelmezhető.

### Jegyzet - 20. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 20
17. Timeout: a teljes időkeret felosztása
Az időkorlát azt szabályozza, meddig várunk valamire. A felhasználói művelet teljes ideje 
több részből állhat: kapcsolatfelépítés, sorban állás, feldolgozás, függőségi hívások és 
válaszátvitel. Ha több próbálkozás is megengedett, az azok közötti várakozás szintén 
fogyasztja a rendelkezésre álló időt.
Egy külső kétmásodperces határidőn belül nem tervezhetünk három külön, egyenként 
kétmásodperces hívást úgy, mintha mindegyik biztosan beleférne. Az időkereteket a teljes út 
mentén össze kell hangolni. A konkrét szám a művelet természetétől, a mért eloszlástól és az 
elvárt felhasználói eredménytől függ. [20]
A megszűnt várakozás nem feltétlenül megszűnt munka
A kliens timeoutja azt jelzi, hogy a kliens nem kapott megfelelő időn belül választ. Nem 
bizonyítja, hogy a szerver nem kezdte el vagy nem fejezte be a műveletet. Előfordulhat, hogy 
a módosítás megtörtént, de a válasz elveszett. A kliens ezért bizonytalan állapotban 
maradhat: a sikert és a sikertelenséget sem tudja megbízhatóan kijelenteni. [21]
Ez különösen fontos mellékhatásos műveleteknél. Egy második indítás újabb erőforrást 
hozhat létre vagy megismételhet egy terhelő feldolgozást. Az ismétlés biztonsága ezért nem 
csak az időkorlátról szól; a művelet szerződését és az azonosíthatóságát is meg kell tervezni.
A túl rövid timeout felesleges hibát és ismétlést okozhat. A túl hosszú sok erőforrást tarthat 
foglalva, és késleltetheti a felhasználó visszajelzését. A megfelelő érték nem mágikus 
konstans, hanem mérésre és követelményre épülő döntés. A módosítás hatását a 
sikerarányon és a teljes folyamaton ellenőrizzük, nem csak a gyorsabb hibaválaszon.

### Jegyzet - 21. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 21
18. Retry, backoff, jitter és ismétlési keret
A retry átmeneti hiba után újabb próbálkozást tesz lehetővé. Akkor hasznos, ha van esély 
arra, hogy a következő végrehajtás sikerül, és az ismétlés nem sérti a művelet jelentését. 
Tartósan hibás bemeneten vagy túlterhelt függőségen vég nélkül ismételni általában nem visz 
közelebb a célhoz. A próbálkozások számát és teljes időkeretét korlátozni kell. [22]
A backoff növeli az ismétlések közötti várakozást. A jitter véletlen eltérést ad az ütemezéshez, 
hogy sok kliens ne ugyanabban a pillanatban térjen vissza. Két kliens azonos szabály alapján 
növekvő várakozása jitter nélkül még összehangolt hullámokat is kelthet. A konkrét 
algoritmus és felső korlát a rendszer szerződésének része. [23]
A rétegek egymásra szorzódhatnak
Ha három egymásba ágyazott réteg mindegyike összesen három próbálkozást enged, a 
legrosszabb esetben 3 × 3 × 3, vagyis 27 alsó szintű hívás keletkezhet. Fontos az „összesen” 
szó: az eredeti próbálkozást is beleszámítjuk. Három újrapróbálkozás az elsőn felül már négy 
próbát jelentene.
A szemléltető számítás nem állítja, hogy minden kérés ténylegesen végigmegy az összes ágon. 
Korábbi siker vagy megszakítás kevesebb munkát eredményezhet. Arra figyelmeztet, hogy 
több önállóan ésszerű retry-szabály együtt váratlan terhelést adhat. Az ismétlés helyét ezért a 
hívási lánc ismeretében választjuk meg.
A naplózásban különítsük el a felhasználói szándékot és az egyes próbálkozásokat. Egyetlen 
művelet három technikai hívása nem három sikeres felhasználói művelet. A mérési 
szerződésnek azt is tisztáznia kell, melyik szintet számolja a forgalmi és a sikerességi mutató. 
Enélkül a retry egyszerre változtathatja a valós terhelést és a róla alkotott képet.

### Jegyzet - 22. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 22
19. Idempotencia és a duplikált mellékhatás
Idempotens művelet ismételt végrehajtása nem okoz további, a szerződés szerinti 
mellékhatást az egyszeri végrehajtáshoz képest. Ez nem azt jelenti, hogy minden technikai 
részlet vagy válaszbit szükségképpen azonos. A lényeg az üzleti állapotváltozás jelentése. 
Módosító API esetén az idempotenciakulcs segíthet ugyanannak a szándéknak az ismételt 
felismerésében. [21]
Képzeljünk el egy erőforrás-létrehozást. A szerver elkészíti az erőforrást, de a kliens nem 
kapja meg a választ. Ha a kliens új szándékként ismétel, két erőforrás is létrejöhet. Ha 
ugyanazzal a műveletazonosítóval kérdez újra, a szerver megfelelő megvalósítás mellett 
visszaadhatja a korábbi eredményt.
A kulcs csak a szerződés egyik része
A szervernek kezelnie kell a kulcs hatókörét, a hozzá tartozó paramétereket, a párhuzamos 
érkezést és a megőrzési időt. Ha ugyanazzal a kulccsal más tartalom érkezik, el kell dönteni, 
milyen eredmény jár. Ha a kulcs túl korán lejár, egy késői ismétlés ismét új műveletként 
értelmeződhet. A kliensoldali fejléc önmagában nem oldja meg ezeket.
A helyességhez a duplikáció felismerésének és az állapotváltozásnak az összhangja is kell. Ha 
két párhuzamos kérés egyszerre jut túl az „ilyen kulcs még nincs” ellenőrzésen, a felületes 
megoldás mellett kétszer is létrejöhet a mellékhatás. Az idempotencia ezért szerveroldali 
állapotkezelési feladat, nem pusztán dokumentációs ígéret.
A tesztnek a bizonytalan helyzetet is vizsgálnia kell: ismételt azonos kérés, párhuzamos kérés, 
elveszett válasz után indított új próba. A normál egyszeri siker nem bizonyítja az ismétlés 
biztonságát. Ez a fejezet ugyanazt a szemléletet alkalmazza, mint a recovery: a fontos 
állításhoz célzott bizonyíték szükséges.

### Jegyzet - 23. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 23
20. Hibaterjedési határok: három külön 
eszköz
A rate limit, a circuit breaker és a bulkhead különböző pontokon korlátozza a problémák 
terjedését. A rate limit a megengedett forgalmat szabályozza. A circuit breaker egy hibásan 
működő függőség további hívását függesztheti fel. A bulkhead erőforrásokat választ szét, hogy 
egy munkatípus ne használhassa el az összes közös kapacitást. [24]  [25]  [26]  
Ezek nem helyettesítik egymást. Ha egy kliens túl sok kérést küld, a forgalmi korlát lehet 
releváns. Ha egy downstream szolgáltatás sorozatosan hibázik, a hívások ideiglenes 
megszakítása védheti a hívót. Ha egy lassú művelet minden munkaszálat elfoglal, elkülönített 
erőforráskeret tarthatja működőképesen a többi feladatot.
A visszatérés is tervezési kérdés
A circuit breaker tipikus modelljében zárt állapotban engedjük a hívásokat, nyitott állapotban 
gyorsan visszautasítjuk őket, félig nyitott állapotban pedig korlátozott próbákkal vizsgáljuk a 
függőség állapotát. Az elnevezés az elektromos áramkörből származik: a zárt állapot itt a 
normál adatút. A küszöbök és a visszatérés szabályai nélkül a mechanizmus maga is 
ingadozást okozhat.
A rate limit mellett láthatóvá kell tenni a visszautasított forgalmat. A bulkhead mellett pedig 
figyelni kell az elkülönített keretek kihasználását: az egyik csoport várakozhat, miközben 
másik keret szabad. Az elkülönítés tudatos kompromisszum a közös kihasználás és az 
egymástól való védelem között.
Az eszközválasztásnál tehát előbb a védendő határt nevezzük meg. „Ne árassza el a rendszer 
ezt a függőséget.” „Egy munkatípus ne foglaljon el minden kapcsolatot.” „A túl sok kérés 
kapjon szabályozott visszajelzést.” A konkrét mondatból következik a mechanizmus és annak 
mérése.

### Jegyzet - 24. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 24
21. A helyreállítás összehasonlítható 
ellenőrzése
A javítás után ugyanazt a fontos állítást kell újra megvizsgálni, amely korábban sérült. Ha a 
hibás állapotot tíz kérés/s terhelésnél figyeltük meg, a helyreállítást nem bizonyítja egyetlen, 
kézzel elküldött sikeres kérés. Az utóbbi hasznos első próba, de más hatókörű bizonyíték.
A baseline, incidens és recovery mérésnél őrizzük meg a profil, a művelet, az adatok és a 
környezet azonosságát, vagy dokumentáljuk az eltérést. A beavatkozás utáni ablakot 
különítsük el a korábbi hibáktól. A gördülő lekérdezés még egy ideig tartalmazhatja a rossz 
szakasz mintáit, ezért az azonnali érték nem feltétlenül az új állapotot írja le.
A gyorsabb válasz is lehet rosszabb
Ha a szolgáltatás korábban nyolcvan milliszekundum alatt sikeresen válaszolt, majd negyven 
milliszekundumnál hibát ad, a latency csökkenése nem javulás. A hibaarány és a válaszidő 
együtt értelmezendő. Hasonló csapda, ha csak a sikeres kérések percentilisét mutatjuk, 
miközben egyre több kérés marad ki a sikeres halmazból.
A visszaállás után ellenőrizzük a felhalmozódott munkát is. Az új kérések már sikerülhetnek, 
miközben egy háttérsor még tele van, vagy korábbi sikertelen próbák késleltetve újra 
elindulnak. A duplikált műveletek és az adatok következetessége különösen fontos, ha az 
incidens alatt bizonytalan kimenetelű módosítások történtek.
Ellenőrzési kérdés Lehetséges bizonyíték
Működik a felhasználói út? Státusz és tartalom ellenőrzése.
Teljesült a tervezett terhelés? Indított körök, HTTP-kérések, elmaradt iterációk.
Elfogadható a minőség? Hibaarány és késleltetési eloszlás.
Stabil a környezet? Sorok, erőforrások és függőségek trendje.
Nincs maradó mellékhatás? Feldolgozási állapot és adathelyességi ellenőrzés.
A lezáró mondat tartalmazza a vizsgált időszakot és a maradó korlátokat. Ez nem 
bizonytalankodás, hanem pontos mérnöki kommunikáció: annyit állítunk, amennyit a mérés 
igazol.

### Jegyzet - 25. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 25
22. Postmortem: eseményleírásból 
rendszerszintű tanulás
A postmortem az incidens utólagos, bizonyítékokra támaszkodó elemzése. A blameless 
megközelítés a döntések körülményeit és a rendszer védelmeit vizsgálja. Nem abból indul ki, 
hogy valaki szándékosan rossz eredményt akart, hanem megpróbálja megérteni, milyen 
információ és lehetőség állt rendelkezésére. [27]
Ez nem jelenti a pontatlanságok elfedését vagy a felelősségek elhagyását. A tényeket és a 
végrehajtandó feladatokat világosan rögzítjük. A különbség abban van, hogy az elemzés nem 
áll meg egy ember megnevezésénél. A „rossz gombot nyomott meg” mondat után azt is 
megkérdezzük, miért volt könnyű összetéveszteni a műveleteket, és mely ellenőrzés állíthatta 
volna meg a káros hatást.
Mi kerüljön a dokumentumba?
A hatás leírása mondja meg, mely felhasználói művelet sérült, mennyi ideig és milyen 
mértékben. Az idővonal kapcsolja össze a tüneteket, döntéseket és beavatkozásokat. Az 
okfeltárás különítse el a kiváltó eseményt a hozzájáruló tényezőktől és a hiányzó védelmektől. 
Rögzítsük azt is, mi működött jól, mert ezekre a képességekre később is építhetünk.
Egy konfigurációváltozás lehet a kiváltó esemény, de hozzájárulhatott a hiányzó ellenőrző 
teszt, a félreérthető dokumentáció és a nehezen észlelhető mérési jel. Ezek nem ugyanazok a 
magyarázati szintek. Ha csak a közvetlen változást javítjuk, a hasonló helyzet más formában 
megismétlődhet.
A postmortem értéke attól nő, hogy a tanulságot mások is megértik és alkalmazni tudják. 
Legyen követhető azoknak is, akik nem voltak jelen. A rövidítéseket és helyi elnevezéseket 
magyarázzuk meg, a bizonyítékokra hivatkozzunk, és a maradó bizonytalanságot is jelöljük. 
Egy kitaláltan teljes történet kevésbé használható, mint egy pontosan körülhatárolt elemzés.

### Jegyzet - 26. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 26
23. A tartós kontroll ellenőrizhető feladat
A „legyünk figyelmesebbek” jó szándékot fejez ki, de nem mondja meg, mi változik a 
rendszerben. A postmortem feladata legyen konkrét és ellenőrizhető. Nevezze meg a 
kontrollt, a felelőst, a határidőt és azt a bizonyítékot, amely mellett késznek tekinthető. Így a 
tanulság nem marad egy lezárt dokumentumban. [28]
Például: a kiadási folyamat utasítsa el a szolgáltatási szerződést sértő időkorlát-konfigurációt, 
és legyen hozzá pozitív meg negatív teszt. A feladat nem akkor kész, amikor létrejött egy 
tesztfájl, hanem amikor a megfelelő beállítást elfogadja, a hibásat pedig valóban elutasítja. A 
teszt működését is bizonyítani kell.
A kontrollnak célja és ára van
Nem minden incidens után indokolt új eszközt bevezetni. Lehet, hogy a meglévő ellenőrzés 
hatókörét kell kiegészíteni, a runbookot pontosítani vagy egy mérési hiányt megszüntetni. A 
feladat méretét az elérni kívánt kockázatcsökkentéshez igazítjuk. A túl sok zajos riasztás vagy 
nehezen karbantartható teszt új problémát is teremthet.
A követésben hasznos különválasztani a létrehozást és a hatás ellenőrzését. Egy konfigurációs 
szabály bekerült a folyamatba; vajon a megfelelő környezetben tényleg fut-e? Egy új metrika 
létezik; megjelenik-e a szükséges lekérdezésben? Egy runbook elkészült; tudja-e követni olyan 
kolléga is, aki nem írta?
Az elfogadási bizonyíték lehet tesztkimenet, kontrollált gyakorlat, jóváhagyott mérési 
szerződés vagy visszaellenőrzött riasztási út. A lényeg, hogy a feladat lezárása egy tényleges 
képességhez kapcsolódjon. Ezzel zárul a megbízhatósági kör: az előző incidens megváltoztatja 
a következő változtatás feltételeit.

### Jegyzet - 27. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 27
24. AI és agent a megbízhatósági munkában
Az AI segíthet a dokumentáció olvasásában, a tények rendezésében, a hipotézisek 
összevetésében és a teszt megírásában. Az agent ezek mellett parancsokat is futtathat és 
fájlokat módosíthat. Emiatt különösen fontos, hogy a kért feladat világos legyen: megfigyelést, 
diagnózist vagy javítást várunk?
Egy jó kérés kijelöli a célkörnyezetet, a vizsgálandó adatokat, a megengedett műveleteket és 
az elfogadási feltételeket. Diagnózisnál először olvasó ellenőrzést kérhetünk, majd a 
bizonyíték alapján korlátozott változtatást. Az agent által leírt magyarázat ugyanúgy hipotézis 
marad, amíg nem kapcsolódik ellenőrizhető eredményhez.
Egy általános diagnosztikai prompt
CÍM / SZÖVEGES PÉLDA
Először csak megfigyelést végezz. A megadott időablak
metrikái, logjai és változásai alapján különítsd el a
biztos tényeket a feltételezésektől. Adj két versengő
hipotézist, mindkettőhöz cáfoló ellenőrzést. Minden
állításnál nevezd meg a forrást. Módosítás előtt írd le
a várt eredményt, a hatókört és a visszaállítás módját.
A javításra adott következő kérés már tartalmazhatja, melyik bizonyított problémát kell 
kezelni, mely fájlokhoz szabad hozzányúlni, és milyen mérésnek kell sikerülnie. Nem jó 
elfogadási feltétel pusztán az, hogy az agent „megoldottnak” nevezi az ügyet. Kérjük a 
tényleges diffet, a parancsot, a kimenetet és a megmaradt korlátokat.
A gyakori tévút az ellenőrzés átírása a hiba helyett. Ha a threshold lazább lesz, a hibás eset 
kimarad a számlálóból vagy az üzleti feltétel eltűnik a checkből, a futás zöldülhet valódi 
javítás nélkül. Ezt a mérési szerződéshez való visszatérés leplezi le: ugyanazt az állítást 
bizonyítjuk-e még, mint korábban?
Az AI-val támogatott munka végén a felelősség a döntésnél marad. A hasznos eredmény nem 
a hosszú válasz, hanem a követhető gondolatmenet és az ellenőrzött változás. Azt is érdemes 
rögzíteni, mely javaslatot utasítottuk el, és milyen bizonyíték vagy követelmény miatt.

### Jegyzet - 28. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 28
25. Önellenőrző kérdések és magyarázott 
válaszok
A kérdésekre először saját szavaiddal válaszolj. Egy definíció akkor hasznos, ha meg tudod 
mondani, milyen döntésnél számít, és mi lenne a félreértés következménye. A válaszok rövid 
gondolatmeneteket adnak, nem kizárólagos szó szerinti megoldásokat.
Kérdések
1. Miért nem elég egy sikeres health kérés a felhasználói működés bizonyítására?
2. Mit igazolhat egy egyperces terheléses teszt, és mit nem?
3. Mi a különbség a mitigation, a recovery és a tartós javítás között?
4. Miért nem azonos két mérés attól, hogy ugyanaz a script futott?
5. Mi történhet zárt terhelési modellben, ha a szolgáltatás lassul?
6. Tíz iteráció/s mindig tíz HTTP-kérést jelent másodpercenként?
7. Hogyan lehet rossz eredmény mellett nulla kilépési kódú egy k6 futás?
8. Miért lehet félrevezető több check összesített sikeraránya?
9. Mit jelent a dropped_iterations, és miért fontos a riportban?
10. Miért nem bizonyít CPU-throttlingot önmagában a kubectl top?
11. Hogyan választható szét a függőségi lassulás és az erőforrás-korlát hipotézise?
12. Mit nem állít vissza automatikusan egy Deployment rollback?
13. Miért maradhat bizonytalan a művelet eredménye timeout után?
14. Hány alsó hívás keletkezhet három rétegben, rétegenként összesen három 
próbálkozással?
15. Miért nem elegendő önmagában az exponenciális backoff sok kliensnél?
16. Mitől több az idempotencia egy kéréshez adott fejlécnél?
17. Miben különbözik a rate limit, circuit breaker és bulkhead?
18. Miért nem bizonyít javulást önmagában a csökkenő p95?
19. Mitől blameless és mégis számonkérhető egy postmortem?
20. Milyen eredményt kérjünk az agenttől ahhoz, hogy a javítás ellenőrizhető legyen?

### Jegyzet - 29. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 29
Magyarázott válaszok – mérés és terhelés
1. A health kérés csak a mögötte megvalósított feltételt vizsgálja. Lehet, hogy a process 
életét ellenőrzi, de nem hajt végre mentést vagy függőségi hívást. A felhasználói eredményhez 
megfelelő műveletet, tartalmat és időkorlátot kell választani. A technikai életjel hasznos, de 
nem terjeszthetjük ki a jelentését olyan folyamatra, amelyet nem ellenőrzött.
2. A rövid teszt a saját feltételei mellett ad bizonyítékot. Megmutathatja, hogy az adott 
verzió, adat és profil mellett teljesült-e a küszöb. Nem fedi le automatikusan egy hónap teljes 
felhasználói forgalmát. Helyes következtetés az, hogy a célzott regressziós feltétel teljesült; a 
hosszabb szolgáltatási célhoz további megfigyelés és megfelelő eseményhalmaz kell.
3. A három fogalom külön eredményt nevez meg. Mitigation alatt a hatást csökkentjük; 
recovery esetén igazoljuk a megfelelő működés visszatérését; tartós javításnál a problémához 
hozzájáruló okot vagy hiányzó kontrollt kezeljük. Egy rollback lehet gyors mitigation, 
miközben az új ellenőrző teszt csak később készül el. Mindkét eredménynek saját bizonyítéka 
van.
4. A környezet és az állapot is része a kísérletnek. A cache, az adatok, a háttérmunka, a 
verzió és az erőforrások változhatnak két futás között. Ha a második mérés gyorsabb, ezt nem 
tulajdoníthatjuk automatikusan a vizsgált javításnak. A fontos feltételeket rögzítjük, az 
eltéréseket dokumentáljuk, és szükség esetén ismétléssel vizsgáljuk a természetes ingadozást.
5. A zárt modellben a VU tovább marad foglalt. Később ér véget az iterációja, ezért később 
indul a következő. A tényleges érkezési ráta csökkenhet, ami enyhíti a szolgáltatásra adott 
terhelést. Ez megfelelő lehet adott számú egymás után dolgozó felhasználó modellezésére, de 
nem ugyanaz, mint egy külső, változatlan érkezési ütem vizsgálata.
6. Az iteráció a script egy köre, nem szükségképpen egy kérés. Tartalmazhat több HTTP-
hívást, elágazást vagy egyetlen hívást sem. Az átirányítás és az alkalmazási ismétlés is 
befolyásolhatja a tényleges forgalmat. A körindítási ütemet és a kérésszámot a script 
szerkezete és a mért http_reqs alapján kapcsoljuk össze. A 8. fejezet példája ezért 
szándékosan egyetlen kérésből áll.
7. A check sikertelensége önmagában nem futásszintű kapu. A checkek eredményét a k6 
összesíti, de megfelelő threshold nélkül az üzleti kudarc mellett is lehet sikeres 
folyamatkilépés. A küszöb megadása a mérési szerződés része. Olyan metrikára tegyük, amely 
valóban az elfogadandó eredményt jelenti; a program befejeződése önmagában nem üzleti 
siker.
8. Több check több mintát jelenthet egyetlen műveletből. Ha három feltételből kettő 
teljesül, a checkek aránya kétharmad, miközben a teljes művelet sikertelen. Műveletszintű 
arányhoz összetett jó feltételt képezhetünk, és műveletenként egyszer rögzíthetjük. A 
számláló és nevező jelentését így a vizsgált üzleti egységhez igazítjuk, nem az ellenőrzések 
számához.

### Jegyzet - 30. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 30
Magyarázott válaszok – diagnózis és beavatkozás
9. Az elmaradt iteráció nem hibás válasz, hanem el nem indított munka. Ha figyelmen 
kívül hagyjuk, kedvező eredményt kaphatunk a célterhelésnél kisebb tényleges terhelésre. 
Arrival-rate modellben a foglalt VU-k és a generátor képessége is vizsgálandó. A szolgáltatás 
lassulása közvetve növelheti a szükséges VU-k számát, ezért az ok nem dönthető el egyetlen 
mutatóból.
10. A top használati adatot ad, nem közvetlen korlátozási bizonyítékot. A mintavétel és az 
összesítés rövid csúcsokat elrejthet. Throttling-hipotézishez a környezetben elérhető 
megfelelő korlátozási jel, a limit, a terhelés és a válaszidő együtt értelmezendő. A mérés 
hiánya sem nulla használat: a Metrics Server és az adatút állapotát külön ellenőrizni kell.
11. A két hipotézishez eltérő várható jeleket írunk le. Függőségi lassulásnál a downstream 
idő és annak kérésekhez kapcsolata fontos; erőforrás-korlátnál a limit és a releváns 
korlátozási jel. Ezután célzott, lehetőleg csak olvasó vizsgálatot végzünk. A táblázat irányt ad, 
de nem mechanikus döntési szabály: másodlagos hatások miatt több jel is együtt változhat.
12. A rollback hatóköre nem az egész rendszer. A Pod-template revízió visszaállítása nem 
automatikus adatbázis-visszaállítás, és nem feltétlenül módosítja egy hivatkozott konfiguráció 
tartalmát. A régi alkalmazásnak kompatibilisnek kell lennie a megmaradó állapottal. GitOps 
esetén a deklarált forrás és a vezérlő működése is számít. A rollout státusz után üzleti 
ellenőrzés szükséges.
13. A kliens a válasz hiányát látja, nem a szerver teljes történetét. A művelet már 
megtörténhetett, miközben a válasz elveszett vagy elkésett. Egy ismétlés ezért duplikált 
mellékhatást okozhat. A bizonytalanság kezelésére megfelelő műveletazonosítás, 
idempotenciaszerződés vagy eredménylekérdezés szükséges. A timeout üzenetből nem lehet 
automatikusan „nem történt semmi” következtetést levonni.
14. A szemléltető felső érték 27. Három réteg, mindegyikben összesen három próbálkozás 
esetén a szorzat 3 × 3 × 3. Ha három retry az első próbán felül lenne megengedett, más számot 
kapnánk. A korábbi siker vagy megszakítás csökkentheti a tényleges hívásszámot. A példa az 
önálló retry-rétegek összeadódó hatására figyelmeztet.
15. Azonos várakozási szabály mellett a kliensek együtt térhetnek vissza. A backoff 
ritkítja a próbálkozást, de önmagában nem feltétlenül bontja meg az egyidejűséget. A jitter az 
ütemezést szétszórja. Ettől még szükséges a teljes időkeret és a próbálkozásszám korlátja; a 
véletlen késleltetés nem tesz biztonságossá korlátlan ismétlést vagy nem ismételhető 
műveletet.
16. A szervernek következetesen kell kezelnie az ismétlést. A kulcs, paraméterek, 
párhuzamos kérések, tárolási idő és eredmény összhangja nélkül a fejléc csak adat. A művelet 
egyszeri mellékhatását a megvalósításnak kell biztosítania. Különösen fontos a párhuzamos 
azonos kérések próbája: az egyszeri, soros siker még nem bizonyítja a duplikáció helyes 
kezelését.

### Jegyzet - 31. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 31
Magyarázott válaszok – helyreállítás és tanulás
17. Más erőforráshatárt védenek. A rate limit a forgalom ütemét vagy mennyiségét, a circuit 
breaker a hibás függőség hívását, a bulkhead a külön munkák erőforráskeretét szabályozza. 
Előbb azt mondjuk ki, mitől akarjuk védeni a rendszert. A választott mechanizmushoz aztán 
mérés, küszöb, visszajelzés és a normál működéshez való visszatérés szabálya tartozik.
18. A gyors hibaválasz csökkentheti a p95-öt. A sikertelen kérés hamarabb véget érhet, 
mint a korábbi sikeres feldolgozás. Ugyanígy a sikeres kérésekre szűrt percentilis elfedheti a 
kieső felhasználókat. A helyreállítást hibaaránnyal, tényleges forgalommal és a művelet 
eredményével együtt értékeljük. A felhalmozódott munka és a mellékhatások ellenőrzése sem 
maradhat el.
19. A blameless elemzés a körülményeket vizsgálja, a feladatokat pedig konkrétan 
rögzíti. Nem személyes hibáztatással zárja le az okfeltárást, hanem megkeresi a hozzájáruló 
tényezőket és hiányzó védelmeket. A teendőnek ettől még van felelőse, határideje és 
elfogadási feltétele. Az ember hibáztatásának elhagyása nem a rendszer változatlanul 
hagyását jelenti.
20. Követhető változást és futási bizonyítékot kérünk. Az agent mutassa meg a diffet, a 
végrehajtott parancsot, a releváns kimenetet és az ellenőrzött állítást. Ne csak a sikeres esetet 
vizsgálja, hanem azt is, hogy a korábbi hibát a kontroll valóban felismeri. Ellenőrizzük, hogy 
nem lazította-e fel az eredeti mérési szerződést. A megmaradt bizonytalanság a korrekt 
eredmény része.

### Jegyzet - 32. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 32
26. Fogalomtár és elsődleges források
Fogalomtár
Fogalom Jelentés ebben a jegyzetben
Baseline Rögzített feltételek mellett mért összehasonlítási alap.
VU A k6 virtuális felhasználója, egy végrehajtási szál szerepében.
Iteráció A terhelési script egy végrehajtási köre.
Arrival rate Az iterációindítások célzott érkezési üteme.
Check Egy konkrét érték logikai ellenőrzése.
Threshold Összesített metrikára adott elfogadási feltétel.
SLI A szolgáltatás valamely tulajdonságának mérőszáma.
SLO Az SLI-hez választott cél és időablak.
Mitigation A felhasználói hatás csökkentése.
Recovery A megfelelő működés igazolt visszatérése.
Throttling Az erőforrás-használat kikényszerített korlátozása.
Rollback Egy meghatározott korábbi állapot visszaállítása.
Timeout Egy várakozás megengedett időtartamának korlátja.
Backoff Növekvő vagy szabályozott várakozás ismétlések között.
Jitter Véletlen eltérés az ismétlések ütemezésében.
Idempotencia Az ismétlés nem okoz további szerződés szerinti mellékhatást.
Circuit breaker Hibás függőség hívását átmenetileg megszakító mechanizmus.
Bulkhead Munkatípusok erőforrásainak elkülönítése.
Postmortem Incidens utáni, bizonyítékokra épülő elemzés.
Tartós kontroll Ellenőrizhető védelem az ismétlődés vagy hatás ellen.

### Jegyzet - 33. oldal

FELHŐ ÉS DEVOPS ALAPOK 12 / HALLGATÓI JEGYZET
Megbízhatóság • Terhelés • Recovery • Tanulás 33
Elsődleges források
A forrásokat 2026. szeptember 24-én ellenőriztük. Az eszközök aktuális dokumentációja 
változhat; használatkor az adott verzió beállításait is ellenőrizni kell. A jegyzet küszöbei, 
számpéldái és tanulási szerkezete saját szemléltető összeállítások. A források a fogalmak és 
eszközviselkedések elsődleges hátterét adják.
[1] Microsoft Learn – Health Endpoint Monitoring. A technikai állapotellenőrzés szerepe és határa.
[2] Google SRE Workbook – Implementing SLOs. Szolgáltatási mutatók, célok és mérési körök.
[3] Google SRE Workbook – Incident Response. Reagálás, hatáscsökkentés és koordináció.
[4] Grafana k6 – Open and closed models. Az iterációk ütemezési modellje.
[5] Grafana k6 – Constant arrival rate. A nyílt terhelési profil konfigurációja.
[6] Grafana k6 – Built-in metrics. Időtartamok, kérések és elmaradt iterációk.
[7] Grafana k6 – Checks. Egyedi ellenőrzések működése.
[8] Grafana k6 – Thresholds. Futásszintű elfogadási feltételek.
[9] Grafana k6 – Metrics. Counter, Gauge, Rate és Trend jelentése.
[10] Grafana k6 – HTTP Requests. HTTP-kérések végrehajtása.
[11] Grafana k6 – Create custom metrics. Saját mérési szerződéshez készített mutatók.
[12] Grafana k6 – Tags and Groups. Műveletek megkülönböztetése és összegzése.
[13] Google SRE – Handling Overload. Kapacitás és túlterhelési viselkedés.
[14] Kubernetes – Resource Management for Pods and Containers. CPU- és memóriaigények, 
korlátok.
[15] Kubernetes – Debug Running Pods. Célzott futásidejű vizsgálatok.
[16] Kubernetes – kubectl top. Használati adatok és előfeltételek.
[17] Google SRE – Managing Incidents. Szerepek, közös állapot és incidenskezelés.
[18] Kubernetes – Deployments. Revíziók, rollout és visszaállítás.
[19] Argo CD – Automated Sync Policy. Kívánt állapot és önjavító szinkronizáció.
[20] Google SRE – Addressing Cascading Failures. Hibaterjedés, határidők és egymásra ható 
terhelések.
[21] Amazon Builders’ Library – Making retries safe with idempotent APIs. Bizonytalan kimenetel 
és ismétlésbiztonság.
[22] AWS Prescriptive Guidance – Retry with backoff. Korlátos ismétlési stratégia.
[23] AWS Architecture Blog – Exponential Backoff and Jitter. Egyidejű ismétlések szétterítése.
[24] Microsoft Learn – Rate Limiting. Forgalom szabályozása.
[25] Microsoft Learn – Circuit Breaker. Hibás függőség leválasztása és visszatérés.
[26] Microsoft Learn – Bulkhead. Erőforrások elkülönítése.
[27] Google SRE Workbook – Postmortem Culture. Incidensekből származó szervezeti tanulás.
[28] Google SRE – Postmortem Culture: Learning from Failure. Blameless elemzés és végrehajtható 
tanulságok.
