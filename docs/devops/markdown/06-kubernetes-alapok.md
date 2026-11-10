# 6. gyakorlat – Kubernetes alapok

> Ez a fájl az adott gyakorlat jegyzetének és prezentációjának összevont, géppel olvasható változata. A teljes tananyag közvetlenül ebből a Markdown-fájlból olvasható; az eredeti PDF-ek a `..` könyvtárban maradnak hivatkozási alapként.

## Források

- Jegyzet: [`6. gyakorlat - Kubernetes alapok - jegyzet.pdf`](../6. gyakorlat - Kubernetes alapok - jegyzet.pdf)
- Prezentáció: [`6. gyakorlat - Kubernetes alapok - prezentáció.pdf`](../6. gyakorlat - Kubernetes alapok - prezentáció.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet – 1. oldal

FELHŐ ÉS DEVOPS ALAPOK
06 / SYLLABUS
Kívánt állapot.
Értelmezett működés.
Bizonyított javítás.
Kubernetes — a csomagtól a fenntartott szolgáltatásig
A Kubernetes működési modellje és gyakorlati eszköztára: kívánt állapot, 
példánykezelés, szolgáltatási útvonal, konfiguráció, készenlét és ellenőrzött 
kiadás. Részletes magyarázatok, értelmezett parancsok és önellenőrző kérdések 
segítik az önálló tanulást.
Kívánt állapot  › Megfigyelés  › Javítás
Pontos célpont • Megfigyelt állapot • Ellenőrzött változtatás
Részletes hallgatói olvasmány
A 6. gyakorlat 28 diás, v2 elméleti prezentációjához
2026. őszi félév • 2. szövegváltozat • 2026. szeptember 23.
2026 ŐSZ  •  6. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ

### Jegyzet – 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
06. gyakorlat – Kubernetes-alapok
A kívánt állapottól a bizonyított működésig
Egy konténer sikeres elindítása fontos eredmény. A tartós szolgáltatáshoz azonban azt is meg 
kell oldani, hogy legyen elegendő működő példány, a kliens elérje őket, a hibás példány ne 
kapjon új forgalmat, és a verziócsere követhető legyen. Ezek egymással összefüggő, mégis 
külön ellenőrzendő feladatok.
A Kubernetes a futó rendszert deklarált objektumok és folyamatos vezérlés segítségével 
szervezi. Nem tudja magától, mit jelent az alkalmazás helyes működése. Nekünk kell 
megfelelő állításokat megfogalmazni, megfigyeléseket választani és a változtatások 
eredményét ellenőrizni.
Ez a jegyzet a 6. gyakorlat 28 diás elméleti prezentációjának részletes, önállóan olvasható 
párja. Általános példákat használ. A parancsok megértéséhez nem kell egy konkrét órai 
rendszer fájljait ismerni.
Leírás  Megfigyelés  Behatárolás  Javítás  Új bizonyíték A sikeres műveletet és a működő → → → →
szolgáltatást külön állításként kezeljük.
Olvasási útvonal
Prezentáció A jegyzet kapcsolódó fejezetei
1–6. dia: cél, módszer, vezérlés, 
eszköztár 1–4. fejezet
7–11. dia: célpont, objektumok, 
manifest, image 5–9. fejezet
12–14. dia: Service, portok, 
kliensútvonal 10–12. fejezet
15–20. dia: konfiguráció és 
futási feltételek 13–17. fejezet
21–23. dia: diagnózis és 
példánypótlás 18–19. fejezet
24–28. dia: kiadás, helyreállítás, 
AI 20–22. fejezet
A 23. fejezetben előbb önállóan válaszolj a kérdésekre, majd olvasd el a válaszvázlatot. A 24. 
fejezet fogalomtárat és hivatalos forrásokat ad.
Pod • Service • Readiness • Rollout 2

### Jegyzet – 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
1. Miért nem elég elindítani egy konténert?
A konténer egy alkalmazás futtatható környezetét csomagolja össze. Az image megmondja, 
milyen fájlokból és beállításokból indulhat a futás; a konténer ennek egy konkrét futási 
példánya. Ha a folyamat elindult, még nem tudjuk, hogy tartósan használható szolgáltatást 
kaptunk-e.
Tegyük fel, hogy két példányt szeretnénk működtetni. Az egyik megszűnik. Valakinek észre 
kell vennie a hiányt, pótolnia kell a példányt, és biztosítania kell, hogy a kliens használható 
célponthoz jusson. Kiadásváltáskor azt is el kell dönteni, mikor állhat le egy régi példány, és 
hogyan derül ki, hogy az új már fogadhat forgalmat. Ezek már a futások szervezésének 
kérdései.
Az orkesztráció a futó egységek elhelyezését, életciklusát és együttműködését kezeli. A 
Kubernetes ezt egy kívánt állapotot leíró API és az állapotot követő vezérlők köré szervezi. A 
rendelkezésre álló kapacitás, a hálózat és az alkalmazás viselkedése továbbra is 
meghatározza, mi valósulhat meg.
Compose vagy Kubernetes?
A Compose jól használható összetartozó konténeres szolgáltatások leírására és kezelésére. 
Tud újraindítási szabályokat és több szolgáltatást kezelni; ezért félrevezető úgy 
megkülönböztetni a két eszközt, hogy csak az egyik képes több konténert futtatni.
A Kubernetes egységes objektummodellt kínál többek között példánykezelésre, 
szolgáltatáselérésre és kiadáscserére. Ezzel együtt több fogalmat, infrastruktúrát és 
üzemeltetési felelősséget hoz. A döntéshez a rendelkezésre állási igényt, a kiadások 
gyakoriságát, a csapat tudását és a fenntartás költségét is mérlegeljük.
Egy helyi, egyetlen node-ból álló klaszter alkalmas a működési modell megismerésére. Nem 
bizonyít több gépre kiterjedő hibatűrést. Attól, hogy három Pod látható benne, még 
mindhárom ugyanattól az egy géptől függhet.
Az eszközválasztást a fenntartandó működés indokolja. Előbb a követelményt nevezzük meg, és 
csak utána válasszunk infrastruktúrát.
Pod • Service • Readiness • Rollout 3

### Jegyzet – 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
2. A módszer: állításból ellenőrizhető 
eredmény
A „nem működik” hasznos jelzés, de túl tág a javításhoz. Pontosítsuk, hogy melyik kliens 
milyen címre, milyen művelettel és milyen várt eredménnyel próbálkozott. A „kérés nem 
kapott HTTP-választ” más tünet, mint a „HTTP 503 választ kaptunk”. Az utóbbi azt is 
bizonyítja, hogy valamilyen válaszoló komponensig eljutott a kérés.
Öt egymásra épülő lépés
Leírás. Fogalmazzuk meg az elvárást. Például legyen két kész példány, és a megnevezett 
kliens a szolgáltatási címen az elvárt tartalmat kapja vissza. Az elvárás tartalmazza a 
nézőpontot és a megfigyelhető eredményt.
Megfigyelés. Rögzítsük az aktuális állapotot: objektumok, feltételek, események, log és 
kliensválasz. Egyetlen sikerjelzés nem helyettesíti az összes többit. A Pod készenléte például 
nem bizonyítja a Service célportjának helyességét.
Behatárolás. Állítsunk fel kevés, ellenőrizhető hipotézist. Ha a közvetlen Pod-kérés sikeres, 
ugyanabból a kliensből a Service-kérés viszont nem, akkor érdemes a szolgáltatási útvonal 
különbségeit vizsgálni. Ez még nem nevezi meg automatikusan a hibás mezőt.
Minimális javítás. A bizonyított okhoz tartozó legkisebb értelmes változtatást végezzük el. 
Ha egyszerre cserélünk image-et, portot és probe-ot, nehezebb lesz megmondani, melyik 
változás számított.
Új bizonyíték. Ismételjük meg az eredeti próbát azonos nézőpontból, és ellenőrizzünk egy 
kapcsolódó, korábban működő viselkedést is. A szerkesztett YAML önmagában csak a javítás 
szándékát mutatja.
A jó bizonyíték visszakövethető
Jegyezzük fel az időpontot, a contextet, a namespace-t és az érintett objektumot. Pod-cserénél 
az UID is fontos: ha időközben másik példányt vizsgálunk, két eltérő futást hasonlíthatunk 
össze észrevétlenül.
A megfigyelésnek nem kell hatalmas naplócsomagnak lennie. Egy rövid parancskimenet és a 
hozzá tartozó pontos mondat gyakran többet ér. Például: „Az új UID-jú Pod kész lett, majd 
ugyanabból a kliensből ismét sikerült a Service-kérés.” Ez megnevezi a változást és a 
működési eredményt is.
Pod • Service • Readiness • Rollout 4

### Jegyzet – 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
3. Kívánt állapot, megfigyelt állapot és 
vezérlés
A Kubernetes objektumai géppel feldolgozható leírások. Sok objektumnál a spec a kívánt 
állapotot, a status a rendszer által jelentett megfigyelést tartalmazza. A két rész nem 
feltétlenül egyezik egy adott pillanatban. A kívánt példányszám lehet három, miközben csak 
két példány áll készen.
A vezérlő ismétlődően megfigyeli a rá tartozó objektumokat, összehasonlítja az elvárást a 
valósággal, majd intézkedik. Ezt az egyeztető folyamatot reconciliationnek nevezzük. Nem 
egyszer lefutó telepítő, hanem folyamatos szabályozás.
A sikeres API-kérés azt jelzi, hogy a rendszer elfogadta a műveletet. A létrejövő futás késhet 
vagy meghiúsulhat. Nincs megfelelő node, nem érhető el az image, hiányzik a konfiguráció, 
vagy a program nem lesz kész: mindegyik más ponton akadályozza a megvalósulást.
A klaszter szereplői
Szereplő Fő felelősség
API server Az objektumokra irányuló kérések közös API-belépési pontja.
etcd A klaszter állapotadatainak tárolása.
Scheduler Megfelelő node választása az ütemezendő Podnak.
Vezérlők A rájuk bízott kívánt és megfigyelt állapot egyeztetése.
Kubelet A node-ra kiosztott Podok futásának felügyelete.
Konténerfuttató Konténerek végrehajtása a node-on.
A scheduler nem közvetlenül indítja el a folyamatot. A node-on a kubelet a konténerfuttatóval
együttműködve gondoskodik a végrehajtásról. A kubectl pedig kívülről használható kliens: az 
API-val kommunikál, nem egy távoli Docker-parancs álcázott változata.
A vezérlés és az alkalmazás hálózati adatútja külön felelősség. A Podok hálózati elérését és a 
szolgáltatási forgalmat a klaszter hálózati megoldásai biztosítják. A szerepek megértéséhez 
nem kell elsőre minden komponenst telepíteni, de tudni kell, melyik rétegtől várunk 
bizonyítékot.
A vezérlő nem javítja ki a követelményünket. Ha rossz image-et vagy rossz példányszámot írunk 
le, azt is következetesen próbálja fenntartani.
Pod • Service • Readiness • Rollout 5

### Jegyzet – 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
4. Az eszköztár: melyik eszköztől mit várunk?
A parancsok könnyebben megjegyezhetők, ha a szerepükhöz kötjük őket. A Docker, a kind és 
a kubectl egymás mellett is jelen lehet ugyanazon a gépen, de nem ugyanazt a feladatot 
végzik.
Eszköz vagy formátum Mire használjuk? Mit nem bizonyít önmagában?
Docker Image építése, helyi konténerek kezelése. Az image minden klaszternode-on elérhető.
kind Helyi Kubernetes-klaszter konténeres node-okkal. Több fizikai gép hibatűrése.
kubectl Kubernetes API-objektumok lekérdezése és módosítása. Az alkalmazás helyes üzleti válasza.
YAML A kívánt objektumok strukturált leírása. A leírt állapot már létrejött.
curl HTTP-kérés és válasz vizsgálata. Másik kliens vagy másik útvonal is működik.
Git A leírt konfiguráció változásainak követése. Az élő rendszer pontosan ezt használja.
A kind használatakor a node maga is egy helyi konténeres környezet. Ettől a node-on futó 
alkalmazás nem válik a hoston indított egyszerű Compose-szolgáltatássá. A Kubernetes 
objektummodellje és a node saját konténerfuttatója továbbra is része a működésnek.
A parancspéldák olvasása
A jegyzet parancsai szemléltető részletek, nem egyetlen, előkészítés nélkül végrehajtható 
telepítési szkript. A $CTX az ellenőrzött contextet, a $NS a kiválasztott namespace-t jelöli. A 
$POD, $CONTAINER, $APP és $SVC egy már létező Pod, konténer, Deployment és Service nevét 
tartalmazza. A $CLUSTER a kind-klaszter neve. A változókat a saját, előzetesen listázott 
célpontok alapján kell beállítani.
Az app.yaml meglévő manifestfájlt, az app:local előzetesen felépített helyi image-et jelent. A 
kódrészleteknél külön jelezzük, ha csak egy nagyobb YAML részletét látjuk. A helyettesítő 
neveket ne tekintsük a klaszterben biztosan létező objektumoknak.
A get, describe és logs megfigyelésre szolgál. Az apply, scale, set image és rollout undo 
állapotot változtat. Az exec egy futó konténerben hajt végre parancsot, ezért a hatása az 
átadott parancstól függ. Ezt a különbséget AI-agent használatakor is tartsuk meg.
Pod • Service • Readiness • Rollout 6

### Jegyzet – 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
5. Célpontválasztás: kubeconfig, context, 
namespace
Mielőtt egy parancs helyességéről beszélünk, tudnunk kell, melyik rendszerre vonatkozik. 
Ugyanaz a hibátlan kubectl-parancs teljesen más klasztert érinthet, ha más context az 
aktuális.
A kubeconfig a klasztereléréshez és hitelesítéshez tartozó konfiguráció. Több klaszter- és 
felhasználóbejegyzést is tartalmazhat. A context ezek egy kiválasztott kapcsolatát, valamint 
opcionálisan az alapértelmezett namespace-t nevezi meg. A context tehát nem azonos sem 
egy namespace-szel, sem egy önálló klaszterrel.
TERMINÁL · BASH
kubectl config get-contexts
kubectl config current-context
kubectl --context "$CTX" -n "$NS" get pods
Az első két parancs segít a helyi célválasztás áttekintésében. A harmadik explicit megadja a 
contextet és a névteret. A -n rövidítés a --namespace megfelelője. A névtér kihagyása nem 
„minden namespace” jelentésű: az aktuális context alapértelmezése vagy a default névtér 
érvényesülhet.
Mire való a namespace?
A namespace a névtérhez kötött erőforrásokat rendezi. Két külön namespace-ben lehet 
azonos nevű Service. Egy névtéren belül viszont a megfelelő erőforrástípushoz tartozó 
névnek egyedinek kell lennie. Nem minden objektum névtérhez kötött: például a Node 
klaszterszintű.
A namespace önmagában nem hálózati biztonsági határ. Azt, hogy ki milyen API-műveletet 
végezhet, többek között RBAC-szabályok határozzák meg. A Podok közötti megengedett 
hálózati kapcsolatokat megfelelően támogatott NetworkPolicy szabályozhatja. A fogalmakat 
ne helyettesítsük egymással.
Egy hosszabb diagnózis elején rögzítsük a contextet és a namespace-t a megfigyelés mellé. Így 
később megállapítható, hogy a javítás előtti és utáni kimenet ugyanarról a rendszerről 
származik-e. A teljes kubeconfigot ne másoljuk jelentésbe: tartalmazhat hitelesítési adatot 
vagy azokhoz vezető hivatkozást.
A célpont ellenőrzése a helyes művelet része. A parancs szintaxisa nem mondja meg, hogy a 
megfelelő rendszert választottuk-e ki.
Pod • Service • Readiness • Rollout 7

### Jegyzet – 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
6. Pod: cserélhető futási egység
A Pod a Kubernetes együtt kezelt futási egysége. Egy vagy több szorosan együttműködő 
konténert foghat össze. A konténerek közös hálózati nézetet, IP-címet és portteret használnak;
megosztott kötethez akkor férnek hozzá, ha azt megfelelően csatoltuk hozzájuk.
Nem minden együttműködő szolgáltatást célszerű ugyanabba a Podba tenni. A Podon belüli 
konténerek elhelyezése és életciklusa összekapcsolódik. Egy webalkalmazás és egy önálló 
adatbázis például eltérő skálázási és adatmegőrzési igényű lehet. Az „egy rendszerhez 
tartozik” gyengébb kapcsolat annál, mint ami a közös Podot indokolja.
Újraindult a konténer, vagy új Pod készült?
A Podnak neve és UID-ja van. Az UID az objektum identitását jelöli. Ha a Pod megszűnik, és 
később új példány jön létre, az új UID-t kap. A név vagy az IP hasonlósága önmagában nem 
bizonyítja, hogy ugyanazt az objektumot látjuk.
A konténer újraindulhat úgy, hogy a Pod objektuma megmarad. A konténer állapotához 
tartozó restartCount segíti az ilyen események felismerését. A számlálót és az UID-t együtt 
olvassuk: egy új Pod nulláról induló számlálója nem bizonyítja, hogy a korábbi példány 
hibamentes volt.
TERMINÁL · BASH
kubectl --context "$CTX" -n "$NS" get pod "$POD" -o yaml
kubectl --context "$CTX" -n "$NS" describe pod "$POD"
A YAML a teljes objektumot adja vissza, a describe áttekinthetőbb diagnosztikai nézet. Az UID
a metadata alatt, a konténerek állapotai a status.containerStatuses alatt kereshetők. Több 
konténernél mindegyiknek saját állapota lehet.
A Running a Pod életciklusának durva fázisa. Nem állítja, hogy minden konténer kész, a 
Service elérhető, vagy az üzleti válasz helyes. A kubectl get pods STATUS oszlopában 
megjelenő minden szöveg sem Pod-phase: például a CrashLoopBackOff részletesebb futási 
jelzés.
Egy magányos Pod megszűnése után nincs általános automatikus pótlási ígéret. Ehhez 
megfelelő vezérlő kell. Az adatmegőrzést is külön kell megtervezni: egy új futási példány nem 
jelenti automatikusan az elveszett helyi adatok visszatérését.
Pod • Service • Readiness • Rollout 8

### Jegyzet – 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
7. Deployment, ReplicaSet és példányszám
Egy hosszabban működő, hasonló példányokból álló alkalmazásnál általában nem magányos 
Podokat szeretnénk kézzel kezelni. A Deployment a Pod-sablont és a kiadáskezelést fogja 
össze. A hozzá tartozó ReplicaSet a rá bízott kívánt példányszám fenntartásában vesz részt. A
tényleges futási egységek a Podok.
Deployment  › ReplicaSet  › Pod
Tulajdonosi és vezérlési kapcsolat; nem a klienskérés hálózati útvonala.
A replicas: 2 azt jelenti, hogy két példányt szeretnénk. Nem azt, hogy már két kész 
példányunk van. A megfigyelt darabszámok és feltételek mutatják, hogyan halad a 
megvalósulás.
Címkék és szelektorok
A label kulcs–érték formájú címke, például app: web. A selector egy illesztési feltétel. A 
Deployment szelektorának illeszkednie kell a Pod-sablon címkéire. A név és a címke külön 
mező: az azonos név nem helyettesíti a megfelelő címkézést.
A következő YAML egy Deployment spec részletét szemlélteti; nem teljes telepíthető manifest, 
a konténerleírás például hiányzik belőle:
YAML · KONFIGURÁCIÓ
replicas: 2
selector:
  matchLabels:
    app: web
template:
  metadata:
    labels:
      app: web
A selector.matchLabels és a template.metadata.labels egyezése lényeges. Az egyszerű 
példában a címke közös a példányok között, mert ugyanazon alkalmazás replikáit jelöli. Több 
egymást átfedő vezérlő szelektorait kerülni kell: a tulajdonosi felelősség legyen egyértelmű.
TERMINÁL · BASH
kubectl --context "$CTX" -n "$NS" get deployments,replicasets,pods
Ez az áttekintés megmutatja a szereplőket. A konkrét kapcsolat a metadata.ownerReferences 
mezőkkel is követhető. Kiadáscsere során több ReplicaSet is létezhet: régi és új Pod-sablonhoz 
tartozók. A régi ReplicaSet jelenléte nem feltétlenül hiba, a revíziótörténet része lehet.
A Service nem része ennek a tulajdonosi láncnak. Saját szelektorával választ hálózati 
célpontokat. A példányfenntartás és a forgalomirányítás külön kérdés, ezért külön is kell 
ellenőrizni őket.
Pod • Service • Readiness • Rollout 9

### Jegyzet – 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
8. Manifest, diff és apply: a változtatás három
nézete
A manifest a Kubernetes-objektum leírása. Az apiVersion és kind megnevezi az API-verziót és 
az objektumtípust, a metadata a névhez, névtérhez és címkékhez hasonló adatokat 
tartalmazza. A futtatandó munkaterheléseknél a spec fogalmazza meg a kívánt állapotot.
A YAML olvasható formátum, de érzékeny a szerkezetre. Egy mező helye jelentést hordoz: a 
Deployment saját címkéje és a létrejövő Pod sablonjának címkéje például nem ugyanott van. 
A szöveges hasonlóság nem helyettesíti a mezők hatókörének megértését.
Előbb nézzük meg, mit változtatunk
TERMINÁL · BASH
kubectl --context "$CTX" -n "$NS" diff -f app.yaml
kubectl --context "$CTX" -n "$NS" apply -f app.yaml
Az app.yaml itt már elkészített manifest. A diff az élő állapothoz képesti várható különbséget 
mutatja, ezért klaszterelérést és megfelelő jogosultságot igényel. Kilépési kódja saját 
szerződést követ: a 0 nem talált eltérést, az 1 eltérést jelent, a nagyobb érték hibát jelezhet. 
Automatizáláskor ezért nem minden nem nulla eredményt kell ugyanúgy értelmezni.
Az apply létrehozza vagy frissíti a leírt objektumokat. A „configured” vagy „created” 
visszajelzés az API-művelet eredménye. Utána még figyelnünk kell a megvalósuló futást. A 
hibás konfiguráció nem feltétlenül YAML-szintaktikai hiba: egy létező mezőbe írt rossz port is 
lehet formailag szabályos.
A forrás és a megfigyelés szerepe
A verziókezelt manifest megmutatja, mit szeretnénk fenntartani. Az API-ból lekért objektum 
megmutatja az élő konfigurációt és állapotot. A kettő összehasonlítása segít felismerni az 
eltérést, de a működési állítást végül a megfelelő klienspróba egészíti ki.
Az API-ból visszakapott teljes YAML-t ne tekintsük automatikusan jó forrásfájlnak. 
Tartalmazhat szerver által kezelt mezőket, állapotadatot és futásspecifikus azonosítókat. A 
deklaráció legyen áttekinthető, szándékos leírás; a megfigyelési adatot pedig bizonyítékként 
őrizzük meg.
A diff a tervezett eltérést, az apply a módosítás elfogadását, a működési próba az alkalmazás 
megfigyelt viselkedését mutatja.
Pod • Service • Readiness • Rollout 10

### Jegyzet – 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
9. Az image útja a buildtől a node-ig
A helyben elkészült image nem válik automatikusan minden futtatókörnyezet számára 
elérhetővé. A host Docker image-tára és egy kind node konténerfuttatójának image-tára 
különböző. Ha ezt összekeverjük, olyan readiness-hibát kereshetünk, amely előtt a konténer 
még el sem indult.
Két gyakori út létezik. Az image elérhető egy registryben, ahonnan a node le tudja tölteni. 
Helyi tanulási környezetben közvetlenül is betölthetjük a már elkészített image-et a kind-
klaszterbe:
TERMINÁL · BASH
kind load docker-image app:local --name "$CLUSTER"
Az app:local helyben létező image, a $CLUSTER a kiválasztott kind-klaszter neve. A parancs 
nem buildel új image-et, és nem publikálja azt egy külső registrybe. A manifest image-
nevének egyeznie kell az elérhető névvel.
A pull policy nem egészségellenőrzés
Beállítás Alapvető jelentés
IfNotPresent Hiányzó image esetén letöltést kér.
Always Indításkor registryfeloldást végez; meglévő rétegeket újrahasználhat.
Never Nem próbál letölteni; helyi image szükséges.
Az Always nem azt jelenti, hogy minden bájtot minden alkalommal újra le kell tölteni. A Never 
pedig nem általános biztonsági ajánlás: helyi környezetben tudatos választás lehet, de 
betöltött image nélkül indítási hibához vezet.
Az ErrImagePull vagy ImagePullBackOff esetén előbb az image-nevet, a registry elérhetőségét, 
a hitelesítést és a policy-t nézzük meg. A pontos okot események és részletes állapot jelzi. Egy 
alkalmazásprobe átírása nem tesz elérhetővé egy hiányzó image-et.
A tag követhető név, amely később más tartalomra mutathat. A digest konkrét image-tartalom
azonosítását segíti. Kiadáskövetésnél ezért különítsük el a manifestben leírt nevet és a node 
által ténylegesen futtatott image-azonosítót. A betöltés, elindulás és helyes működés három 
külön ellenőrzési pont.
Pod • Service • Readiness • Rollout 11

### Jegyzet – 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
10. Service, címkék és EndpointSlice
A Pod cserélhető, a kliensnek mégis követhető elérés kell. A Service szolgáltatási absztrakciót 
ad a változó célpontok elé. A gyakori, selectoros használatban címkék alapján választ 
Podokat; ezek pillanatnyi címei és állapotai EndpointSlice objektumokban jelennek meg.
A Service nem attól találja meg a Podot, hogy azonos a neve a Deploymentével. A selector és a 
Pod címkéinek egyezése számít. Például az app: web selector az ilyen címkével rendelkező 
Podokat keresi ugyanabban a namespace-ben.
Az illeszkedés és a készenlét külön kérdés
Egy Pod illeszkedhet a selectorra, miközben nem Ready. Ilyenkor a cím szerepelhet az 
EndpointSlice-ban, de a hozzá tartozó készségi feltétel eltérő. Nem helyes azt mondani, hogy a
readiness-hibás Pod „elveszti a címkéjét”. A kiválasztás és a forgalom szempontjából vett 
használhatóság külön réteg.
TERMINÁL · BASH
kubectl --context "$CTX" -n "$NS" get service "$SVC" -o yaml
kubectl --context "$CTX" -n "$NS" get pods --show-labels
kubectl --context "$CTX" -n "$NS" get endpointslices \
  -l "kubernetes.io/service-name=$SVC" -o yaml
Az első parancs a Service selectorát és portjait teszi láthatóvá. A második a Podok tényleges 
címkéit mutatja. A harmadik a megnevezett szolgáltatáshoz tartozó célpontokat kéri le. A cím,
port és conditions.ready együtt értelmezendő.
Alapesetben a nem kész célpontot nem használjuk normál Service-forgalomra. A 
publishNotReadyAddresses és a lezárás alatt álló célpontok kezelése külön eseteket hozhat, 
ezért a tényleges beállítást is ellenőrizzük. Az alapmodell a kész célpontokhoz irányított új 
forgalom; ebből ne vezessünk le minden meglévő kapcsolatra és minden speciális 
konfigurációra érvényes azonnali megszakítást.
Mit jelent a ClusterIP?
A ClusterIP típus alapvetően klaszteren belüli elérést ad. Nem automatikus internetes 
publikálás, és nem önmagában HTTP reverse proxy. Külső eléréshez a környezethez 
illeszkedő további megoldás kell, például megfelelő LoadBalancer vagy HTTP-útválasztási 
infrastruktúra.
A Service létrejötte csak egy konfigurációs tény. Üres célpontlista, rossz célport, hálózati tiltás 
vagy hibás alkalmazásválasz mellett is létezhet. A tényleges működést a megfelelő kliensből 
küldött kérés igazolja.
Pod • Service • Readiness • Rollout 12

### Jegyzet – 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
11. Három portfogalom és egy tényleges 
listener
A hálózati hibák egy része abból ered, hogy több helyen ugyanazt a számot látjuk, ezért a 
mezők szerepét is azonosnak gondoljuk. A Service port, a targetPort és a konténer 
containerPort mezője eltérő jelentésű.
A port az a Service-port, amelyet a kliens megcéloz. A targetPort a kiválasztott Pod oldali 
célport. A containerPort a konténerleírásban deklarált port; önmagában nem indít listenert, 
nem írja át az alkalmazás konfigurációját és nem nyit portot a laptopon.
Általános Service-példa
A következő teljes Service-objektum olyan, ugyanabban a namespace-ben futó Podokat 
feltételez, amelyek app: web címkével rendelkeznek, és a Pod-IP-n elérhető 8080-as TCP-
porton figyelő alkalmazást futtatnak:
YAML · KONFIGURÁCIÓ
apiVersion: v1
kind: Service
metadata:
  name: web
spec:
  type: ClusterIP
  selector:
    app: web
  ports:
    - name: http
      port: 80
      targetPort: 8080
A kliens a szolgáltatás 80-as portját használja, a továbbítás célja a Pod 8080-as portja. A két 
szám különbözése szabályos. A targetPort név is lehet, ha a kiválasztott Podok 
portdeklarációja alapján az megfelelően feloldható.
A programnak ténylegesen a célporton és megfelelő hálózati címen kell figyelnie. Ha csak a 
Pod saját loopback címére köt, más Podból a Pod-IP-n nem feltétlenül érhető el. A YAML-ba 
beírt containerPort: 8080 nem változtatja meg ezt a viselkedést.
Miért lehet Ready Pod mellett hibás a Service?
A readiness más címet vagy portot vizsgálhat, mint a Service célportja. Ha a probe helyesen a 
működő alkalmazást ellenőrzi, a Pod kész lehet, miközben a Service elírt targetPort értéke 
rossz helyre irányít. Ilyenkor a folyamat újraindítása nem a bizonyított okot javítja.
A diagnózisban a Service-leírást, az EndpointSlice-portot és a tényleges alkalmazáslistenert 
hasonlítsuk össze. A javítást az eredeti Service-útvonalon ismételt klienspróbával zárjuk le.
Pod • Service • Readiness • Rollout 13

### Jegyzet – 14. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
12. A kliens nézőpontja része a bizonyítéknak
Az „elérhető” állítás mindig valahonnan való elérhetőséget jelent. Egy laptopról, egy belső 
kliens-Podból és egy másik namespace-ből indított kérés eltérő névfeloldást, hálózati 
útvonalat vagy jogosultsági szabályt érinthet.
A Service rövid neve jellemzően a kliens saját namespace-ében oldódik fel. Más névtérhez a 
service.namespace alak is használható a klaszteren belüli DNS-szabályok szerint. A teljes 
klaszterdomain konfigurációfüggő, ezért ne tekintsünk minden környezetben adottnak 
egyetlen végződést.
Két összehasonlítható útvonal
Egy hálózati hipotézishez hasznos lehet ugyanabból a belső kliensből a Service-címet és egy 
aktuális Pod-címet is megkérdezni. A következő parancsok meglévő kliens-Podot és abban 
telepített curlt feltételeznek. A $SERVICE_URL és $POD_URL teljes URL, a megfelelő porttal és 
útvonallal:
TERMINÁL · BASH
kubectl --context "$CTX" -n "$NS" exec "$CLIENT_POD" \
  -c "$CLIENT_CONTAINER" -- curl --connect-timeout 3 \
  --max-time 5 -i "$SERVICE_URL"
kubectl --context "$CTX" -n "$NS" exec "$CLIENT_POD" \
  -c "$CLIENT_CONTAINER" -- curl --connect-timeout 3 \
  --max-time 5 -i "$POD_URL"
A -- elválasztja a kubectl argumentumait a konténerben futtatandó parancstól. A -i a HTTP-
válasz fejléceit is megmutatja. A curl alapértelmezés szerint egy HTTP 404 vagy 503 válasz 
után is visszatérhet 0-val: a szállítás sikerességét és a HTTP-státuszt külön kell értelmezni. 
Automatizált próbánál állítsunk be kifejezett státusz- és tartalomelvárást.
Ha a Pod-kérés sikeres, a Service-kérés pedig nem, az alkalmazás teljes működésképtelensége 
kevésbé valószínű. Ettől még nem biztos, hogy a targetPort rossz: selector, DNS, hálózati 
szabály vagy más útvonalbeli eltérés is szóba jöhet.
Mit igazol a port-forward?
A kubectl port-forward helyi port és egy kiválasztott Pod között hoz létre alagutat. A 
service/... formával is Podhoz jutunk; nem a ClusterIP teljes adatútját járjuk be. A sikeres 
port-forward ezért nem zárja ki a Service-hibát.
A Pod-cím csak az aktuális példányhoz tartozó megfigyelés. Pod-csere után újra kérdezzük le; 
egy régi shell-változóban maradt IP nem friss szolgáltatásazonosító.
Pod • Service • Readiness • Rollout 14

### Jegyzet – 15. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
13. ConfigMap: az adatátadás módja számít
Az image-be épített program és a környezeti konfiguráció külön életciklusú. Ugyanazt a 
csomagot több környezetben más beállításokkal szeretnénk futtatni. A ConfigMap nem titkos 
konfigurációs adatokat adhat át a munkaterhelésnek.
A ConfigMap objektum módosítása és az alkalmazás viselkedésének módosulása azonban 
nem ugyanaz az esemény. A fogyasztás módja dönti el, hogyan és mikor jut el az új érték a 
programhoz.
Környezeti változó
A folyamat induláskor kapja meg a környezetét. Egy ConfigMapből származó környezeti érték
későbbi átírása nem módosítja a már futó folyamat környezetét. Ahhoz új futásra van 
szükség, hogy az új értéket így megkapja.
Az alábbi részlet egy konténer env mezője; nem teljes Pod-manifest:
YAML · KONFIGURÁCIÓ
env:
  - name: MESSAGE
    valueFrom:
      configMapKeyRef:
        name: app-settings
        key: message
A ConfigMapnek és a hivatkozott kulcsnak léteznie kell a megfelelő namespace-ben. A MESSAGE
a program által olvasott változónév, a message a ConfigMap kulcsa: a két név eltérhet. A 
hivatkozás nem jelenti azt, hogy a program biztosan fel is használja az átadott adatot.
Kötetként csatolt adat
Kötetként projekció esetén a ConfigMap változása késleltetve megjelenhet a fájlokban. A 
frissülés nem feltétlenül azonnali, és az alkalmazásnak az új adatot újra is kell olvasnia. Ha a 
program induláskor egyszer beolvasta és memóriában tartja, a fájl frissülése még nem 
változtatja meg a működést.
A subPath csatolás fontos kivétel: az így csatolt ConfigMap-adat nem kapja meg ezt az 
automatikus frissítést. A jegyzet alapelve ezért nem az, hogy „fájlként minden dinamikus”, 
hanem az, hogy a teljes adatút viselkedését vizsgáljuk.
A ConfigMap módosítása önmagában nem változtatja meg a Deployment Pod-sablonját, tehát 
nem indít automatikusan kiadáscserét. Tudatosan döntsünk új példányokról vagy támogatott 
alkalmazásbeli újraolvasásról. A változás ellenőrzése az új viselkedés megfigyelése, nem 
pusztán az objektum új értékének kiírása.
Pod • Service • Readiness • Rollout 15

### Jegyzet – 16. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
14. Secret: a titoknak hozzáférése és 
életciklusa van
A Secret érzékeny adatok átadására kijelölt Kubernetes-objektum. Ilyen adat lehet token vagy
jelszó. A külön objektumtípus hasznos, de önmagában nem teljes titokkezelési rendszer.
A Secret data mezőjében látható base64-alak kódolás, nem titkosítás. A kódolt érték 
visszaalakítható. Nem lesz biztonságos attól, hogy első látásra nem olvasható hétköznapi 
szövegként.
Több határon kell gondolkodni
Határ Ellenőrizendő kérdés
Tárolás Megfelelően védett-e az állapotadat és a mentése?
API-hozzáférés Ki olvashatja vagy módosíthatja a Secretet?
Munkaterhelés Melyik Pod és konténer kapja meg az adatot?
Alkalmazás Hogyan használja, frissíti és naplózza a titkot?
A klaszter tárolási titkosítása beállításfüggő; nem szabad pusztán a Secret típusából 
következtetni rá. A legkisebb jogosultság elvét az API-hozzáférésnél és a munkaterhelésnél is 
alkalmazzuk. Az a szereplő, aki tetszőleges Podot hozhat létre egy namespace-ben, közvetett 
úton is hozzáférhet az ottani titkokhoz. Ezért a jogosultságokat együtt kell értékelni.
Környezeti változó vagy csatolt fájl egyaránt lehet átadási mód. A frissülési korlátok itt is 
fontosak: a már futó folyamat környezete nem íródik át, a fájlos frissülés pedig 
alkalmazásbeli újraolvasást igényelhet.
A rotáció kétirányú próba
Rotációkor nem elég, hogy az új hitelesítő adat működik. Azt is igazolni kell, hogy a korábbi 
hozzáférés a tervezett átmenet lezárása után már nem használható. Ha az alkalmazás régi 
értéket tart memóriában, a Kubernetes-objektum átírása még nem bizonyít sikeres váltást.
A jelentésbe az eredmény kerüljön, ne a titokérték. A teljes Secret YAML, a kubeconfig, a 
token és a privát kulcs nem szükséges egy AI-val támogatott diagnózishoz. Maszkolt szerkezet,
hibaüzenet és szintetikus adat többnyire elegendő.
Pod • Service • Readiness • Rollout 16

### Jegyzet – 17. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
15. Requests és limits: erőforrásról szóló 
állítások
A konténer futásához CPU és memória kell. A Kubernetesben a requests az ütemezéshez 
figyelembe vett erőforrásigényt, a limits a használati korláthoz kapcsolódó beállítást jelenti. 
Nem két neve ugyanannak a mérésnek.
A scheduler a kért erőforrás alapján keresi a megfelelő node-ot. A request nem a program 
ténylegesen megmért fogyasztása. Ha a node-on van szabad kapacitás és más szabály nem 
tiltja, a konténer a requestnél többet is használhat. Ha az igény nem fér el, a Pod ütemezésre 
várhat akkor is, ha a gép pillanatnyi terhelése alacsonynak tűnik.
A CPU és a memória eltérően viselkedik
CPU-limitnél a futás visszafogása, throttling jelentkezhet. Az alkalmazás ettől lassabb lehet, 
időkorlátba ütközhet, és akár probe-hibákat is produkálhat. A folyamat létezése tehát nem 
zárja ki az erőforrás okozta teljesítménygondot.
Memóriahatárnál a kernel OOM-kill révén leállíthat folyamatot. Az OOMKilled jelzés ezért más 
értelmezést igényel, mint egy alkalmazás által kiírt hiba és szabályos kilépés. A 
memóriahasználatot, a limitet és a környezeti nyomást együtt vizsgáljuk. A korlát nem 
garantál barátságos, alkalmazásszintű hibaüzenetet.
Az 1000m egy CPU-egységnek felel meg; az m itt ezredrészt jelöl. A Mi mebibájt, a Gi gibibájt. A 
CPU- és memóriaegységek összekeverése nagyságrendi hibát okozhat, ezért a szám mellett az 
egység is a konfiguráció része.
Méretezés bizonyítékkal
Egy kis példaprogramhoz megadott szám nem általános ajánlás minden hasonló nyelven írt 
szolgáltatásra. A forgalom, az inicializálás, a függőségek és a feldolgozott adatok mérete is 
befolyásolja a szükségletet. Mérjük a jellemző és a csúcsterhelést, és hagyjunk indokolt 
tartalékot.
TERMINÁL · BASH
kubectl --context "$CTX" -n "$NS" top pods
A top metrikaszolgáltatást igényel, amely nem minden helyi klaszterben telepített. A „metrics 
not available” nem azonos azzal, hogy a Pod nem fogyaszt erőforrást. Ha nincs metrika, a 
hiányzó megfigyelési képességet nevezzük meg, ne találjunk ki számokat.
Pod • Service • Readiness • Rollout 17

### Jegyzet – 18. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
16. Security context: a folyamat jogosultsági 
határai
Az erőforráskorlát azt szabályozza, mennyi kapacitást használhat a program. A 
securityContext más kérdésre válaszol: milyen felhasználóként és milyen műveleti 
lehetőségekkel fusson. Egy alacsony memórialimit nem helyettesíti a megfelelő jogosultsági 
beállítást.
A következő példa egy Linux-konténer securityContext részlete. Megfelelő, nem root 
felhasználóval futtatható image-et és az alkalmazás számára szükséges írható kötetek külön 
kialakítását feltételezi:
YAML · KONFIGURÁCIÓ
securityContext:
  runAsNonRoot: true
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities:
    drop: ["ALL"]
  seccompProfile:
    type: RuntimeDefault
A runAsNonRoot megköveteli a nem rootként történő futást, de nem alakít át varázslatosan 
minden image-et. Az image felhasználójának és a fájljogosultságoknak is alkalmasnak kell 
lenniük erre. Az allowPrivilegeEscalation: false a jogosultságnövelés lehetőségeit 
korlátozza. A capabilities elhagyása a Linux speciális műveleti képességeit szűkíti.
Csak olvasható gyökér, tudatosan írható helyek
A readOnlyRootFilesystem: true a konténer gyökérfájlrendszerét csak olvashatóvá teszi. Ettől 
külön csatolt kötetek még lehetnek írhatók. Ha a program például ideiglenes fájlt vagy cache-t
ír, ezt megfelelő helyre és kötettel kell tervezni. A beállítás kikapcsolása előtt értsük meg, 
milyen írási igény okozta a hibát.
A RuntimeDefault seccomp profil a futtatókörnyezet alapértelmezett rendszerhívás-szűrését 
kéri. A konkrét környezet és az alkalmazás kompatibilitása számít; a másolt konfigurációt 
funkcionális próbával ellenőrizzük.
A security context nem azonos a Kubernetes API-jogosultsággal. Utóbbihoz a ServiceAccount 
és az RBAC is kapcsolódik. Ha az alkalmazásnak nincs szüksége API-hozzáférésre, a 
ServiceAccount-token automatikus csatolásának elhagyása is indokolt lehet. Ez Pod-szintű 
beállítás, nem a fenti securityContext mezője.
A korlátozás célja a szükséges működés megtartása kisebb jogosultsággal. A sikeres indulás 
után a tényleges alkalmazásműveleteket is próbáljuk ki.
Pod • Service • Readiness • Rollout 18

### Jegyzet – 19. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
17. Startup, readiness és liveness
Három eltérő kérdést érdemes külön kezelni. Elindult már az alkalmazás? Fogadhat hasznos 
forgalmat? Olyan hibás állapotba jutott, amelyen újraindítás segíthet? A Kubernetes probe-jai 
ezekhez kapcsolódó ellenőrzéseket és műveleteket adnak.
Probe A vizsgált kérdés Tartós hiba következménye
Startup Sikerült az indulási feltétel? Hibaküszöb után konténerleállítás, az újraindítási szabály szerint újraindulhat.
Readiness Kész a példány a forgalomra? Nem kész állapot; a normál Service- forgalomból kieshet.
Liveness Működőképes a konténer? Hibaküszöb után konténerleállítás, az újraindítási szabály szerint újraindulhat.
Ha van startup probe, annak sikeréig a readiness és liveness vizsgálat nem indul el. Ez 
lehetőséget ad a lassabb indulás kezelésére anélkül, hogy a normál működés ellenőrzése túl 
korán újraindítási kört okozna.
A readiness-hiba önmagában nem újraindítási utasítás. A folyamat tovább futhat 
ugyanazzal a Pod-UID-val és változatlan restartCounttal. A Service szempontjából vett 
használhatóság változik. Ha minden példány kiesik, a readiness helyes jelzése sem hoz létre 
helyettük automatikusan használható üzleti szolgáltatást.
Mit mér valójában a probe?
A probe csak a megírt feltételt ismeri. Egy HTTP-ellenőrzésnek lehet sikeres válasza úgy, hogy 
egy fontos üzleti művelet hibás. A Running, a Ready és a helyes üzleti válasz ezért három 
eltérő állítás.
A próba időzítése és hibaküszöbe is része a viselkedésnek. A túl szoros timeout lassuláskor 
téves hibajelzést adhat. A túl engedékeny beállítás hosszabb ideig hagyhat hibás példányt 
használatban. Az értékeket az alkalmazás indulási és válaszadási tulajdonságaihoz igazítsuk.
Külső adatbázis-kiesést nem célszerű automatikusan liveness-hibává alakítani. Ha minden 
példány ugyanettől a függőségtől függ, egyidejű újraindításuk további terhelést okozhat, 
miközben az adatbázist nem javítja meg. Readinessnél is gondoljuk át, mit jelent az átmeneti 
függőséghiba, és hogyan marad meg a szolgáltatás lehető legjobb viselkedése.
A probe mellé kliensoldali próbát is rendeljünk: a megfelelő útvonalon, konkrét státusz- és 
tartalomelvárással. A health endpoint a diagnózis része, nem az alkalmazás teljes helyességi 
bizonyítéka.
Pod • Service • Readiness • Rollout 19

### Jegyzet – 20. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
18. Diagnózis: a tünethez válasszunk 
megfigyelést
A Kubernetes sok állapotot megmutat. Ettől a hosszú parancslista még nem válik diagnózissá. 
A jó vizsgálat a tünetből indul, majd olyan kimenetet kér, amely megkülönbözteti a lehetséges
okokat.
Tünet Elsőként keresett bizonyíték
Pending Ütemezési feltételek, requests, node-kapacitás és események.
ImagePullBackOff Image-név, policy, registryelérés, hitelesítés és letöltési hiba.
CrashLoopBackOff Kilépési ok, előző konténer logja, konfiguráció és erőforrás.
Nem Ready A readiness feltétele, időzítése és az alkalmazás válasza.
Service-kérés hibája DNS, selector, célpont, port és tényleges kliensútvonal.
A Pending tágabb annál, mint hogy „kevés a CPU”: előkészítési lépésekre is várhat a Pod. A 
CrashLoopBackOff pedig nem önálló gyökérok, hanem az ismételt konténerhibák utáni 
várakozás jelzése. A részletes állapotot kell tovább olvasni.
Get, describe, logs és események
TERMINÁL · BASH
kubectl --context "$CTX" -n "$NS" get pods -o wide
kubectl --context "$CTX" -n "$NS" describe pod "$POD"
kubectl --context "$CTX" -n "$NS" logs "$POD" -c "$CONTAINER"
kubectl --context "$CTX" -n "$NS" logs "$POD" \
  -c "$CONTAINER" --previous
kubectl --context "$CTX" -n "$NS" get events \
  --sort-by=.metadata.creationTimestamp
A get áttekintést ad. A describe beállításokat, feltételeket és kapcsolódó eseményeket rendez 
egybe. A logs az alkalmazás nézőpontját mutatja. A --previous az előző konténerpéldány 
elérhető logját kéri; ha nincs ilyen, a sikertelen lekérés nem új alkalmazáshiba bizonyítéka.
Az események megőrzése korlátozott lehet. A létrehozási idő szerinti rendezés sem jelenti 
minden ismétlődő esemény valamennyi előfordulásának teljes idővonalát. A log és az 
esemény eltérő forrás: image-letöltési hibánál például nem feltétlenül indul el alkalmazás, 
amely naplózhatna.
Az eredményekből írjunk rövid következtetést: mit zártunk ki, mi maradt nyitott, mi a 
következő elkülönítő próba? „A log üres” helyett pontosabb lehet, hogy „a konténer nem 
indult el, az esemény image-hitelesítési hibát jelez”.
Ha a hiba a szolgáltatási útvonalon van, egészítsük ki a vizsgálatot Service- és EndpointSlice-
lekéréssel, majd klienskéréssel. Egy Pod egészségének bizonyítéka nem helyettesíti a Service 
adatútjának bizonyítékát.
Pod • Service • Readiness • Rollout 20

### Jegyzet – 21. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
19. Skálázás és automatikus példánypótlás
A skálázás a kívánt példányszám megváltoztatása. Ha kettő helyett három példányt kérünk, a
vezérlés új példány létrehozására törekszik. A sikerhez image, konfiguráció, ütemezhető 
kapacitás és működő alkalmazás is szükséges.
TERMINÁL · BASH
kubectl --context "$CTX" -n "$NS" scale \
  deployment/"$APP" --replicas=3
kubectl --context "$CTX" -n "$NS" get deployment "$APP"
Ez meglévő Deploymentet módosító példa. A három választott darabszám szemléltetés, nem 
minden alkalmazásra érvényes ajánlás. A scale nem terhelésmérésből dönt, és nem írja át a 
helyi YAML-fájlt.
A Horizontal Pod Autoscaler, röviden HPA külön vezérlőként, metrikák és szabályok alapján
módosíthatja a példányszámot. Ehhez megfelelő metrikaforrás és konfiguráció kell. A kézzel 
végzett skálázást ezért ne nevezzük automatikus terhelésalapú skálázásnak.
Pótláskor az elvárás nem változik
Ha három kívánt példányból az egyik megszűnik, a ReplicaSet új Pod létrehozásával 
pótolhatja a hiányt. Itt ugyanaz maradt a kívánt darabszám, csak a futási objektumok 
változtak. Az új példány más UID-val rendelkezik.
A vizsgálatban nem elég újra megszámolni a sorokat. Ellenőrizzük az új Pod készenlétét és a 
kliensválaszt is. Egy Pending vagy tartósan nem Ready pótlás nem azonos a helyreállt 
szolgáltatással. A Podcímeket és a hozzájuk tartozó változókat szintén frissíteni kell.
Mi a hibatűrés határa?
Három Pod egy node-on továbbra is ugyanattól a node-tól függ. Több node esetén sem 
garantált automatikusan az egyenletes elosztás: a kapacitás, az ütemezési feltételek és a 
topológiai szabályok számítanak. A fizikai gépek, zónák és közös függőségek külön hibahatárt 
jelentenek.
A pótlás az alkalmazás adatainak helyreállítását sem oldja meg önmagában. A helyi, múló 
adat és a tartós tároló eltérő életciklusú. Egy stateless HTTP-példány cseréjének sikeréből nem
következik, hogy egy adatbázis ugyanilyen módon, adatvesztés nélkül kezelhető.
Pod • Service • Readiness • Rollout 21

### Jegyzet – 22. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
20. Rolling update: hogyan cserélődnek a 
példányok?
A Deployment Pod-sablonjának változása új kiadáscserét indíthat. Ilyen változás lehet az 
image vagy a sablonban tárolt konfigurációhivatkozás módosítása. A puszta példányszám-
változás önmagában nem hoz létre új Pod-sablon-revíziót.
A RollingUpdate fokozatosan cseréli a régi példányokat újakra. A folyamatot többek között a 
maxSurge és a maxUnavailable szabályozza. Az előbbi a megengedett többletpéldányhoz, az 
utóbbi a kiadás közben megengedett rendelkezésre állási csökkenéshez kapcsolódik. A 
beállítások darabszám vagy százalék formájúak is lehetnek.
Egy számpélda értelmezése
A következő részlet egy Deployment spec mezőjébe tartozik; nem teljes manifest:
YAML · KONFIGURÁCIÓ
replicas: 2
strategy:
  type: RollingUpdate
  rollingUpdate:
    maxSurge: 1
    maxUnavailable: 0
Két kívánt példány mellett egy többletpéldány indítható. A vezérlés a kiadás lépéseivel nem 
csökkentheti szándékosan a rendelkezésre álló példányok számát a kívánt kettő alá. Előbb 
használható új példányra van szükség, és csak utána engedhető el egy régi.
Ehhez szabad erőforrás kell. Ha a node-okon nincs hely a többlet számára, a csere elakadhat. 
A readinessnek is érdemi feltételt kell mérnie; a mindig sikeres probe túl korán engedheti 
tovább a folyamatot. A Deployment rendelkezésre állási feltételéhez a minReadySeconds is 
kapcsolódhat: a pillanatnyi Ready és a tartósan rendelkezésre álló állapot nem mindig 
azonos.
A példaszámok nem minden hibára érvényes kiesésmentességi garanciák. Egy külső függőség 
vagy node meghibásodása a vezérelt cserétől függetlenül is csökkentheti a szolgáltatást. A 
leálló Podok átmenetileg erőforrást fogyaszthatnak, ezért a valós csúcsterhelés meghaladhatja
az egyszerű példányszám alapján vártat.
Kiadás közben együtt figyeljük a Deploymentet, ReplicaSeteket, Podokat és a kliensválaszt. A 
vezérlő szempontjából kész kiadás még nem teljes üzleti teszt. Az új verzió azonosítása és az 
elvárt viselkedés próbája külön zárólépés.
Pod • Service • Readiness • Rollout 22

### Jegyzet – 23. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
21. Megakadt kiadás és tudatos visszaállítás
Egy új konténer elindulhat úgy, hogy tartósan nem lesz kész. Megfelelő cserepolitika mellett a 
régi példányok közben tovább szolgálhatnak ki kéréseket. Ez hasznos védelem, de az elakadt 
állapot okát továbbra is fel kell tárni.
TERMINÁL · BASH
kubectl --context "$CTX" -n "$NS" rollout status \
  deployment/"$APP" --timeout=60s
kubectl --context "$CTX" -n "$NS" rollout history \
  deployment/"$APP"
Az első parancs a megnevezett kiadás haladását figyeli, a második az elérhető revíziókat 
mutatja. A $APP létező Deployment neve. Az időhatár szemléltető kliensbeállítás, nem 
általános elvárt indulási idő.
Két külön óra
A --timeout=60s a kubectl várakozását korlátozza. Ha lejár, a kliens befejezi a várakozást; 
ettől a klaszterben zajló folyamat nem feltétlenül áll le. A Deployment 
progressDeadlineSeconds mezője ezzel szemben a vezérlő által értékelt haladási határhoz 
kapcsolódik.
A Kubernetes Deployment önmagában nem végez automatikus rollbacket a haladási határ 
túllépése miatt. Hibás haladási feltételt jelezhet; az erre reagáló döntést ember vagy külön 
automatizálás hozza meg. A hosszabb várakozás nem javít ki egy bizonyítottan hibás image-et
vagy probe-ot.
Mit állít vissza az undo?
Ha a megfelelő korábbi revízió elérhető és a visszaállítás indokolt, használható:
TERMINÁL · BASH
kubectl --context "$CTX" -n "$NS" rollout undo \
  deployment/"$APP" --to-revision="$REVISION"
A $REVISION az előzetesen áttekintett történetből kiválasztott revíziószám. A parancs a 
korábbi Pod-sablont állítja vissza. Nem állít vissza automatikusan adatbázis-migrációt, külső 
szolgáltatást, Secretet vagy ConfigMapet. Ha a régi sablon ugyanarra a közben módosult 
ConfigMapre hivatkozik, nem feltétlenül a korábbi alkalmazásviselkedést kapjuk.
Visszaállítás után ismét figyeljük a rolloutot, a készenlétet, a verziót és az eredeti 
kliensútvonalat. Az „undo elfogadva” ugyanolyan API-szintű siker, mint az apply elfogadása; 
a működési bizonyítékot ezután kell megszerezni.
Pod • Service • Readiness • Rollout 23

### Jegyzet – 24. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
22. A javítás lezárása és az AI szerepe
Egy élő rendszeren elvégzett scale, patch vagy set image nem módosítja a Gitben tárolt 
YAML-t. A deklarált és az élő állapot eltérhet. A következő apply a mezőkezeléstől függően 
visszahozhat egy korábbi értéket, ezért az azonnali javítás és a tartós javítás nem mindig 
ugyanaz a lépés.
A lezáráskor nézzük meg a diffet, és döntsük el, melyik állapotot szeretnénk hosszabb távon 
fenntartani. A javítást vezessük vissza a megfelelő forrásba. Ha egy mezőt más vezérlő, 
például HPA kezel, annak felelősségét is tisztázni kell; a több irányból érkező, egymásnak 
ellentmondó utasítások újabb hibát okozhatnak.
Mire jó az agent?
Az AI segíthet összekapcsolni a manifestet, az eseményt és az alkalmazáslogot. 
Összefoglalhatja a tünetet, felállíthat hipotéziseket, és javasolhat szűk javítást. Az értéke 
akkor nagyobb, ha megmondjuk a célpontot, a korlátokat és a bizonyítandó állítást.
Egy általános, rövid feladatmegfogalmazás:
A megadott contextben és namespace-ben vizsgáld a tünethez tartozó objektumokat. Először 
csak olvasó műveleteket használj. Adj két hipotézist, és mindegyikhez olyan próbát, amely 
cáfolhatja. A bizonyíték alapján javasolj minimális javítást és az eredeti útvonalon 
visszaellenőrzést. A probe-ot és az elvárt viselkedést ne gyengítsd a siker kedvéért.
A prompt mellé releváns, maszkolt kimenetet adjunk. A teljes klaszterkonfiguráció és az 
összes log ritkán szükséges. A kubeconfig, token és Secret-érték megosztása nem teszi jobbá a 
diagnózist; az állapotszerkezet és a hiba oka érdekes.
Mitől fogadjuk el a javítást?
Az AI magyarázata nem futási bizonyíték. A diff mutassa a tényleges változást, a 
parancskimenet az eredményt, és a klienspróba az elvárt viselkedést. Vizsgáljuk meg, hogy az 
eredeti hiba célzottan megszűnt-e, és nem csak eltűnt az ellenőrzése.
A lezáró feljegyzés lehet rövid: tünet, ok, javított mező, előtte–utána bizonyíték és megmaradt 
korlát. Ha csak egyetlen helyi node-on vizsgáltuk, ezt is nevezzük meg. A pontos hatókör nem 
gyengíti a bizonyítékot; megmutatja, meddig érvényes a következtetés.
Pod • Service • Readiness • Rollout 24

### Jegyzet – 25. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
23. Önellenőrző kérdések és válaszvázlatok
Kérdések
1. Mit nem bizonyít az, hogy a kubectl apply sikeresen lefutott?
2. Miben különbözik a scheduler, a kubelet és a kubectl szerepe?
3. Mi a context és a namespace közötti különbség?
4. Mivel különböztethető meg a konténer-újraindítás a Pod-pótlástól?
5. Miért létezhet több ReplicaSet egy Deploymenthez?
6. Miért nem helyettesíti a Pod neve a Service selectorához illeszkedő címkét?
7. Hogyan lehet Ready a Pod, miközben a Service-kérés hibázik?
8. Mit jelent a port: 80 és targetPort: 8080 páros?
9. Mit bizonyít és mit nem bizonyít egy sikeres port-forwardos kérés?
10. Miért érdemes ugyanabból a kliensből összehasonlítani a Service- és Pod-kérést?
11. Miért nem változott meg az alkalmazás környezeti értéke a ConfigMap átírása után?
12. Mit kell még tudnia az alkalmazásnak, ha a csatolt konfigurációs fájl frissül?
13. Miért nem titkosítás a Secret base64-alakja? Mit ellenőrzünk rotáció után?
14. Miben különbözik a requests, a CPU-limit és a memórialimit hatása?
15. Mitől hibázhat a program read-only gyökérfájlrendszer mellett?
16. Melyik probe hibája nem jelent önmagában újraindítást, és mi változhat helyette?
17. Miért rossz automatikusan minden külső függőséghibát liveness-hibává tenni?
18. Miért nem azonos a skálázás a hiányzó példány pótlásával?
19. Mi a különbség a rollout kliens-timeoutja és a Deployment haladási határa között?
20. Mit nem állít vissza automatikusan a rollout undo, és miért kell a javítást Gitben is 
rendezni?
Válaszvázlatok
1. Az API elfogadása nem bizonyítja a Podok elkészülését, a Service elérését vagy a helyes 
üzleti választ. Ezekhez külön megfigyelés kell.
2. A scheduler node-ot választ. A kubelet a node-ra kiosztott Podok futását felügyeli a 
runtime-mal együtt. A kubectl API-kliens.
3. A context a klaszter, felhasználó és opcionális alapértelmezett namespace kapcsolata. A 
namespace az erőforrások egy részének névtere; önmagában nem hálózati védelem.
4. A megmaradó Pod-UID mellett változó konténerállapot és restartCount újraindításra 
utal. Új Pod új UID-t kap. Az IP vagy a név önmagában nem elég.
Pod • Service • Readiness • Rollout 25

### Jegyzet – 26. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
5. Kiadáscsere és revíziótörténet miatt régi és új Pod-sablonhoz tartozó ReplicaSetek is 
jelen lehetnek. Ettől még nem kell mindegyiknek futó Podot fenntartania.
6. A selector címkefeltételt illeszt, nem objektumnevet. A névazonosság nem hoz létre ilyen
kapcsolatot.
7. Lehet rossz targetPort, hibás selector, DNS-probléma vagy hálózati tiltás. A readiness egy
másik útvonalat és feltételt is ellenőrizhet.
8. A kliens a Service 80-as portját használja; a cél a kiválasztott Pod 8080-as portja. Az 
alkalmazásnak ott ténylegesen figyelnie kell.
9. A kiválasztott Pod az alagúton keresztül válaszolt. Ez nem igazolja a ClusterIP adatútját, 
és más kliens nézőpontját sem.
10. Így kevesebb körülmény változik: az útvonal eltérése jobban elkülöníthető. Ettől a 
sikeres Pod-kérés még nem nevez meg automatikusan konkrét Service-hibát.
11. A folyamat a környezetét induláskor kapta meg. A ConfigMap változása nem írja át 
visszamenőleg a futó folyamat környezeti változóit.
12. Újra kell olvasnia és értelmeznie az adatot. A projekció késhet; subPath esetén az 
automatikus frissülés sem érvényes.
13. A base64 visszaalakítható kódolás. Rotációnál az új hitelesítés sikerét és a korábbi 
hozzáférés megszűnését is igazoljuk, az alkalmazás tényleges értékhasználatával együtt.
14. A requests ütemezési igény. CPU-limitnél visszafogás és lassulás, memóriakorlátnál 
OOM-kill is jelentkezhet. A beállítás nem azonos a mért fogyasztással.
15. Írhat olyan helyre, amely most nem írható. Előbb a jogos írási igényt és az oda csatolt 
kötetet vizsgáljuk, ne automatikusan töröljük a korlátozást.
16. A readiness-hiba nem indít újra önmagában. A Pod készségi állapota és a Service által 
használható célpontok köre változhat.
17. A függőséget nem javítja meg a saját folyamat újraindítása. Sok egyidejű restart további
terhelést és instabilitást okozhat.
18. Skálázáskor változik a kívánt darabszám. Pótláskor az elvárás megmarad, de új futási 
objektum készül. Egyik sem bizonyít önmagában többnode-os hibatűrést.
19. A kliens-timeout a várakozó parancs idejét korlátozza. A progress-határ a Deployment 
haladásának értékelése. Egyik sem jelenti önmagában automatikus visszaállítás 
végrehajtását.
20. Az undo a Pod-sablon korábbi revíziójára vonatkozik, nem minden adat és 
konfiguráció visszaállítására. A Gitben maradt régi érték később újra eltérést vagy hibát 
hozhat, ezért a forrást is egyeztetjük.
Pod • Service • Readiness • Rollout 26

### Jegyzet – 27. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
24. Fogalomtár és továbbolvasás
Fogalom Rövid jelentés
Reconciliation A kívánt és megfigyelt állapot ismétlődő egyeztetése.
Control plane A klaszter vezérlési oldala.
Node A Podok futtatásában részt vevő csomópont.
Pod Együtt kezelt konténerek futási egysége.
UID Egy Kubernetes-objektum egyedi azonosítója.
Deployment Pod-sablont és kiadáskezelést összefogó objektum.
ReplicaSet A hozzá tartozó kívánt Pod-darabszám fenntartója.
Label / selector Címke, illetve címkéket illesztő feltétel.
Service Szolgáltatási elérés a változó célpontok előtt.
EndpointSlice Szolgáltatási célpontok és feltételeik nyilvántartása.
Manifest API-objektum deklarált leírása.
Context Klaszterelérés, felhasználó és alapértelmezett névtér kapcsolata.
ConfigMap / Secret Nem titkos, illetve érzékeny adatok átadására szolgáló objektum.
Readiness A példány forgalomfogadási készségének vizsgálata.
Rollout / rollback Kiadáscsere, illetve korábbi kiadási állapot visszaállítása meghatározott hatókörben.
Drift Eltérés a fenntartandó leírás és az élő állapot között.
Hivatalos források
Az alábbi dokumentációk részletes referenciák; a teljes oldalak megtanulása nem előfeltétele 
az alapmodell megértésének. Verziófüggő mezőnél a használt klaszter és kliens verziójához 
tartozó leírást is ellenőrizzük.
• Kubernetes: komponensek és felelősségek.
• Kubernetes: vezérlők.
• Kubernetes: Podok és életciklusuk.
• Kubernetes: Deployment.
• Kubernetes: ReplicaSet.
• kind: használati útmutató és image-betöltés.
• Docker Compose: áttekintés.
• Kubernetes: kubeconfig és context.
Pod • Service • Readiness • Rollout 27

### Jegyzet – 28. oldal

FELHŐ ÉS DEVOPS ALAPOK 06 / HALLGATÓI JEGYZET
• Kubernetes: deklaratív objektumkezelés.
• kubectl diff: a kilépési kódok jelentése.
• Kubernetes: image-ek és pull policy.
• Kubernetes: Service.
• Kubernetes: EndpointSlice és célpontfeltételek.
• Kubernetes: Service-hibakeresés.
• Kubernetes: port-forward.
• curl: parancsreferencia.
• Kubernetes: ConfigMap és frissülés.
• Kubernetes: Secret és hozzáférés.
• Kubernetes: erőforrásigények és korlátok.
• Kubernetes: security context.
• Kubernetes: probe-ok beállítása.
• Kubernetes: futó Pod diagnosztikája.
• kubectl logs: aktuális és korábbi konténerlog.
• Kubernetes: horizontális automatikus skálázás.
A legfontosabb tanulási eredmény a kérdés és a bizonyíték összekapcsolása: mit várunk, 
honnan vizsgáljuk, mi történt valójában, és miből tudjuk, hogy a javítás elérte a célját?
Pod • Service • Readiness • Rollout 28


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


