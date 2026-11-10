# 7. gyakorlat – Kubernetes kiadáskezelés

> Ez a fájl az adott gyakorlat jegyzetének és prezentációjának összevont, géppel olvasható változata. A teljes tananyag közvetlenül ebből a Markdown-fájlból olvasható; az eredeti PDF-ek a `..` könyvtárban maradnak hivatkozási alapként.

## Források

- Jegyzet: [`7. gyakorlat - Kubernetes kiadáskezelés - jegyzet.pdf`](../7. gyakorlat - Kubernetes kiadáskezelés - jegyzet.pdf)
- Prezentáció: [`7. gyakorlat - Kubernetes kiadáskezelés - prezentáció.pdf`](../7. gyakorlat - Kubernetes kiadáskezelés - prezentáció.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet – 1. oldal

FELHŐ ÉS DEVOPS ALAPOK
08 / SYLLABUS
Követhető változás.
Fenntartott állapot.
Bizonyított működés.
Helm és GitOps — a deklarációtól a tartós helyreállításig
A Helm és a GitOps működési modellje és gyakorlati eszköztára: chartok, értékek, 
renderelés, kiadás, Argo CD, drift, promotion és tartós helyreállítás. Részletes 
magyarázatok, értelmezett parancsok és önellenőrző kérdések segítik az önálló 
tanulást.
Forrás  › Egyeztetés  › Bizonyíték
Azonosítható artifact • Világos felelősség • Ellenőrzött működés
Részletes hallgatói olvasmány
A 8. gyakorlat 28 diás, v2 elméleti prezentációjához
2026. őszi félév • 2026. szeptember 23.
2026 ŐSZ  •  8. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ

### Jegyzet – 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
08. gyakorlat – Helm és GitOps
A változástól a fenntartott állapotig
A tartósan működő szolgáltatáshoz tudnunk kell, melyik konfigurációt és csomagot 
választottuk, hová került, és milyen megfigyelés igazolja a működését. Kézi módosítás után 
azt is tisztázni kell, melyik állapot az irányadó.
A Helm az erőforrások előállítását és önálló használatakor a kiadásokat kezeli. A GitOps a 
verziózott kívánt állapot és a futó rendszer folyamatos összehangolásának modellje; az Argo 
CD ennek Kubernetesre épülő megvalósítása. Együttműködésük megértéséhez 
különválasztjuk a felelősségeiket.
A jegyzet a 28 diás, v2 prezentáció részletes párja. Önálló olvasásra készült: megmagyarázza a
fogalmakat, összefüggéseket és parancsokat. Általános példái nem feltételezik konkrét órai 
alkalmazás ismeretét.
Szándék  › Összehangolás  › Bizonyíték
A forrás, a renderelt deklaráció és a megfigyelt működés együtt értelmezhető.
Olvasási útvonal
Prezentáció Kapcsolódó fejezetek
1–5. dia: probléma, módszer, 
eszköztár, állapotok 1–4. fejezet
6–10. dia: chart, values, 
renderelés, ellenőrzés, release 5–9. fejezet
11–12. dia: rollout és rollback 10–11. fejezet
13–17. dia: GitOps, CI, Argo CD, 
Application, Helm 12–15. fejezet
18–21. dia: állapotértékelés, 
diagnózis, drift, automatizálás 16–18. fejezet
22–25. dia: promotion, 
azonosítók, helyreállítás, 
hozzáférés
19–21. fejezet
26–28. dia: PR-áttekintés, AI és 
összegzés 22. fejezet
A 23. fejezet önellenőrző kérdéseket és válaszvázlatokat, a 24. fogalomtárat és hivatalos 
forrásokat tartalmaz. A kódrészleteket ne egyetlen összefüggő telepítőszkriptként olvasd. 
Mindegyik egy adott állítás megértését segíti; a szükséges előfeltételeket a környező szöveg 
nevezi meg.
Helm • GitOps • Argo CD • Reconciliation 2

### Jegyzet – 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
1. A követhető változtatás problémája
Képzeljünk el egy szolgáltatást, amelynek három példányát szeretnénk működtetni. A 
konfiguráció a Gitben három példányt ír le, valaki azonban egy átmeneti terhelés miatt kézzel
ötre emeli a darabszámot. A szolgáltatás ettől akár jobban is működhet. A gond nem 
feltétlenül a beavatkozás, hanem az, hogy két eltérő állítás maradt a rendszerben: a verziózott
leírás és az élő beállítás.
Mi történik a következő telepítéskor? Lehet, hogy az automatizmus ismét háromra állítja a 
példányszámot. Ha a beavatkozás oka és időtartama nincs rögzítve, a következő üzemeltető 
nem tudja, hiba vagy szándékos eltérés volt-e az öt példány. Egy helyi javítás így később 
váratlan visszaesést okozhat.
A követhető változtatáshoz négy dolgot kell megőrizni: a szándékot, a döntés indokát, a 
megvalósított állapotot és a működési bizonyítékot. A forráskezelés az első kettőt 
támogatja, a klasztermegfigyelés a harmadikat, a megfelelő teszt pedig a negyediket. Egyik 
sem váltja ki automatikusan a másikat.
A deklaráció mint közös hivatkozási pont
A deklaratív leírás azt mondja meg, milyen állapotot szeretnénk. A vezérlő ennek 
megvalósításán dolgozik. Ez eltér attól, amikor csak műveletek sorozatát őrizzük meg: „hozd 
létre”, „módosítsd”, „indítsd újra”. A műveletek története hasznos, de önmagában nem mindig
mondja meg, mi legyen most az érvényes állapot.
A Gitben tárolt deklaráció áttekinthető változást és visszakereshető történetet ad. Nem 
garantálja, hogy a leírás helyes. A vezérlő egy rosszul megadott image-et is következetesen 
próbálhat telepíteni. A rendszer ezért nem kevesebb mérnöki döntést igényel, hanem azt teszi
láthatóvá, hol születik a döntés és mi alapján ellenőrizzük.
Incidensben szükség lehet gyors élő beavatkozásra. Ilyenkor a tartós forrás rendezése, az 
automatizmus kezelése és a változtatás dokumentálása a helyreállítás része. Egy eltérés akkor
értelmezhető, ha tudjuk, ki kezeli, meddig érvényes és hogyan szűnik meg.
Helm • GitOps • Argo CD • Reconciliation 3

### Jegyzet – 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
2. A módszer: szándéktól a bizonyítékig
A kiadás nem egyetlen parancs, hanem egymásra épülő döntések és ellenőrzések sora. A 
következő módszer Helm és GitOps mellett is használható, mert nem egy eszköz menüjét, 
hanem az állítások sorrendjét írja le.
Azonosítás. Rögzítsük a változtatás célját, a forrást és a célkörnyezetet. Más kérdés egy 
image-verzió cseréje, egy port javítása vagy egy példányszám módosítása. A „telepítsük az 
újat” kevés: tudnunk kell, mi az új, és melyik környezetre vonatkozik.
Renderelés. A sablonból és a konfigurációs értékekből állítsuk elő a konkrét erőforrásleírást. 
Ezt kapja majd az API, ezért ezt is át kell tekinteni. A forrásfájl rövid diffje sok objektumot 
megváltoztathat.
Ellenőrzés. Vizsgáljuk a chartot, a manifest szerkezetét, a célklaszter követelményeit és a 
várható működési hatást. A külön ellenőrzések más kérdésre válaszolnak. A lint sikere 
például nem igazolja, hogy a megadott image létezik.
Jóváhagyás. A változtatást a megfelelő felelős engedélyezze, a hatás és a visszaút 
ismeretében. A pull request ennek praktikus felülete lehet, de a PR puszta létezése még nem 
bizonyítja az érdemi áttekintést.
Összehangolás. A kiválasztott eszköz a jóváhagyott állapotot alkalmazza. Figyeljük a művelet
eredményét, az objektumok változását és a folyamatban lévő átmenetet. A kívánt és a kész 
állapot nem feltétlenül egyszerre jelenik meg.
Működési próba. A változtatás eredeti céljához illő megfigyeléssel zárjunk. Verziócserekor 
ellenőrizzük, hogy valóban az új verzió válaszol, és egy kapcsolódó, korábban működő 
viselkedés is megmaradt.
Mitől jó egy bizonyíték?
A jó bizonyíték megnevezi a tárgyat, a nézőpontot és az időpontot. „A szolgáltatás válaszolt” 
helyett erősebb állítás: „A megadott környezet külső címén az új verzió az elvárt tartalommal 
válaszolt, a rollout pedig befejeződött.” Az utóbbi nem keveri össze a régi példányból érkező 
választ az új kiadás sikerével.
Hibánál kevés, ellenőrizhető hipotézisből induljunk. Egyszerre egy lényeges változót 
módosítsunk, és előre mondjuk ki, mit várunk. A javítás után ugyanazt a próbát ismételjük, 
amely korábban a hibát jelezte. A másik útvonalon kapott siker nem feltétlenül cáfolja az 
eredeti problémát.
Helm • GitOps • Argo CD • Reconciliation 4

### Jegyzet – 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
3. Négy elkülönített állapot
A „konfiguráció” szó több különböző dolgot takarhat. A félreértések elkerülésére négy szintet 
különböztetünk meg.
Szint Mit jelent? Jellemző bizonyíték
Forrás Chart, values és kiválasztott revízió. Git-diff, commit, értékfájlok.
Renderelt manifest A bemenetekből előállított konkrét deklaráció. Helm template kimenete.
Élő objektumok A Kubernetes API-ban tárolt objektumok és állapotjelzések. get, describe, diff, események.
Megfigyelt működés A kliens számára látható viselkedés. Válasz, tartalom, verzió, hibaarány.
A forrásban például egy replicas érték szerepelhet, amelyet a sablon nem használ fel. 
Ilyenkor a forrás módosul, a renderelt manifest viszont nem. Máskor a manifest helyes 
szerkezetű, de olyan image-re hivatkozik, amelyet a klaszter nem tud letölteni. Az API 
elfogadhatja az objektumot, a konténer mégsem indul el.
Az élő objektum sem pusztán a feltöltött YAML másolata. Az API alapértékeket adhat hozzá, 
admission-komponensek módosíthatják, vezérlők állapotmezőket töltenek ki. Ezért nem 
helyes minden bájtkülönbséget hibának tekinteni. A kívánt és élő állapot összehasonlításához 
tudni kell, mely mezőket és milyen szabály szerint vizsgáljuk.
A negyedik szint különösen fontos. Egy Deployment késznek látszhat, miközben az 
alkalmazás rossz üzleti választ ad, vagy a külső hálózati útvonal hibás. A readiness által 
vizsgált feltétel és a felhasználó tényleges igénye nem szükségszerűen ugyanaz.
Renderelt nem egyenlő telepített. Telepített nem egyenlő kész. Kész nem egyenlő minden 
szempontból helyesen működő.
A négy szint segít a hibakeresésben is. Először azt kérdezzük, hol tér el a megfigyelés az 
elvárástól. Ha a manifest már hibás, a Pod újraindítása nem fogja kijavítani a sablont. Ha a 
manifest helyes, de a külső kliens nem ér el semmit, a forrás újragenerálása helyett a hálózati 
útvonal vizsgálata lehet indokolt.
Helm • GitOps • Argo CD • Reconciliation 5

### Jegyzet – 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
4. Gyakorlati eszköztár és célpontválasztás
Az eszközöket a feladatuk alapján érdemes megtanulni. A Git a változások történetét és 
összevetését adja. A PR a felülvizsgálat és jóváhagyás együttműködési felülete. A Helm 
chartból és értékekből manifestet állít elő, önálló használatban release-t kezel. Az Argo CD a 
deklarált forrás és az élő rendszer kapcsolatát figyeli. A kubectl a Kubernetes API kliense, 
amellyel objektumokat és futási jeleket vizsgálunk.
A Docker vagy más builder az image előállításában vesz részt. A registry az artifact tárolását 
és elérését adja. A HTTP-kliens egy konkrét szolgáltatási útvonalat tesztel. A registryben 
megtalálható image nem automatikusan jóváhagyott kiadás, és a kubectl sikeres kimenete 
nem helyettesíti a klienspróbát.
Előbb a célpont, utána a művelet
A klasztert a kubeconfig és a kiválasztott context határozza meg. A namespace a névtérhez 
kötött objektumok célterülete. Argo CD esetén az alkalmazás neve és a bejelentkezett Argo CD-
kiszolgáló is számít. Ezek külön azonosítók; a „staging” szó több rendszerben is mást jelölhet.
A következő parancsok olvasási célúak, működő kubectl-konfigurációt feltételeznek:
TERMINÁL · BASH
kubectl config current-context
kubectl get namespaces
kubectl get deployments -n staging
A staging itt szemléltető namespace, nem automatikusan létező cél. Későbbi módosító 
parancsot csak a megfelelő contextben, saját vagy engedélyezett környezetben értelmezzünk. 
Egy másik terminál eltérő környezeti változókat és contextet használhat.
A használt eszközverziót is rögzítsük. A Helm főverziói és az Argo CD kiadásai között 
kapcsolók és alapértelmezések változhatnak. Ez a jegyzet a fogalmi modellt tanítja; egy 
konkrét automatizmusban a verziórögzítés és a hozzá illő dokumentáció teszi 
megismételhetővé a parancs értelmét.
Helm • GitOps • Argo CD • Reconciliation 6

### Jegyzet – 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
5. A Helm chart felépítése
A chart összetartozó Kubernetes-erőforrások előállítását szervezi csomagba. Ahelyett, hogy 
minden környezethez teljes manifestmásolatot tartanánk fenn, sablonokat és értékeket 
használunk. Így például ugyanaz a Deployment-sablon eltérő példányszámmal vagy 
erőforrásigénnyel renderelhető.
Egy egyszerű chart szerkezete:
CÍM / SZÖVEGES PÉLDA
chart/
  Chart.yaml
  values.yaml
  templates/
    deployment.yaml
    service.yaml
A Chart.yaml a chart metaadatait tartalmazza. A values.yaml az alapértékeket adja. A 
templates/ alatt találhatók az erőforrássablonok. Nagyobb chart további fájlokat, 
függőségeket és értéksémát is használhat, de az alapkapcsolat változatlan: bemenetből 
konkrét deklaráció keletkezik.
Három különböző verziófogalom
A chart version mezője a chart kiadását azonosítja. Az appVersion az alkalmazás verziójára 
vonatkozó metaadat. A ténylegesen futtatandó konténer image-hivatkozása pedig a renderelt 
Pod-sablonban szerepel. A három összefügghet, de nem ugyanaz.
YAML · KONFIGURÁCIÓ
apiVersion: v2
name: service-chart
version: 0.2.0
appVersion: "1.4.0"
Ettől a metaadattól önmagában még nem lesz a konténer image-e 1.4.0. A sablonnak kell az 
alkalmazás megfelelő értékét felhasználnia. Ha a values más image-et ad meg, vagy a sablon 
rögzített szöveget tartalmaz, az lesz a renderelt eredmény.
A paraméterezésnek ára is van. Ha minden mező korlátlanul felülírható, a chart nehezen 
érthető felületté válhat. Jó értéknév, dokumentált alapérték és szükség esetén séma segíti a 
használót. A cél az ismétlődő szerkezet közös kezelése, miközben az eltérések láthatók 
maradnak; nem az, hogy a YAML minden karakterét újabb absztrakció mögé rejtsük. [1]
Helm • GitOps • Argo CD • Reconciliation 7

### Jegyzet – 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
6. Values: alapértékek és környezeti eltérések
A chart alapértékei egy kiinduló konfigurációt írnak le. Környezetenként csak azokat az 
adatokat célszerű külön megadni, amelyeknek valóban eltérőnek kell lenniük. Ilyen lehet a 
példányszám, a kapacitás, a szolgáltatási cím vagy a konfigurációs hivatkozás. Az alkalmazás 
sablonját ettől még nem szükséges lemásolni.
Tegyük fel, hogy a chart alapértéke két példány:
YAML · KONFIGURÁCIÓ
replicas: 2
Egy környezeti fájl ezt háromra változtathatja. Az eredmény akkor lesz három, ha a megfelelő
fájlt ténylegesen átadjuk, és a sablon a replicas kulcsot használja. A fájl létrehozása vagy 
beszédes neve önmagában nem befolyásolja a telepítést.
A sorrendnek jelentése van
Egyszerű, szülőchart nélküli esetben a chart alapértékei fölé kerülnek a -f kapcsolóval 
megadott értékfájlok, az explicit --set pedig további felülírást adhat. Több értékfájlnál az 
ütköző kulcsokra a később megadott fájl értéke erősebb.
TERMINÁL · BASH
helm template service ./chart \
  -f ./values-common.yaml \
  -f ./values-staging.yaml
A parancs létező chartot és két értékfájlt feltételez az adott útvonalakon. A service a 
rendereléshez használt release-név. A values-staging.yaml az azonos kulcsú korábbi értéket 
felülírhatja. Nem elég tehát a fájlokat ismerni: a feldolgozásuk sorrendje is a bemenet része.
A values ne tároljon nyílt titkot csak azért, mert kényelmes YAML-fájl. A környezeti 
konfiguráció és a titokátadás külön felelősség. Az értékfájl inkább egy megfelelő futáskori 
konfigurációra vagy titokra hivatkozzon, a választott megoldás szabályai szerint.
Hiba esetén a végső effektív értéket és a renderelt eredményt vizsgáljuk. Több felülírás, egy 
elírt kulcs vagy egy másik fájl használata mind okozhat meglepő eredményt. GitOps alatt 
különösen kerülendő, hogy fontos tartós értékek csak egy helyi terminál előzményeiben 
maradjanak. [2]
Helm • GitOps • Argo CD • Reconciliation 8

### Jegyzet – 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
7. Renderelés: a sablonból konkrét deklaráció
A Helm-sablon szövege még nem közvetlen Kubernetes-manifest. Go template kifejezéseket 
tartalmazhat, amelyek a chart és a környezet adataiból állítanak elő értékeket. A renderelés 
után az API számára értelmezhető konkrét objektumleírást kapunk.
Egy Deployment-sablon részlete:
CÍM / SZÖVEGES PÉLDA
spec:
  replicas: {{ .Values.replicas }}
Ha a végső values értéke három, az eredmény:
YAML · KONFIGURÁCIÓ
spec:
  replicas: 3
A fenti két részlet csak egy mezőt szemléltet, nem teljes Deployment. A helm template teljes 
chart esetén az összes renderelt erőforrást kiírhatja. Ezeket fájlba mentve külön 
áttekinthetjük vagy összehasonlíthatjuk:
TERMINÁL · BASH
helm template service ./chart \
  -f ./values-staging.yaml > rendered.yaml
Ez a szokásos helyi renderelési használat nem hoz létre release-t, és nem bizonyít klaszterbeli
működést. A chartnak, az értékfájlnak és az esetleges függőségeknek rendelkezésre kell 
állniuk. A szerveroldali ellenőrzés külön lépés; az alap helyi renderelés nem kérdezi végig a 
célklaszter támogatott és megengedett műveleteit. [3]
Mit olvassunk ki az eredményből?
Vizsgáljuk meg a név és namespace kapcsolatát, a selector és a Pod-címkék egyezését, a 
Service portjait, az image-hivatkozást és a probe-okat. A szintaktikailag helyes mezőérték is 
lehet tartalmilag hibás. Például egy létező port helyett megadott másik szám nem feltétlenül 
okoz YAML-hibát.
Az összehasonlítható rendereléshez azonosítsuk a bemeneteket: chart, függőségek, values, 
release-név és releváns renderelési környezet. A véletlenszerű értéket előállító sablon 
ismételt rendereléskor más eredményt adhat, így indokolatlan eltérést mutathat a GitOps-
vezérlőnek. A kívánt állapot előállítása ezért lehetőleg legyen kiszámítható, ne függjön rejtett, 
változó helyi körülményektől.
Helm • GitOps • Argo CD • Reconciliation 9

### Jegyzet – 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
8. Ellenőrzés több egymásra épülő szinten
A chart ellenőrzésére nincs egyetlen olyan parancs, amely minden lehetséges működési hibát 
felismer. Érdemes inkább ellenőrzési lépcsőkben gondolkodni. Az olcsó, helyi vizsgálat korán 
találjon hibát, a klaszterhez kötődő vizsgálat pedig a célkörnyezet saját feltételeit ellenőrizze.
A helm lint a charttal kapcsolatos szerkezeti és használati problémák felismerését segíti. A 
helm template az előállított tartalmat mutatja. A kettő együtt hasznos, de nem garantálja 
például a registry-hozzáférést vagy az alkalmazás helyes válaszát.
TERMINÁL · BASH
helm lint ./chart -f ./values-staging.yaml
helm template service ./chart \
  -f ./values-staging.yaml > rendered.yaml
Mindkét parancs ugyanazt a környezeti értékfájlt használja. Ha lintnél más bemenetet 
vizsgálunk, mint telepítéskor, a sikeres ellenőrzés egy másik konfigurációról szólhat.
Mit ad hozzá a célklaszter?
Egy előállított manifest szerveroldali dry-runnal is vizsgálható:
TERMINÁL · BASH
kubectl apply --dry-run=server -f rendered.yaml
Ez működő klaszterkapcsolatot és megfelelő jogosultságot feltételez. A kérés átmegy az 
érintett API- és admission-feldolgozáson, de nem rögzíti tartósan az objektumváltozást. A hiba
így jelezhet nem támogatott API-t, hiányzó erőforrástípust vagy tiltott konfigurációt. A dry-
run nem indítja el az alkalmazást, ezért nem helyettesít futási próbát. [4]
A különböző szintek sikereit pontosan nevezzük meg. „A chart lintje sikeres”, „a manifestet az
API dry-run elfogadta” és „a szolgáltatás elvárt választ adott” három külön állítás. Ha ezeket 
egyetlen „minden rendben” mondattá sűrítjük, elvész az eredmények hatóköre.
Negatív kontroll is szükséges lehet: felismeri-e az ellenőrzés azt a hibát, amely ellen védeni 
szeretnénk? Egy elrontott mezővel végzett, elkülönített próba megmutathatja, hogy valóban 
működik-e a megfelelő kapu. A kontroll célja nem a valódi hibakód elnyelése, hanem az 
ellenőrzés viselkedésének megértése.
Helm • GitOps • Argo CD • Reconciliation 10

### Jegyzet – 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
9. Önálló Helm: release és történet
Önálló Helm-használatban a release egy chartból létrehozott, névhez és namespace-hez 
kötött telepítési egység. Ugyanaz a chart több release alapja is lehet. A chart a csomag, a 
release annak konkrét használata.
A következő szemléltető parancs létező chartot, környezeti értékfájlt és megfelelő 
klaszterkapcsolatot feltételez. Módosítja a kijelölt környezetet:
TERMINÁL · BASH
helm upgrade --install service ./chart \
  -n staging --create-namespace \
  -f ./values-staging.yaml \
  --wait --timeout 3m
Az upgrade --install meglévő release-t frissít, hiányzó release esetén telepítést kezdeményez.
A namespace és a values fájl explicit megadása segít elkerülni, hogy más környezet 
alapértékeit alkalmazzuk. A --wait a Helm adott verziójának készenléti feltételeire vár; a 
timeout az erre engedett időt korlátozza. A pontos verziófüggő működést a telepített eszköz 
dokumentációjában ellenőrizzük. [5]
Mit őriz a történet?
A release műveletei revíziókkal követhetők. Megnézhetjük a státuszt, az előzményeket és a 
felhasznált értékeket:
TERMINÁL · BASH
helm status service -n staging
helm history service -n staging
helm get values service -n staging --all
A revízió nem azonos a Git commitjával vagy az image verziójával. Ugyanaz az image új 
konfigurációval új release-revíziót kaphat. Egy rollback is új eseményként jelenik meg, 
miközben korábbi konfigurációt állít vissza.
A helm get values --all érzékeny értéket is megmutathat, ha azt valaki korábban values-ban
tárolta. A kimenetet ezért ne másoljuk automatikusan nyilvános naplóba vagy AI-promptba. 
Az eszköz funkciójának megértése a megfigyelés hatókörére és az adatok kezelésére is 
kiterjed.
A Helm története hasznos üzemeltetési bizonyíték, de nem helyettesíti a változtatás indokát és
jóváhagyását. A „kiadva” státusz mellett továbbra is a megfelelő kliensútvonalon kell igazolni,
hogy az alkalmazás azt teszi, amit vártunk.
Helm • GitOps • Argo CD • Reconciliation 11

### Jegyzet – 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
10. Rollout: a kiadás időben zajlik
A Deployment RollingUpdate stratégiája a régi és új példányokat fokozatosan cseréli. Az 
átmenetben különböző ReplicaSetekhez tartozó Podok együtt lehetnek jelen. A rollout tehát 
nem egy pillanatnyi címkecsere, hanem állapotváltozási folyamat.
A maxSurge megadja, mekkora többletpéldányszám engedhető meg az átmenetben. A 
maxUnavailable azt korlátozza, mennyi kívánt példány hiányozhat az elérhető készletből. A 
beállítások és a klaszter kapacitása együtt határozzák meg, milyen gyorsan és milyen 
rendelkezésre állás mellett haladhat a csere. Önmagában a stratégia neve nem jelent 
kiesésmentességi garanciát.
A readiness a forgalomfogadás egyik fontos jele. A nem kész Pod a szokásos, készenlétet 
figyelembe vevő Service-útvonalon nem lesz használható kész célpont. Ettől a folyamat még 
futhat, és a Pod közvetlen címén eltérő eredményt kaphatunk. A readiness-kiesést ne 
keverjük össze automatikus újraindítással.
TERMINÁL · BASH
kubectl rollout status deployment/service \
  -n staging --timeout=90s
kubectl get pods -n staging -o wide
A service itt Deployment-név. A chart nem köteles a release nevét használni az objektum 
nevének, ezért a tényleges renderelt manifestet kell ismerni. A rollout status időtúllépése 
megfigyelési eredmény, nem automatikus rollback-parancs. [6]
Miért kell a válasz verzióját is figyelni?
Egy hibás új kiadás mellett régi példányok még sikeresen kiszolgálhatnak. A HTTP 200 így azt 
bizonyítja, hogy valamilyen út működik, de nem feltétlenül azt, hogy az új verzió bevezetése 
befejeződött. Vizsgáljuk a Podok image-hivatkozását, a rollout állapotát és az alkalmazás által 
megadott verzióinformációt.
Az átmeneti együttélés kompatibilitási kérdéseket is felvet. Régi és új kliens, eltérő adatmodell
vagy változó konfiguráció találkozhat egymással. A kiadási tervnek ezért nemcsak az 
indulásra, hanem az átmenet közbeni együttműködésre is választ kell adnia.
Helm • GitOps • Argo CD • Reconciliation 12

### Jegyzet – 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
11. A rollback pontos hatóköre
A rollback jelentése attól függ, milyen állapotot kezel az adott eszköz. Nem általános „mindent
vissza” művelet. Először azt kell megnevezni, melyik korábbi állapotot, melyik objektumon és 
milyen kompatibilitási feltételekkel szeretnénk visszaállítani.
A Deployment rollout undo művelete a megőrzött revíziók alapján korábbi Pod-sablonhoz tér
vissza. Nem állítja vissza automatikusan a Service, ConfigMap vagy külső adatbázis minden 
változását. Ha a korábbi revízió már nincs megőrizve, a történetből történő visszaállítás 
lehetősége is korlátozott.
Az önálló Helm rollback a release történetéhez kötődik. Előbb olvassuk el a történetet, majd 
egy ténylegesen meglévő, ismert jó revíziót válasszunk. A következő parancs kizárólag ilyen 
előfeltételekkel értelmes:
TERMINÁL · BASH
helm history service -n staging
helm rollback service 2 -n staging \
  --wait --timeout 3m
A 2 itt szemléltető revíziószám, nem általános jó választás. A rollback új műveletként kerül a 
történetbe, nem törli a közben történt eseményeket. A célállapot ellenőrzése ugyanolyan 
fontos, mint előrefelé telepítéskor. [7]
Az adatoknak külön életciklusuk van
Ha az új alkalmazásverzió visszafelé nem kompatibilis adatbázisséma-változást végzett, a régi
image visszaállítása önmagában rosszabb helyzetet is teremthet. A régi kód nem feltétlenül 
tudja értelmezni az új adatokat. A mentésből visszaállítás pedig külön döntés, amely 
adatvesztési és rendelkezésre állási következményekkel járhat.
Ezért a visszaút tervezése már a kiadás előtt kezdődik. Tudnunk kell, mely konfiguráció 
kompatibilis az aktuális adatokkal, mi számít elfogadható helyreállításnak, és mikor jobb egy 
célzott előrefelé javítás. GitOps alatt ehhez még hozzátartozik a verziózott kívánt állapot 
rendezése is: az élő rendszer javítása nem változtatja meg automatikusan a Gitben tárolt 
szándékot.
Helm • GitOps • Argo CD • Reconciliation 13

### Jegyzet – 14. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
12. GitOps: négy összetartozó alapelv
A GitOps nem pusztán azt jelenti, hogy Kubernetes-fájlokat tárolunk Gitben. A működési 
modellhez a deklaráció és a rendszeres, automatizált összehangolás együtt tartozik. Az 
OpenGitOps négy alapelve segít pontosan megfogalmazni ezt. [8]
Deklarált kívánt állapot. A rendszer elvárt állapotát géppel feldolgozható leírás fejezi ki. A 
vezérlőnek nem kell kitalálnia, hogy az előző műveletek után mit akarunk; van explicit 
hivatkozási alapja.
Verziózott és megőrzött állapotok. A deklarációk változatai visszakereshetők. A korábbi 
állapotok azonossága és története fontos, mert később meg kell tudni mondani, melyik döntés
volt érvényes egy adott kiadáskor.
Automatikus lekérés. Szoftveres agent szerzi be a kívánt állapot deklarációit a forrásból. Ez 
elkülöníti a forrás közzétételét attól, hogy egy külső folyamat közvetlenül minden klaszterbe 
telepítsen.
Folyamatos összehangolás. Az agent ismételten megfigyeli az élő rendszert és megpróbálja 
érvényesíteni a kívánt állapotot. A folyamat késhet vagy hibába ütközhet, ezért az állapotát és
eredményét is figyelni kell.
Mi nem következik ebből automatikusan?
A GitOps nem teszi helyessé a hibás konfigurációt, nem állít elő megfelelő image-et és nem 
oldja meg a titokkezelést pusztán a forráskezelő jelenlétével. A hozzáférési és jóváhagyási 
rendet is külön kell kialakítani.
Ha valaki egy repóból kézzel egyszer lefuttat egy apply parancsot, a forrás verziózott lehet, de
a folyamatos összehangolás még hiányzik. Ha a vezérlő figyel és diffet mutat, de minden 
alkalmazás kizárólag kézi művelet, a rendszer működése szintén különbözik a teljesen 
automatizált egyeztetéstől. Fontos megnevezni, az adott környezetben melyik rész 
automatizált és melyik igényel döntést.
A GitOps bevezetésének egyik legfontosabb eredménye a felelősség tisztázása. A kívánt 
állapot módosítása és a futó állapot korrigálása követhető kapcsolatba kerül. Így egy eltérés 
nem csupán érdekes technikai jel, hanem értelmezhető döntési helyzet.
Helm • GitOps • Argo CD • Reconciliation 14

### Jegyzet – 15. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
13. CI, artifact és környezeti döntés
A CI és a GitOps ugyanannak a szállítási folyamatnak eltérő felelősségeit kezeli. A CI tipikusan
ellenőrzi a forráskódot, tesztel, image-et épít és artifactot publikál. A környezeti konfiguráció 
kiválasztja, melyik artifactot szeretnénk használni. A GitOps-vezérlő ezt a deklarált döntést 
egyezteti a rendszerrel.
Artifact előállítása  › Környezeti döntés  › Összehangolás
A csomag elkészülése és a kiadási engedély két külön állítás.
Tegyük fel, hogy egy build új image-et hoz létre, és annak digestjét eltároljuk. Ettől a 
production környezet még változatlan maradhat. A környezeti konfigurációhoz tartozó PR 
külön kéri az új image használatát. A jóváhagyás után a vezérlő a forrásban megadott 
állapotot alkalmazza.
Ez a szétválasztás megkönnyíti a hozzáférések korlátozását. A buildfolyamatnak registrybe 
publikálási joga lehet anélkül, hogy minden klaszterhez telepítési credentialt kapna. A vezérlő
a saját működési területén rendelkezik a szükséges hozzáféréssel. Ettől a teljes rendszer 
biztonsága még a konkrét jogosultságoktól és konfigurációtól függ. [9]
Egy vagy több repó?
A forráskód és a környezeti deklarációk lehetnek egy repóban vagy külön repókban. Nincs 
minden csapatra egyetlen helyes szerkezet. A lényeg, hogy a változások útja, tulajdonosa és 
ellenőrzése követhető maradjon.
Egy repó egyszerűbb áttekintést adhat kisebb rendszerben. Külön konfigurációs repó 
elkülönítheti a kiadási jogosultságot és csökkentheti a buildet kiváltó, de alkalmazáskódot 
nem módosító változásokat. Mindkét esetben rögzíteni kell, hogyan jut el a build eredménye a
környezeti hivatkozásig.
Az automatizmus létrehozhat PR-t vagy konfigurációváltoztatási javaslatot. Ez nem indok a 
felülvizsgálat megkerülésére. Az image létezését, az ellenőrzési eredményeket és a 
célkörnyezeti alkalmasságot ugyanúgy bizonyítani kell.
Helm • GitOps • Argo CD • Reconciliation 15

### Jegyzet – 16. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
14. Argo CD: összetevők és az Application
Az Argo CD a GitOps-folyamatot Kubernetes-erőforrásokhoz kapcsolja. A szereplőit nem kell 
elsőre minden beállításukkal ismerni, de fontos tudni, kitől milyen eredményt várunk.
A repo-server a forráshoz és a manifestek előállításához kapcsolódó feladatokat látja el. Az 
application-controller a kívánt és élő állapotot hasonlítja össze, és a megengedett 
műveletekkel szinkronizál. Az API, UI és CLI az állapot megtekintését és a felhasználói 
műveleteket teszi elérhetővé. [10]
Argo CD a Kubernetes API-n keresztül dolgozik. Nem közvetlenül konténerfolyamatot indít. A 
Deployment vezérlő, a scheduler, a kubelet és a konténerfuttató saját feladata továbbra is 
megmarad. Ezért egy Argo CD-művelet sikere után még lehet függőben ütemezés, image-
letöltés vagy readiness.
Az Application kapcsolata a forrással és a céllal
Az Application leírja, honnan származik a kívánt állapot, és hová kell alkalmazni. Git-forrás 
esetén a repository címe, a revízió és az útvonal együtt azonosítja a bemenetet. A cél egy 
klaszter és az alapértelmezett célnamespace; az Application saját namespace-e ettől külön 
fogalom.
YAML · KONFIGURÁCIÓ
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: service-staging
  namespace: argocd
spec:
  project: team-a
  source:
    repoURL: https://git.example.invalid/team/config.git
    targetRevision: main
    path: environments/staging
  destination:
    server: https://kubernetes.default.svc
    namespace: staging
Ez szemléltető leírás, nem közvetlenül telepíthető kész konfiguráció: a repository 
szándékosan mintacím, a team-a Projectnek és Argo CD-nek léteznie kellene. A példa nem 
engedélyez automatikus syncet. A main mozgó ág; az aktuálisan feldolgozott commitot külön 
kell megfigyelni. Egy rögzített commit más követési döntést jelent. [11]
A path megválasztása különösen fontos. Ha nyers manifestmappára mutat, nem válik Helm-
charttá attól, hogy ugyanabban a repóban máshol van egy chart. A forrásfajta, útvonal és 
paraméterek összhangja határozza meg, hogyan készül a kívánt állapot.
Helm • GitOps • Argo CD • Reconciliation 16

### Jegyzet – 17. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
15. Helm Argo CD alatt: más kezeli az 
életciklust
A Helm és az Argo CD együtt használható, de az önálló Helm működését nem szabad 
változtatás nélkül rávetíteni erre az együttműködésre. Argo CD Helm-integrációjában a 
chartból renderelt manifest készül; az alkalmazás életciklusát Argo CD kezeli. Nem egy 
háttérben végrehajtott hagyományos Helm release-frissítést kell elképzelni. [12]
Működési mód Helm feladata Az életciklus gazdája
Önálló Helm Renderelés és release- műveletek. Helm-alapú üzemeltetési folyamat.
Argo CD Helm-forrással A chart renderelése. Argo CD és a Kubernetes vezérlői.
Ennek gyakorlati következménye, hogy a helm history és helm rollback nem az Argo CD által 
kezelt alkalmazás általános történetkezelő felülete. A chart jelenléte önmagában nem bizonyít
hagyományos Helm release-t. A forrásrevíziót, a sync eredményét és az élő objektumokat az 
Argo CD működési modelljében kell vizsgálni.
Ki írhatja ugyanazt a mezőt?
Ha ugyanazt az objektumot egyszerre próbáljuk önálló Helmmel és Argo CD-vel kezelni, 
versengő változtatások jelenhetnek meg. Az egyik eszköz olyan állapotot alkalmazhat, 
amelyet a másik eltérésként érzékel és visszaír. A megoldás a tulajdonosi modell tisztázása, 
nem a figyelmeztetések általános kikapcsolása.
A chart forrásértékei, az Argo CD-ben megadott értékfájlok és az esetleges 
paraméterfelülírások együtt hatnak a renderelésre. Az Argo CD saját felülírási lehetőségei új 
réteget jelentenek; ezek jelenlétét is figyelembe kell venni. Egy helyi Helm-renderelés csak 
akkor összehasonlítható, ha ugyanazokat a lényeges bemeneteket használja.
A jó ellenőrzési kérdés ezért nem pusztán az, hogy „melyik values fájlt szerkesztettem?”, 
hanem az, hogy „melyik forrásból, melyik revízióval, melyik felülírásokkal állt elő az a 
manifest, amelyet a vezérlő éppen kezel?”. Ez a kérdés sok látszólag rejtélyes konfigurációs 
eltérést érthetővé tesz.
Helm • GitOps • Argo CD • Reconciliation 17

### Jegyzet – 18. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
16. Sync és Health: két külön kérdés
A Sync státusz a kívánt és az élő állapot összehasonlításáról szól. A Health státusz azt értékeli, 
hogy a kezelt erőforrások a rájuk vonatkozó állapotszabályok szerint megfelelően működnek-
e. Az egyikből nem következik automatikusan a másik. Az Argo CD beépített és egyedi health-
ellenőrzésekkel is dolgozhat; ezek hatóköre nem azonos egy teljes üzleti folyamat 
ellenőrzésével. [13] [14]
Megfigyelt állapot Lehetséges értelmezés Következő kérdés
Synced és Healthy A deklaráció egyezik, az erőforrások állapota megfelelő. A felhasználói művelet is sikeres, a várt verzióval?
Synced és Progressing A kívánt deklaráció alkalmazva van, az átállás még zajlik. Halad a rollout, vagy elakadt valamelyik feltételnél?
Synced és Degraded A deklaráció egyezik, de az erőforrás hibát jelez. Melyik objektum állapota romlott el, és miért?
OutOfSync és Healthy
A futó rendszer 
működőképesnek látszik, de 
eltér a kívánt állapottól.
Várt változás, drift vagy tudatosan halasztott 
kiadás látszik?
A táblázat gyakori kombinációkat mutat, nem az összes lehetséges státuszt. Egy hibás image-
hivatkozás esetén a rendszer először lehet Progressing, és csak később kerülhet Degraded 
állapotba. Az állapotok időben változnak; a pillanatfelvételt a frissítés idejével és a megfigyelt 
revízióval együtt kell értelmezni.
Három bizonyíték együtt ad erős állítást
A kiadás értékelésekor először azonosítsuk a feldolgozott forrásrevíziót, majd vizsgáljuk meg 
a vezérlők és a workload állapotát, végül végezzünk felhasználói próbát. E három szint más 
hibát fedhet fel. Egy sikeres HTTP-válasz például származhat még a régi példánytól, ezért a 
válaszhoz kapcsolódó verzióinformáció is fontos lehet.
A „zöld” státusz tehát hasznos jel, de csak a mögötte lévő ellenőrzés hatókörén belül bizonyít. 
Ha a readiness kizárólag a folyamat elindulását vizsgálja, nem fogja bizonyítani az összes 
adatbázis-művelet helyességét. Az ellenőrzés megtervezése ezért a kiadás része, nem utólagos
adminisztráció.
Helm • GitOps • Argo CD • Reconciliation 18

### Jegyzet – 19. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
17. Diagnózis: a státusztól a konkrét okig
A hibakeresés során ne az első piros jelzéshez rendeljünk rögtön javító parancsot. Előbb 
helyezzük el a hibát a folyamatban: forráselérés, renderelés, alkalmazás, ütemezés, image-
letöltés, folyamatindulás, readiness vagy felhasználói működés. A szintek összekeverése 
fölösleges módosításokhoz vezet.
Olvasó műveletekkel kezdünk
Az alábbi parancsok a korábbi szemléltető neveket használják. Az Argo CD CLI-hez 
bejelentkezett, megfelelő szerverre mutató munkamenet szükséges; a kubectl ettől 
függetlenül a saját contextjét használja. A név és a namespace a tényleges környezethez 
igazítandó.
TERMINÁL · BASH
argocd app get service-staging
argocd app diff service-staging
kubectl get deployment,pods -n staging
kubectl describe deployment service -n staging
kubectl get events -n staging --sort-by=.metadata.creationTimestamp
Az Application adatai megmutathatják a forrást, a célt, a revíziót és az erőforrások állapotát. 
A diff az eltérést tárja fel; eltérés esetén a CLI nem nulla kilépési kódot is adhat, ami 
önmagában nem kapcsolatkimaradást jelent. A Deployment leírása a rollout feltételeit, az 
események pedig egyes sikertelen műveleteket segítenek azonosítani. Az eseménylista időben 
korlátozott diagnosztikai adat, nem teljes auditnapló.
Egy kiválasztott Podnál a kubectl describe pod POD_NEVE -n staging és a kubectl logs 
POD_NEVE -n staging más bizonyítékot ad. Az első a Kubernetes által látott körülményeket, a 
második az alkalmazás kimenetét mutatja. Több konténer esetén a megfelelő konténert is ki 
kell választani. Ha a konténer el sem indult, nem feltétlenül lesz alkalmazásnapló. [20]
Egy tünethez több hipotézis tartozhat
Az ImagePullBackOff nem bizonyítja önmagában, hogy elgépelés van a tagben. Lehet hibás 
név, hiányzó artifact, jogosultsági probléma vagy elérhetetlen registry is. Az esemény pontos 
szövege, a renderelt image-hivatkozás és a registryben elérhető artifact együtt szűkíti a 
lehetőségeket.
Egy jó diagnózis így épül fel: „A kívánt állapotban ez az image szerepel. A Pod ezt próbálja 
letölteni. Az esemény hozzáférési hibát jelez. Ezért először a hitelesítéshez tartozó 
beállításokat vizsgáljuk.” Ez több, mint a tünet megismétlése, és kevesebb, mint bizonyíték 
nélkül egy teljes konfiguráció lecserélése.
Helm • GitOps • Argo CD • Reconciliation 19

### Jegyzet – 20. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
18. Drift, self-heal és prune
A drift az elvárt és az élő állapot eltérése. Egy kézi módosítás tipikus oka lehet, de az eltérés 
nem mindig jogosulatlan vagy káros. Defaulting, más vezérlők működése és a mezők 
megosztott kezelése is szerepet kaphat az összehasonlításban. Először azt kell megérteni, ki 
jogosult az adott mező értékét meghatározni.
Három külön szabályozási döntés
Az automatikus sync az észlelt eltéréshez kapcsolódó szinkronizációt teszi automatikussá. A 
self-heal a klaszteroldali módosítások automatikus visszaigazítását is lehetővé teszi. A prune 
a kívánt állapotból kikerült, kezelt erőforrások törlésére vonatkozik. Ezek külön beállítások; 
egyik nevét sem szabad a másik teljes viselkedésének rövidítéseként használni. A pontos 
működéshez a sync policy és az adott verzió dokumentációja tartozik. [15]
A prune különösen fontos szemléleti határ. Ha egy fájlt eltávolítunk a forrásból, azzal 
erőforrás törlését is kezdeményezhetjük. Ez nem pusztán „a képernyő tisztán tartása”. A 
törlés hatását, az erőforrás függőségeit és az adatmegőrzést a változás felülvizsgálatakor 
értelmezni kell. Egy teljes Application törlése külön életciklus-eset, saját törlési beállításokkal.
Mikor nem jó megoldás a vak visszaírás?
Tegyük fel, hogy egy HPA változtatja a Deployment példányszámát. Ha ugyanazt a mezőt a 
GitOps-folyamat is mereven visszaírja, a két vezérlő egymás szándékát írhatja felül. Itt nem 
feltétlenül a HPA hibás: tisztázni kell, hogy ki kezeli a példányszámot, és hogyan illeszkedik 
ehhez a deklaráció és a szinkronizáció.
Az Argo CD diff-testreszabása meghatározott mezők figyelmen kívül hagyását is lehetővé 
teszi. Az összehasonlítási kivétel azonban önmagában nem minden esetben változtatja meg a 
sync alkalmazási viselkedését. A kivétel hatókörét ezért külön ellenőrizni kell. A túl tág 
kivétel valódi hibát is elrejthet. [16]
Az automatizálás előtt a tulajdonosi szabály legyen világos: melyik rendszer, melyik mezőt, 
milyen jóváhagyott szándék alapján kezelheti?
Helm • GitOps • Argo CD • Reconciliation 20

### Jegyzet – 21. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
19. Promotion és azonosítható artifact
A promotion egy már elkészült artifact másik környezetben történő jóváhagyott használata. 
Ha minden környezethez újra buildelünk, az eredmény eltérhet, még azonos forráskód 
mellett is: változhat egy alapimage, letöltött függőség vagy buildbemenet. A korábban 
ellenőrzött artifact továbbvitele csökkenti ezt a bizonytalanságot.
A környezeti konfiguráció ettől még különbözhet. Más lehet az erőforráskeret, a külső 
szolgáltatás címe vagy a példányszám. A cél az, hogy meg tudjuk mondani: melyik különbség 
környezeti döntés, és melyik lenne a futtatott szoftver megváltozása.
Tag és digest
Az image tag olvasható név, de változtathatósága a registry szabályaitól függ. A v1.4.0 
elnevezés önmagában nem teszi megváltoztathatatlanná a mögötte lévő tartalmat. A digest 
tartalomhoz kötött azonosító; a repository@sha256:… alak ilyen hivatkozást szemléltet, a 
három pont helyén teljes, valós digest szükséges. [17]
A digest pontos azonosítást segít, de önmagában nem bizonyítja a szoftver megbízhatóságát 
vagy biztonságát. Ehhez a build eredetét, tesztjeit és további ellenőrzéseit is hozzá kell 
kapcsolni. A promotion ezért egyszerre artifactválasztás és ellenőrzött környezeti döntés.
A bizonyítéklánc elemei
Mit rögzítünk? Milyen kérdésre válaszol?
Alkalmazásforrás commitja Melyik forrásból épült a szoftver?
Build azonosítója és image 
digestje Melyik konkrét artifact készült és került kiválasztásra?
Konfigurációs commit, chart és 
values Milyen deklarációval akartuk futtatni?
Klaszter és namespace Hol történik a változás és a mérés?
Megfigyelt revízió, időpont és 
eredmény Mit láttunk ténylegesen az ellenőrzéskor?
Nem szükséges minden adatnak ugyanabban a fájlban szerepelnie. Az összekapcsolhatóság a 
lényeg. A „stagingben jó volt” állítás akkor használható döntéshez, ha a vizsgált artifact és 
konfiguráció azonosítható, a próba pedig ismételhető.
Helm • GitOps • Argo CD • Reconciliation 21

### Jegyzet – 22. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
20. Tartós helyreállítás GitOpsban
Egy szolgáltatáskiesésnél két időtáv jelenik meg. Rövid távon a működést kell helyreállítani; 
tartósan pedig azt kell biztosítani, hogy a fenntartott kívánt állapot ne hozza vissza ugyanazt 
a hibát. Egy kézi klasztermódosítás csak az első célt szolgálhatja, ha a forrás továbbra is a 
hibás értéket tartalmazza.
A helyreállítás gondolatmenete
Először azonosítjuk a hibás változást és az utolsó ellenőrzött, használható állapotot. Ezután 
megvizsgáljuk, visszaállítható-e biztonságosan: történt-e adatbázis-migráció, külső 
állapotváltozás vagy olyan protokollváltás, amely a régi verziót már alkalmatlanná teszi? 
Csak ezután választunk visszaállítást vagy előre javítást.
Git-alapú helyreállításnál egy új, ellenőrizhető változtatás visszaállíthatja a korábbi image-
hivatkozást vagy konfigurációt. A git revert új commitban rögzíti egy korábbi commit 
változásainak visszafordítását; nem a megosztott történet eltüntetése a cél. Merge commit 
vagy időközben módosult környezet esetén külön körültekintés szükséges. [21]
A commit létrejötte még nem a helyreállítás vége. Követni kell, hogy Argo CD feldolgozta-e a 
megfelelő revíziót, a rollout befejeződött-e, és az eredeti hibát kimutató próba már sikeres-e. 
Az eredményt az azonosítókkal együtt dokumentáljuk.
Miért nem elég megnyomni a rollbacket?
Argo CD-ben az automatikus sync mellett az alkalmazás rollback művelete nem használható 
közvetlenül; a működési modell és a bekapcsolt policy számít. Ettől függetlenül az élő állapot 
visszaállítása után is szükség van a forrás rendezésére. [15]
Sürgős, kézi beavatkozás esetén az automatizálás kezelését is össze kell hangolni a 
felelősökkel, különben a vezérlő visszaírhatja a módosítást. A kivételes eljárásnak legyen 
vége: a javított forrás, a visszaállított felügyelet és a megismételt ellenőrzés együtt zárja le az 
incidenst.
Az adatvesztést vagy egy visszafordíthatatlan migrációt sem Helm-, sem Git-rollback nem old 
meg automatikusan. A kiadás tervezésekor ezért kell gondolni az adatkompatibilitásra, a 
mentésre és a különböző verziók átmeneti együttélésére.
Helm • GitOps • Argo CD • Reconciliation 22

### Jegyzet – 23. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
21. Jogosultságok és titokkezelés
GitOpsban a konfigurációs repository írási joga közvetetten futó rendszerek 
megváltoztatására adhat lehetőséget. A pull request jóváhagyása ezért üzemeltetési döntés is. 
Az ágak védelme, a szükséges ellenőrzések és a megfelelő felülvizsgálók kijelölése a telepítési 
folyamat része.
Több határon kell jogosultságot értelmezni
Az AppProject szabályokkal korlátozhatja az engedélyezett forrásokat, célokat és 
erőforrásfajtákat. Nem maga végzi a Kubernetes reconciliationt: keretet ad az Applicationök 
működéséhez. Az Argo CD felhasználói jogosultságai és a klaszterhez használt Kubernetes-
jogosultságok szintén külön rétegek. [18]
Egy namespace jó szervezési és jogosultsági határ, de önmagában nem teljes biztonsági 
izoláció. A tényleges elválasztásban RBAC, hálózati szabályok, admission és más 
platformbeállítások is szerepet kaphatnak. Az ellenőrzésnek ezért a teljes jogosultsági 
útvonalra kell rákérdeznie: ki változtat forrást, ki hagy jóvá, és melyik rendszer milyen joggal 
alkalmazza azt?
A deklaráció nem indok a nyílt titkok tárolására
Jelszót, tokent és privát kulcsot nem teszünk nyílt values fájlba. A Kubernetes Secret base64 
alakja sem titkosítás. Használható külső titokkezelőhöz kapcsolódó hivatkozás vagy 
megfelelően megtervezett titkosított forrás; a kulcskezelés és a futás közbeni hozzáférés 
ezeknél is külön feladat.
Argo CD környezetben a titkok előállításának helye befolyásolja, mely komponensek és tárolt 
adatok férhetnek hozzájuk. A választott integráció adatútját ismerni kell; nem elég egy eszköz
nevére hivatkozni. [19]
A diagnosztikai csomagokkal is óvatosan bánunk: a renderelt manifest, a Helm értékei vagy a 
napló érzékeny adatot tartalmazhat. A hibakereséshez és az AI-nak átadott részletből el kell 
távolítani a titkokat, miközben az ok megértéséhez szükséges szerkezetet megőrizzük.
Helm • GitOps • Argo CD • Reconciliation 23

### Jegyzet – 24. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
22. Felülvizsgálat és AI-val támogatott 
gondolkodás
A pull request akkor segít, ha a felülvizsgáló látja a változás célját, a tényleges hatását és az 
ellenőrzés eredményét. A values fájlban egy sor módosítása sok renderelt erőforrást is 
érinthet. Ezért a forrásdiff mellett a renderelt következményt is meg kell érteni.
Mit mutasson meg egy jó változtatás?
A leírás nevezze meg a problémát, a célkörnyezetet és a választott artifactot. Mutassa meg, 
mely viselkedés változik, hogyan ellenőriztük, és milyen helyreállítási lehetőség marad. Ha a 
vizsgálat csak helyi renderelésig jutott, ezt írjuk le; ne állítsunk sikeres klaszterbeli működést.
Az ellenőrzések egymásra épülnek: ugyanazokkal a bemenetekkel lint és renderelés, indokolt 
esetben szerveroldali dry-run, majd a kiadás után rollout- és felhasználói próba. A negatív 
eset is értékes: ha egy szándékosan rossz beállítás mellett is sikeres a próba, akkor az 
ellenőrzés nem azt bizonyítja, amit várunk tőle.
Az AI szerepe: hipotézis és kis lépés
Az agent gyorsan összegyűjtheti a releváns fájlokat, összevetheti a deklarációt az állapottal, és
javasolhat javítást. A feladata legyen körülhatárolt. Egy általánosan használható kérés 
például:
Vizsgáld meg a megadott chartot, values fájlt és a kitakart diagnosztikai kimenetet. Először 
fogalmazz meg két lehetséges okot, és nevezd meg, milyen bizonyíték választaná el őket. Ezután 
javasolj minimális javítást és ellenőrzést. Ne módosíts élő klasztert. A végén különítsd el a 
ténylegesen ellenőrzött állításokat a feltételezésektől.
A kérés nem tartalmaz kész diagnózist, így nem vezeti rá indokolatlanul a modellt egy előre 
kiválasztott válaszra. Ugyanakkor világos határt ad: az agent nem léphet túl a megadott 
műveleti körön. A hibát kimutató eredeti próbát a módosítás után is meg kell ismételni; egy 
új, könnyebben teljesülő teszt nem helyettesíti azt.
Mikor tekinthető késznek a munka?
A kész állapothoz azonosítható forrás, artifact és cél tartozik. A változtatást a megfelelő 
tulajdonos kezeli, az ellenőrzések a várt viselkedést mutatják, és a tartós kívánt állapot 
összhangban van a javítással. A megmaradó korlátok rövid leírása nem gyengíti az 
eredményt: pontosan megmutatja, mire támaszkodhat a következő döntés.
Helm • GitOps • Argo CD • Reconciliation 24

### Jegyzet – 25. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
23. Önellenőrző kérdések és magyarázott 
válaszok
Először próbálj saját szavaiddal válaszolni. A cél az összefüggések felismerése: melyik 
rétegben történik a változás, milyen bizonyítékot látunk, és mi következik belőle?
Kérdések
1. Mi a különbség a chart, a values és a renderelt manifest között?
2. Miért nem ugyanaz a chart verziója és az alkalmazás image-verziója?
3. Két values fájl ugyanazt a kulcsot állítja. Mi dönti el az eredményt?
4. Mit bizonyít a sikeres helm template, és mit nem?
5. Miben ad többet a szerveroldali dry-run a helyi renderelésnél?
6. Miért nem teljes alkalmazásteszt egy sikeres rollout?
7. Egy HTTP-kérés 200-at ad kiadás közben. Miért lehet ez kevés?
8. Mit nem állít vissza automatikusan a Helm rollback?
9. Mi hiányzik a GitOpshoz abból, hogy YAML fájlokat tárolunk Gitben?
10. Miért érdemes különválasztani a buildet és a promotiont?
11. Az Application egy nyers manifestmappára mutat. Hat rá egy másik mappában lévő 
chart values fájlja?
12. Miért félrevezető Argo CD-s Helm-alkalmazásnál rögtön helm history parancsot 
keresni?
13. Lehet egy alkalmazás Synced és mégis hibás?
14. Mit jelenthet az OutOfSync és Healthy állapot együtt?
15. Miben különbözik a self-heal és a prune?
16. Miért okozhat konfliktust egy HPA és a Gitben rögzített példányszám?
17. Miért nem bizonyítja egy verziószámos tag az image változtathatatlanságát?
18. Mi marad hátra egy sikeres kézi vészjavítás után?
19. Milyen különbség van az AppProject és az application controller szerepe között?
20. Milyen bizonyítékot kérnél egy AI által javasolt javításhoz?
Magyarázott válaszok – Helm és kiadás
1. A chart a sablonokat és kapcsolódó csomagmetaadatokat tartalmazza. A values a 
renderelés egyik bemenete. A manifest már a konkrét Kubernetes-deklaráció. Egyik sem 
azonos a futó állapot teljes leírásával.
Helm • GitOps • Argo CD • Reconciliation 25

### Jegyzet – 26. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
2. A chart csomagolása és az alkalmazás kódja egymástól függetlenül változhat. Lehet új chart
ugyanazzal az image-dzsel, például egy erőforrás-beállítás javítása miatt. Az appVersion 
metaadat sem írja át automatikusan a Deployment image-mezőjét.
3. A felülírási sorrend számít: több -f használatakor a később megadott értékfájl elsőbbséget 
kap az ütköző értéknél. Az egyéb felülírásokat is számításba kell venni. Ezért az ellenőrzésben
ugyanazt a teljes bemenetkészletet használjuk, mint a kiadásnál.
4. A megadott bemenetekből sikerült manifestet előállítani. Ettől az API még elutasíthatja, a 
Pod nem biztos, hogy elindul, és a felhasználói művelet is lehet hibás. A renderelés szükséges 
ellenőrzés, de korlátozott bizonyíték.
5. A cél API szerverének ellenőrzéseit és a támogatott dry-run admission folyamatot is 
bevonja, az objektum tartós létrehozása nélkül. Nem futtat teljes workloadot, és nem 
garantálja egy későbbi alkalmazás sikerét megváltozott körülmények között.
6. A rollout a Deployment állapotának és a példányok készenlétének feltételeit vizsgálja. A 
teljes üzleti folyamat helyessége ennél tágabb. Külön próba kell például egy valódi kérés 
tartalmára és a várt verzióra.
7. A választ adhatja a régi, még kiszolgáló példány is. Ráadásul a 200-as státusz nem bizonyít 
minden tartalmi feltételt. A válasz jelentését, a kiszolgáló verziót és a rollout állapotát együtt 
értékeljük.
8. Nem fordít vissza automatikusan adatbázis-migrációt, külső mellékhatást vagy elveszett 
adatot. A release történetéhez tartozó Kubernetes-erőforrások visszaállítása és az 
alkalmazásállapot helyreállítása külön probléma.
Magyarázott válaszok – GitOps és ellenőrzés
9. Szükség van a kívánt állapot automatikus lekérésére és a folyamatos egyeztetésre is, a 
deklaratív és verziózott működés mellett. A puszta fájltárolás nem mondja meg, ki és hogyan 
tartja fenn az állapotot.
10. Így az ellenőrzött artifactot visszük tovább, nem egy új build eredményét tekintjük 
automatikusan azonosnak. A környezeti konfiguráció külön változhat, de az eltérések 
azonosíthatók és felülvizsgálhatók maradnak.
11. Nem automatikusan. Az Application tényleges forrásútvonala és feldolgozási módja 
határozza meg a bemenetet. A repositoryban való puszta jelenlét nem kapcsol össze egy 
chartot egy nyers manifestkönyvtárral.
12. Argo CD a Helm chartot renderelésre használja, az életciklust maga kezeli. Emiatt nem 
feltétlenül létezik az alkalmazáshoz hagyományos Helm release-történet. A vizsgálatot a 
tényleges tulajdonosi modellhez igazítjuk.
13. Igen. A kívánt deklaráció alkalmazva lehet úgy is, hogy az image nem tölthető le vagy a 
readiness nem teljesül. Először Progressing is látszódhat, később Degraded; a státuszt időben 
és erőforrásonként is értelmezzük.
Helm • GitOps • Argo CD • Reconciliation 26

### Jegyzet – 27. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
14. A futó erőforrások megfelelő állapotban lehetnek, miközben eltérnek az elvárt 
deklarációtól. Ez lehet még ki nem adott változás vagy drift. A működőképesség nem szünteti 
meg a forrás és az élő állapot eltérését.
15. A self-heal a klaszteroldali változások visszaigazítását támogatja; a prune a kívánt 
állapotból eltávolított kezelt erőforrások törléséről szól. A két képesség külön hatással és 
külön kockázattal jár.
16. Mindkettő ugyanazt a mezőt próbálhatja saját szabálya szerint alakítani. A helyes 
megoldás a mező gazdájának tisztázása és ehhez illeszkedő konfiguráció, nem minden eltérés 
elrejtése.
17. A tag mögötti tartalom a registry engedélyei és szabályai szerint változhat. A digest 
konkrét tartalmat azonosít. Az artifact eredetét és ellenőrzéseit ettől még külön kell 
bizonyítani.
18. A javítást rendezni kell a kívánt állapot forrásában, az esetleges ideiglenes felügyeleti 
kivételt le kell zárni, majd újra ellenőrizni kell a működést. Különben a következő 
reconciliation visszahozhatja a hibát.
19. Az AppProject engedélyezési és szervezési keretet ad. Az application controller végzi az 
alkalmazások állapotának egyeztetését. A szabályleírás és a végrehajtó komponens eltérő 
fogalom.
20. Kérem az okot alátámasztó megfigyelést, a minimális diffet, az eredeti hibapróba 
ismétlését és az eredmények azonosítható környezetét. Külön legyen látható, mi futott le 
ténylegesen, és mi maradt feltételezés vagy további feladat.
Helm • GitOps • Argo CD • Reconciliation 27

### Jegyzet – 28. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
24. Fogalomtár és további olvasnivaló
Fogalomtár
Fogalom Rövid magyarázat
Chart Helm-csomag sablonokkal, alapértékekkel és metaadatokkal.
Values A chart renderelését paraméterező értékek.
Renderelés Konkrét deklaráció előállítása sablonokból és bemenetekből.
Manifest Egy vagy több Kubernetes-erőforrás deklarációja.
Release Önálló Helm által kezelt, névvel és történettel rendelkező telepítés.
Revízió Egy forrás vagy kezelt történet azonosítható állapota; jelentése eszközfüggő.
Rollout A workload új verziójára vagy konfigurációjára történő átállás.
Readiness Annak jelzése, hogy a konténer készen áll-e a kérések kiszolgálására.
Rollback Visszatérés egy korábbi kezelt állapothoz, meghatározott hatókörben.
Reconciliation Az elvárt és megfigyelt állapot ismételt összevetése és közelítése.
Drift Eltérés a kívánt és az élő állapot között.
Application Argo CD-erőforrás, amely összeköti a forrást a telepítési céllal.
AppProject Argo CD-s alkalmazásokhoz tartozó szervezési és engedélyezési keret.
Sync A kívánt és élő állapot egyezéséhez, illetve szinkronizálásához tartozó fogalom.
Health Erőforrások állapotának értékelése meghatározott szabályok alapján.
Self-heal A klaszteroldali eltérések automatikus visszaigazításának képessége.
Prune A kívánt állapotból kikerült kezelt erőforrások eltávolítása.
Promotion Meglévő artifact jóváhagyott továbbvitele másik környezetbe.
Digest Tartalomhoz kötött artifactazonosító.
RBAC Szerepkörök alapján meghatározott hozzáférés-szabályozás.
Elsődleges források
Az alábbi hivatalos dokumentációk a fogalmak elmélyítését és a parancsok verzióhoz igazított
ellenőrzését segítik. A jegyzet nem rögzít egyetlen telepített Helm-, Kubernetes- vagy Argo CD-
verziót. Gyakorlati használat előtt a helyi verzióhoz tartozó leírást és a parancs --help 
kimenetét is ellenőrizd. A források áttekintésének dátuma: 2026. szeptember 23.
[1] Helm – Charts: a chart csomagszerkezete és metaadatai.
[2] Helm – Values Files: alapértékek és felülírások.
Helm • GitOps • Argo CD • Reconciliation 28

### Jegyzet – 29. oldal

FELHŐ ÉS DEVOPS ALAPOK 08 / HALLGATÓI JEGYZET
[3] Helm – helm template: helyi renderelés és paraméterek.
[4] Kubernetes – API Concepts: szerveroldali dry-run és API-viselkedés.
[5] Helm – helm upgrade: frissítés, telepítés és várakozási lehetőségek.
[6] Kubernetes – Deployments: rollout, állapotok és visszaállítás.
[7] Helm – helm rollback: release-revízió visszaállítása.
[8] OpenGitOps – Principles: a GitOps négy alapelve.
[9] Argo CD – Automation from CI Pipelines: CI és GitOps együttműködése.
[10] Argo CD – Architectural Overview: komponensek és felelősségek.
[11] Argo CD – Application Specification: forrás, cél és konfiguráció.
[12] Argo CD – Helm: Helm-renderelés Argo CD életciklus-kezeléssel.
[13] Argo CD – Resource Health: health-értékelés és testreszabás.
[14] Argo CD – Core Concepts: Application, sync és kapcsolódó fogalmak.
[15] Argo CD – Automated Sync Policy: automatikus sync, self-heal, prune és korlátok.
[16] Argo CD – Diff Customization: összehasonlítási kivételek.
[17] Kubernetes – Images: image-hivatkozások, tagek és digestek.
[18] Argo CD – Projects: forrás- és célkorlátozások.
[19] Argo CD – Secret Management: titokkezelési megközelítések.
[20] Kubernetes – Debug Applications: állapotok, események és naplók vizsgálata.
[21] Git – git revert: változtatások visszafordítása új commitokkal.
Helm • GitOps • Argo CD • Reconciliation 29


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


