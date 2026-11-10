# 9. gyakorlat – Konfigurációkezelés, és automatizálás

> Ez a fájl az adott gyakorlat jegyzetének és prezentációjának összevont, géppel olvasható változata. A teljes tananyag közvetlenül ebből a Markdown-fájlból olvasható; az eredeti PDF-ek a `..` könyvtárban maradnak hivatkozási alapként.

## Források

- Jegyzet: [`9. gyakorlat - Konfigurációkezelés, és automatizálás - jegyzet.pdf`](../9. gyakorlat - Konfigurációkezelés, és automatizálás - jegyzet.pdf)
- Prezentáció: [`9. gyakorlat - Konfigurációkezelés, és automatizálás - prezentáció.pdf`](../9. gyakorlat - Konfigurációkezelés, és automatizálás - prezentáció.pdf)

---

## Jegyzet – teljes szöveg

### Jegyzet – 1. oldal

FELHŐ ÉS DEVOPS ALAPOK
10 / SYLLABUS
Kívánt állapot.
Követhető változás.
Bizonyított működés.
IaC, konfigurációkezelés és automatizálás
A konfigurációkezelés módszere és az Ansible eszköztára: célpontok, modulok, 
idempotencia, ellenőrzés, handlerek és működési bizonyíték. Részletes 
magyarázatok, értelmezett példák és önellenőrző válaszok az önálló tanuláshoz.
Állapot  › Változás  › Bizonyíték
Kijelölt felelősség • Értett mellékhatás • Ellenőrzött eredmény
Részletes hallgatói olvasmány
A 10. gyakorlat 24 diás, v2 elméleti prezentációjához
2026. őszi félév • 2026. szeptember 24.
2026 ŐSZ  •  10. GYAKORLAT  •  OLVASMÁNYOS TANULÁSI ÚTMUTATÓ

### Jegyzet – 2. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
10. gyakorlat – IaC, konfigurációkezelés és 
automatizálás
A kívánt állapottól a bizonyított működésig
Egy gép létrehozása még nem jelenti azt, hogy a rajta futó szolgáltatás használható. A 
szükséges csomagnak megfelelő verzióban kell jelen lennie, a konfigurációt jó helyre és 
megfelelő jogosultsággal kell elhelyezni, a folyamatnak pedig valóban be kell töltenie azt. 
Végül a felhasználónak is azt a választ kell kapnia, amelyet a követelmény előír. Az 
automatizálás ezeket a kapcsolatokat teszi ismételhetővé és ellenőrizhetővé.
Ez a jegyzet a 10. gyakorlat 24 diás, v2 elméleti prezentációjának részletes, otthoni olvasásra 
szánt párja. Nem feltételezi egy konkrét órai alkalmazás ismeretét. A módszert a fogalmaktól 
az Ansible gyakorlati eszköztárán át a működési bizonyítékig vezeti végig. A cél, hogy egy 
playbook olvasásakor ne csak a szintaxist értsük, hanem a várható hatást, a korlátokat és a 
szükséges ellenőrzést is.
Kívánt állapot  › Követhető változás  › Működési bizonyíték
A helyes automatizálásban a célpont, a tényleges hatás és a felhasználói eredmény is ellenőrizhető.
Olvasási útvonal
Prezentáció Kapcsolódó fejezetek
1–4. dia: cél, felelősség és 
módszer 1–3. fejezet
5–8. dia: végrehajtási modell, 
inventory, playbook és modulok 4–8. fejezet
9–13. dia: idempotencia, fájl, 
parancs és változó 9–12. fejezet
14–15. dia: check/diff és 
ellenőrzési rétegek 13–14. fejezet
16–18. dia: handler, aktív 
konfiguráció és működési 
próba
15–17. fejezet
19–22. dia: drift, hatókör, 
védelem és csere 18–21. fejezet
23–24. dia: AI és mérnöki 
bizonyítás 22–23. fejezet
A 24. fejezet húsz önellenőrző kérdést és magyarázott választ tartalmaz. A 25. fejezet 
fogalomtárat és hivatalos forrásokat ad. A kódblokkok közül csak a kifejezetten teljesnek 
nevezett playbook önálló dokumentum; a task- és handler-részleteket a megfelelő playbook-
szerkezetben kell értelmezni. A különböző fejezetek parancsai nem alkotnak egyben 
végrehajtandó telepítőszkriptet.
Ansible • Állapot • Idempotencia • Működési bizonyíték 2

### Jegyzet – 3. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
1. Az automatizálás feladata
Képzeljünk el több kiszolgálót, amelyek ugyanazt a szolgáltatást nyújtják. Kézzel 
bejelentkezve mindegyiken létrehozhatnánk egy konfigurációs fájlt, beállíthatnánk a 
jogosultságát, majd újraindíthatnánk a folyamatot. Egyetlen gépnél ez még áttekinthetőnek 
tűnik. Több gépnél viszont hamar kérdés lesz, melyiken milyen változat van, melyik lépés 
maradt ki, és hogyan állítható vissza a korábbi állapot.
Az automatizálás első előnye nem a sebesség, hanem a szándék rögzítése. Ha a kívánt állapot 
leírása verziózott, megvizsgálható, hogy ki mit és miért módosított. A különbség 
felülvizsgálható, a változtatás megismételhető, a hibás feltevés pedig egy konkrét forráshoz 
kapcsolható. Egy hosszú shellszkript is automatizálás, de az állapotot leíró feladat gyakran 
könnyebben ellenőrizhető, mint a korábbi kézi műveletek szó szerinti másolata.
A gyors hibát is gyorsan terjesztjük
Ha egy rossz beállítást száz gépre küldünk ki, a rendszer következetesen rosszul fog működni.
Az ismételhetőség ezért nem helyettesíti a követelmény tisztázását. Meg kell nevezni a 
célgépeket, a kezelendő állapotot és a siker feltételét. A „futott a playbook” végrehajtási 
megfigyelés; a „felhasználó be tud jelentkezni” szolgáltatási megfigyelés.
Érdemes különválasztani az automatizálás három eredményét. A forrás azt mutatja, mit 
szeretnénk. A futási beszámoló azt, hogy az eszköz szerint mi történt. A közvetlen próba azt, 
hogy a rendszer egy kiválasztott helyzetben hogyan viselkedik. Ha ezek ellentmondanak, az 
ellentmondás vizsgálati irányt ad, nem pusztán kellemetlen kivétel.
A tananyag végig ezt a kérdést teszi fel: melyik állításhoz milyen bizonyíték szükséges? A 
jó mérnöki leírás nemcsak a parancsot közli, hanem azt is, mit várunk tőle, mi számít 
hibának, és milyen következő megfigyelés indokolt.
Ansible • Állapot • Idempotencia • Működési bizonyíték 3

### Jegyzet – 4. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
2. Provisioning, konfiguráció és 
alkalmazáskörnyezet
A provisioning az erőforrások létrehozását és életciklusát kezeli: például hálózat, virtuális gép
vagy tároló kialakítását. A konfigurációkezelés a már elérhető rendszer kívánt beállításait 
tartja kézben. Az alkalmazáskörnyezet építése pedig az alkalmazás és a futásához szükséges 
összetevők verziózott összeállítását adja.
Réteg Jellemző kérdés Tipikus eszköz vagy eredmény
Erőforrás-életciklus Milyen objektumok létezzenek, milyen kapcsolatokkal? OpenTofu-konfiguráció és provider-műveletek.
Konfiguráció
Milyen fájl, csomag és 
szolgáltatásállapot legyen a 
gépen?
Ansible-playbook és modulok.
Alkalmazáskörnyezet Milyen program és függőség kerüljön a futtatási egységbe? Verziózott konténerimage vagy gépimage.
Ezek tipikus feladatkörök, nem merev termékhatárok. Ansible is hívhat felhős API-t, és image-
építés közben is használható konfigurációra. A fontos döntés az, hogy a rendszer egy adott 
részéért melyik folyamat felel. Ha az image build létrehoz egy fájlt, amelyet induláskor egy 
másik rendszer felülír, ezt tudatos szerződésként kell kezelni.
Egy állapotnak legyen kijelölt kezelője
Két automatizmus ugyanazt az objektumot eltérő szándékkal kezelve egymás módosítását 
driftnek láthatja. Az egyik például három munkafolyamatot állít be, a másik kettőt, és minden
futás „javítja” a másik eredményét. Ilyenkor az ismétlődő változás nem feltétlenül modulhiba:
hiányzik a felelősségi megállapodás.
A határfelület lehet egy infrastruktúrából származó géplista, egy image-azonosító vagy egy 
dokumentált konfigurációs bemenet. A következő rétegnek tudnia kell, mi tekinthető késznek 
és mi változhat. Egy létrehozott virtuális gép például még nem biztos, hogy már SSH-n 
elérhető, vagy rendelkezik a modulokhoz szükséges interpreterrel.
A rétegek szétválasztása a hibakeresést is segíti. Előbb azonosítsuk, hogy hiányzó 
erőforrásról, hibás gépbeállításról vagy alkalmazási viselkedésről van-e szó. Így a javítás 
ahhoz a forráshoz kerül, amely a hibás állapotot ténylegesen kezeli.
Ansible • Állapot • Idempotencia • Működési bizonyíték 4

### Jegyzet – 5. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
3. A kívánt állapot legyen megfigyelhető
A „konfiguráld a szolgáltatást” kérés túl tág. Nem derül ki belőle a környezet, a megengedett 
hozzáférés vagy az elvárt eredmény. Egy vizsgálható követelmény megnevezi, mely hostokon 
milyen fájlra van szükség, mi legyen annak tartalma és jogosultsága, valamint mely 
folyamatnak kell azt használnia.
A kívánt állapothoz megőrzendő tulajdonság is tartozhat. Egy konfigurációs változtatás ne 
törölje a felhasználók adatait; egy szolgáltatás újratöltése ne irányítsa át a kérést a 
tesztkörnyezetbe. Ezeket nem lehet pusztán egy sikeres modulvisszatérésből levezetni. Külön 
ellenőrzést vagy a változtatás határainak vizsgálatát igénylik.
Az állapot és a viselkedés együtt számít
Egy konfigurációs fájl tartalma közvetlenül összehasonlítható az elvárttal. A működéshez 
viszont kérdést intézünk a rendszerhez. Egy végpontnál a válaszkód, a válasz tartalma és a 
megfelelő környezetazonosító együtt lehet fontos. A rossz helyre irányított kérés is kaphat 
200-as választ.
A próba feltételeit is rögzítsük. Honnan indul a kérés? Milyen jogosultsággal? Mely útvonalat 
teszteli? Egy célgépen belüli localhost-kérés nem igazolja a távoli kliens útját. A belső próba 
hasznos lehet a folyamat elkülönített vizsgálatára, de más kérdésre válaszol.
A változtatás megkezdése előtt a visszaállítás feltétele is legyen világos. Nemcsak azt 
kérdezzük, hogyan lehet a korábbi fájlt visszatenni, hanem hogy azzal valóban visszatér-e a 
működés. Ha közben adatot alakítottunk át, a fájl visszamásolása nem feltétlenül elegendő.
A „kész” állapot olyan állítás, amelyhez célpont, elvárás és ellenőrzés rendelhető. Az 
automatizáló eszköz neve önmagában egyik elemet sem pótolja.
Ansible • Állapot • Idempotencia • Működési bizonyíték 5

### Jegyzet – 6. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
4. Az Ansible végrehajtási modellje
Az Ansible egy vezérlőgépről indít műveleteket a kezelt célpontokon. A szokásos Linux-
modellben SSH-kapcsolatot használ, és a megfelelő modult futtatja a célgépen. Nem szükséges
állandó Ansible-agentet telepíteni minden hostra. Ettől még vannak előfeltételek: elérhető 
kapcsolat, megfelelő felhasználó, jogosultság és sok modul esetén használható Python-
interpreter. [1]
Az „agent nélküli” jelzőt ne keverjük az LLM-agenttel. Az előbbi a rendszerfelügyeleti 
végrehajtás modellje, az utóbbi egy eszközöket használó nyelvi modell. Egy LLM-agent 
készíthet Ansible-kódot, de ettől az Ansible végrehajtási mechanizmusa nem változik meg.
Vezérlőoldal és céloldal
A playbook olvasása, a változók értékelésének jelentős része és a sablon renderelése a 
vezérlőoldalhoz kapcsolódik. A csomag telepítése vagy egy szolgáltatás kezelése a 
célkörnyezetben történik. Egy hiba oka ezért lehet helyi forrásfájl hiánya, SSH-elérési 
probléma vagy céloldali jogosultsághiány is.
A local kapcsolat a vezérlőgépen végez műveletet. Ez hasznos helyi tanuláshoz, de nem 
másolata egy távoli gépnek: ha a task fájlt töröl vagy szolgáltatást módosít, azt a helyi 
rendszerben teszi. A kapcsolat típusa a hatókör része, ezért olvasáskor ugyanúgy fontos, mint 
a hosts mező.
Az Ansible nem kizárólag Linux-gépek kezelésére szolgál. Más célrendszerek más kapcsolatot,
modult és előfeltételt kívánhatnak. Egy hálózati eszköz vagy Windows-host esetén nem 
szabad automatikusan feltételezni a Linuxon használt Python- és szolgáltatásmodellt. A 
jegyzet példái szándékosan egy szűk, jól értelmezhető POSIX környezetet mutatnak.
Ansible • Állapot • Idempotencia • Működési bizonyíték 6

### Jegyzet – 7. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
5. Az eszköztár és a futási környezet
Az Ansible-részletek Linux/POSIX célkörnyezetet szemléltetnek. A konkrét Python-, 
operációsrendszer- és collection-követelményt mindig a használt kiadáshoz kell ellenőrizni. A
jegyzet helyi próbái Ansible-core 2.21.4 alatt készültek; ez ellenőrzési környezet, nem minden 
projektre kötelező verzióelőírás.
Az ansible-core a nyelvi és végrehajtási alapot, valamint a beépített modulokat adja. A 
nagyobb ansible csomag további, közösség által összeválogatott collectionöket is tartalmaz. A 
collection modulokat, pluginokat és más automatizálási tartalmakat csomagolhat össze. Nem 
minden interneten talált modul érhető el automatikusan minden telepítésben. [1]
Eszköz Mire használjuk? Mit nem bizonyít?
ansible --version Futó core-verzió és környezeti információ. A célgépek helyes konfigurációját.
ansible-inventory A feloldott host- és csoportszerkezet vizsgálata. A hostok elérhetőségét és állapotát.
ansible-doc
Modulparaméterek és 
támogatási korlátok 
megismerése.
A konkrét task helyességét.
ansible-playbook Playbook ellenőrzése és végrehajtása. Önmagában a felhasználói működést.
ansible-lint Automatizált kódminőségi és használati szabályok. A teljes futás és szolgáltatás sikerét.
A futási környezetet projektként kezeljük: az Ansible, a collectionök és a fontos Python-
függőségek verziója legyen ismert. Egy személyes gép véletlenül kialakult csomagkészlete ne 
legyen a működés rejtett előfeltétele. A kiválasztott telepítési mód lehet elkülönített Python-
környezet vagy előkészített execution environment; a lényeg az azonosítható összetétel.
TERMINÁL · BASH
ansible --version
ansible-doc ansible.builtin.copy
ansible-doc ansible.builtin.command
A modul dokumentációjában a paramétereken kívül a check és diff támogatását is érdemes 
megnézni. A teljes modulnév, például ansible.builtin.copy, a forrásban is megmutatja, 
melyik collection tartalmát használjuk. Ez olvashatósági és egyértelműségi előny, különösen 
külső gyűjtemények mellett.
Az eszközök telepítésének pontos parancsa operációsrendszer- és verziófüggő. A hivatalos 
telepítési útmutató alapján válasszunk módszert, és a projektben rögzítsük a kipróbált 
környezetet. A --version eredménye jó kezdő adat hibajegyhez, de semmilyen sikeres 
playbookfutást nem helyettesít.
Ansible • Állapot • Idempotencia • Működési bizonyíték 7

### Jegyzet – 8. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
6. Inventory: a célpontok és csoportok leírása
Az inventory határozza meg, milyen hostokat ismer a futás, hogyan csoportosítja őket, és 
milyen kapcsolati adatokat rendel hozzájuk. A host neve lehet logikai azonosító, amelyhez 
külön hálózati címet adunk. A csoport például funkciót vagy környezetet jelölhet. Egy host 
több csoportnak is tagja lehet. [2]
Egy szemléltető, távoli környezetet leíró INI-részlet:
CÍM / SZÖVEGES PÉLDA
[web]
web01 ansible_host=192.0.2.10
web02 ansible_host=192.0.2.11
[web:vars]
ansible_user=automation
A címek dokumentációs példaértékek, nem elérhető kurzusgépek. A web01 az inventoryban 
használt név; az ansible_host a csatlakozás címe. A play hosts: web célzása a csoport hostjait 
választaná ki. A kapcsolat felhasználója és a későbbi emelt jogosultság külön döntés.
Előbb nézzük meg, hová mennénk
TERMINÁL · BASH
ansible-inventory -i inventory.ini --graph
ansible-playbook -i inventory.ini site.yml --list-hosts
Az első parancs a feloldott csoportszerkezetet, a második az adott playbook hostcélzását segít 
áttekinteni. A --limit web01 tovább szűkítheti a kiválasztást. Ez hasznos óvintézkedés, de 
nem jogosultsági védelem: aki módosíthatja a parancsot és rendelkezik a kapcsolati 
hozzáféréssel, másik hostot is választhat.
Dinamikus inventory esetén a lista külső rendszerből származhat. Ilyenkor a forrás 
frissessége, a címkék és a környezetkiválasztás is lényeges. A „tegnap három gép volt a 
csoportban” nem bizonyítja, hogy a mai futás is három gépet érint. A tényleges célpontlista a 
változtatás egyik bemenete.
Ansible • Állapot • Idempotencia • Működési bizonyíték 8

### Jegyzet – 9. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
7. Playbook, play és task
A playbook YAML-dokumentum, amely playeket tartalmaz. Egy play megnevezi a hostkört és 
a végrehajtás körülményeit, majd taskokat rendel hozzá. A task egy megnevezett feladat: 
például egy könyvtár létezésének biztosítása vagy egy fájl tartalmának kezelése. A 
modulparaméterek mondják meg, milyen állapotot várunk.
A következő teljes playbook egyetlen helyi fájlt kezel. Az oktatási útvonal használata előtt 
győződjünk meg arról, hogy nincs ott megőrzendő fájl. A connection: local miatt a művelet a 
saját gépen történik.
YAML · KONFIGURÁCIÓ
- name: Manage an illustrative local configuration
  hosts: localhost
  connection: local
  gather_facts: false
  tasks:
    - name: Ensure the expected file content
      ansible.builtin.copy:
        dest: /tmp/ansible-reading-example.conf
        content: |
          environment=staging
        mode: "0644"
A name embernek szóló magyarázat és a kimenetben is segít tájékozódni. A gather_facts: 
false itt elhagyja az automatikus rendszeradat-gyűjtést, mert a tasknak nincs rá szüksége. Ez 
nem általános optimalizálási szabály: ha a feladat a host jellemzőire támaszkodik, 
gondoskodni kell az adatok előállításáról.
A behúzás jelentést hordoz
A tasks a play része; a copy paraméterei a modul alá kerülnek. Az elcsúszott behúzás más 
szerkezetet vagy hibát jelenthet. A YAML sikeres feldolgozása ugyanakkor még nem 
bizonyítja, hogy egy elgépelés nélküli paraméter a kívánt célra mutat.
A fenti példát site.yml néven elmentve a -i localhost, egy egyszerű, egyelemű hostlistát ad. 
A vessző a szintaxis része. A task végrehajtásának feltétele a működő Ansible és a megfelelő 
helyi Python-környezet. A fájl tartalmát, jogosultságát és az ismételt futás eredményét később 
külön értelmezzük.
Ansible • Állapot • Idempotencia • Működési bizonyíték 9

### Jegyzet – 10. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
8. A modulválasztás állapotmodellt választ
Egy dedikált modul tudja, milyen tulajdonságokat hasonlítson össze, és hogyan jelentse a 
szükséges módosítást. A copy teljes fájlt vagy tartalmat kezel, a template változókból renderelt
fájlt, a file például könyvtárat és jogosultságot. A modulválasztás ezért nem pusztán 
rövidebb szintaxis: az ellenőrzés modelljét is kiválasztjuk. [3–5]
Igény Lehetséges modul Fontos határ
Egy fájl teljes tartalma 
legyen meghatározott. ansible.builtin.copy Más által kezelt tartalmat is felülírhat.
A fájl környezeti 
értékekből álljon elő. ansible.builtin.template A bemenetek és a sablon együtt adják az eredményt.
Egy célzott sor legyen 
jelen vagy módosuljon. ansible.builtin.lineinfile A kiválasztási szabály és a formátum számít.
Könyvtár és hozzáférés 
legyen megfelelő. ansible.builtin.file A rekurzív hatókört külön mérlegeljük.
Csomag vagy 
szolgáltatás állapota 
változzon.
package, service vagy konkrét 
backendmodul A célplatform támogatása meghatározó.
A teljes fájl kezelése jól áttekinthető, ha az automatizmus valóban annak gazdája. Egy 
közösen karbantartott állomány teljes lecserélése viszont indokolatlanul nagy hatás lehet. A 
lineinfile célzottabb, de egy rossz reguláris kifejezés rossz sort változtathat meg vagy 
duplikációt okozhat.
Strukturált dokumentumot nem minden esetben célszerű sorokként szerkeszteni. Egy YAML- 
vagy JSON-fájl jelentése a szerkezettől függ; egy látszólag jó sorbeillesztés hibás 
dokumentumot eredményezhet. Ha az egész állomány a mi felelősségünk, a sablonból 
előállítás és a formátum ellenőrzése egyszerűbb állapotmodellt adhat.
A dedikált modul sem dönti el helyettünk, hogy a kívánt érték szakmailag jó-e. A hibás portot 
ugyanolyan következetesen beállíthatja, mint a helyeset. A modul állapotkezelési képessége és
az üzemi követelmény helyessége két külön kérdés.
Ansible • Állapot • Idempotencia • Működési bizonyíték 10

### Jegyzet – 11. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
9. Idempotencia és konvergencia
Egy állapotkezelő művelet idempotens, ha ugyanazt az állapotátalakítást megismételve már 
nem jutunk újabb állapotba. A hétköznapi értelmezés: ha a kívánt állapot már teljesül, ne 
végezzünk újabb, szükségtelen módosítást. Egy fájl pontos tartalmának biztosítása ilyen lehet;
egy új sor feltétel nélküli hozzáfűzése általában nem ilyen.
A konvergencia azt hangsúlyozza, hogy a megfigyelt állapotot a kívánt felé közelítjük. Egy 
helyesen működő konfigurációs folyamat a hiányzó vagy eltérő tulajdonságokat javítja. Nem 
az a cél, hogy minden futás zöld legyen, hanem hogy az eltérés indokolt változást, az egyezés 
pedig stabil működést eredményezzen.
Milyen feltételek mellett várunk változatlanságot?
Az azonos bemenet és a változatlan releváns környezet fontos feltétel. Ha új csomag jelenik 
meg, egy latest elvárás más eredményhez vezethet. Ha a sablon minden futáskor az aktuális 
időt tartalmazza, a kívánt fájl valóban más lesz. Ha valaki kézzel módosította a célfájlt, a 
következő helyreállító változtatás indokolt.
A második futás changed=0 eredménye ezért hasznos jel, de önmagában nem végső bizonyíték.
Meg kell néznünk, hogy a feladat tényleg lefutott-e, jó hostra irányult-e, és megfelelően 
jelenti-e a változást. A task kihagyása és az állapot helyes egyezése ugyanúgy vezethet 
változás nélküli összegzéshez.
Gondoljunk egy hibás portot tartalmazó fájlra, amelyet a playbook minden alkalommal 
ugyanúgy tart fenn. A második futás stabil, a szolgáltatás mégis rossz címre kapcsolódik. Az 
idempotencia az ismétlés tulajdonsága; a helyességet a követelményhez viszonyítjuk. A kettőt 
együtt, de külön állítással bizonyítjuk.
Ansible • Állapot • Idempotencia • Működési bizonyíték 11

### Jegyzet – 12. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
10. Egy fájl kezelésének értelmezett próbája
A 7. fejezet teljes playbookját tekintsük site.yml forrásnak. A próba kiindulópontja egy saját, 
előre ellenőrzött oktatási fájlútvonal. Az első cél annak megfigyelése, hogy az előrejelzés, a 
valódi alkalmazás és az ismétlés eltérő kérdésre válaszol.
TERMINÁL · BASH
ansible-playbook -i localhost, site.yml --check --diff
ansible-playbook -i localhost, site.yml
ansible-playbook -i localhost, site.yml
Hiányzó fájlnál a támogatott copy task check módban várható változást jelez, de nem hozza 
létre az állományt. Az első normál futás létrehozza. A második normál futás ugyanazzal a 
bemenettel már nem igényel változtatást. Ha a fájl korábban pontosan megfelelő volt, az első 
normál futás is lehet változás nélküli. [3]
Tartalom, sorvég és jogosultság
A YAML content: | blokk a benne megadott szöveget valódi sortörésekkel kezeli. Ez nem 
azonos egy egyszeres idézőjeles szövegben leírt \n karakterpárral. Az egyszeres idézés nem 
alakítja ezt automatikusan sorvéggé. Egy konfigurációs parser számára ez a különbség fontos 
lehet, még ha terminálon elsőre hasonlónak is tűnik a szöveg.
A mode: "0644" idézett érték egyértelmű jogosultságleírás: a tulajdonos írhat és olvashat, a 
csoport és mások olvashatnak. Ez nem univerzálisan jó beállítás. Titkot tartalmazó fájlnál túl 
tág lehet; más esetben a célfolyamat csoporthoz tartozását is vizsgálni kell. Az idézés az érték 
típusának félreértelmezését segít elkerülni, nem a jogosultság szakmai megválasztását végzi 
el.
A forrás szerint megfelelő fájl sem bizonyítja, hogy a szolgáltatás ezt használja. Lehet másik 
konfigurációs útvonala, vagy még a régi értéket tarthatja memóriában. A fájlpróba ezért egy 
fontos, de nem utolsó ellenőrzési réteg.
Ansible • Állapot • Idempotencia • Működési bizonyíték 12

### Jegyzet – 13. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
11. Parancs, mellékhatás és változásjelzés
A command modullal programot indítunk argumentumokkal; a shell a parancsot shellen 
keresztül értelmezi. Pipe, átirányítás és egyéb shell-funkció szükségessége indokolhatja az 
utóbbit. Ha nincs ilyen igény, az explicit program és argumentumlista könnyebben 
áttekinthető. A parancs eredményének állapotkezelési jelentését azonban nekünk kell 
tisztázni. [6–7]
Az alábbi taskrészlet szándékosan hibás idempotencia szempontjából:
YAML · KONFIGURÁCIÓ
- name: Misleading change reporting
  ansible.builtin.shell:
    cmd: echo configured >> /tmp/ansible-append-example.conf
  changed_when: false
Minden tényleges futás újabb sort írhat. A changed_when: false ettől még a változásjelzést 
hamisra állítja. Nem futási feltétel, nem visszavonás és nem írásvédelem. A recap így 
megnyugtató lehet, miközben a fájl növekszik. Ráadásul egy változásértesítésre támaszkodó 
handler sem kapja meg a várt jelzést. [8]
Mikor helyes a changed_when használata?
Egy olvasó lekérdezés nem módosítja a rendszert, ezért indokolt lehet, hogy ne jelentsen 
változást. Egy egyedi adminisztrációs program pedig a kimenetében jelezheti, történt-e 
állapotmódosítás; ebből pontos feltételt lehet képezni. A feltételnek a program dokumentált 
jelentését kell tükröznie, nem a szebb összegzést kell szolgálnia.
A failed_when hasonlóan a hibajelzés értelmezését szabályozza. A nem nulla kilépési kód 
jelenthet hibát, de egyes összehasonlító programok külön kódot adnak az eltérésre. Ezeket a 
szerződés alapján kezeljük. Egy általános ignore_errors: true nem teszi helyessé a 
műveletet, csupán folytatást engedhet a hiba után.
A guard ereje és határa
A creates és removes létezési feltételhez kötheti egy parancs futását. Hasznos lehet egy 
egyszeri előállításnál. Ha viszont a fájl már létezik, de hibás tartalmú, a puszta 
létezésvizsgálat nem elég a javításhoz. A jó guard azt a tulajdonságot vizsgálja, amelynek 
teljesülésére tényleg támaszkodunk.
Egy változtatási jelzőfájl sem helyettesíti automatikusan az alkalmazott verzió vagy a 
konfiguráció ellenőrzését. Ha a jelző megmarad, miközben az eredmény sérül, a folyamat 
tévesen késznek tekintheti a feladatot. Ezért a dedikált állapotmodult részesítjük előnyben, ha
a kezelt tulajdonságot megfelelően le tudja írni.
Ansible • Állapot • Idempotencia • Működési bizonyíték 13

### Jegyzet – 14. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
12. Változók, sablonok és újrafelhasználás
Ugyanaz a konfigurációs logika több környezetben is használható, miközben a port, a 
naplózási szint vagy a kiszolgálók listája eltér. A változók elválasztják a művelet szerkezetét a 
környezeti adatoktól. Ettől a kód rövidebb lehet, de a tényleges érték eredete kevésbé 
láthatóvá is válhat, ha túl sok helyen írjuk felül. [9]
A group_vars csoporthoz, a host_vars egy hosthoz rendelhet adatot. Emellett play-, role- és 
futásidejű változóforrások is léteznek. A precedencia szabályai döntik el, melyik érték 
érvényesül. Nem érdemes egy leegyszerűsített háromszintes ábrát teljes szabályként kezelni; 
a konkrét forrást és felülírást vizsgáljuk.
A forrás ismerete többet ér, mint a meglepetés magyarázata
Egy futásidejű extra vars érték magas elsőbbségű felülírás lehet. Ha a Gitben 8080-as port 
látszik, a parancssor viszont mást ad át, a forrásfájl önmagában nem magyarázza a futást. A 
fontos bemeneteket és a meghívás módját ezért a változtatás dokumentációjához kapcsoljuk. 
Titkot viszont nem írunk ki pusztán azért, hogy minden érték látható legyen.
A template egy sablon és bemenetek alapján állít elő céltartalmat. Egy egyszerű Jinja-részlet 
például port={{ service_port }} alakú lehet. A sablon olvashatósága mellett a renderelt fájlt 
is ellenőrizzük: egy helyesen kiértékelt szöveg a célprogram számára még lehet érvénytelen 
konfiguráció. [4]
A role összetartozó feladatokat, változókat, sablonokat és handlereket rendezhet 
újrafelhasználható egységbe. Jó határa egy érthető felelősség és világos bemeneti szerződés. 
Ha a role sok rejtett külső változót vár vagy váratlanul egész gépet alakít át, nehezebb 
biztonságosan újrahasználni. A strukturálás a felelősséget tegye láthatóvá, ne csak több 
könyvtárat hozzon létre. [10]
Ansible • Állapot • Idempotencia • Működési bizonyíték 14

### Jegyzet – 15. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
13. Check és diff: előrejelzés korlátokkal
A --check azt kéri az Ansible-től, hogy a támogatott feladatoknál alkalmazás nélkül jelezze a 
várható változást. A --diff az erre képes moduloknál előtte–utána különbséget mutat. A két 
kapcsoló együtt hasznos a tervezett fájlmódosítás áttekintésére, de nem minden feladatot 
modellez teljesen. [11]
TERMINÁL · BASH
ansible-playbook -i inventory.ini site.yml \
  --check --diff --limit web01
A web01 itt egy meglévő inventoryhostot jelölő példa. A szűkítés segít olvasható mennyiségű 
kimenetet kapni. A diffben a jelentést keressük: mely beállítás miért változik, a törölt rész 
szükséges-e, a célfájl valóban a kijelölt feladathoz tartozik-e.
A kihagyás nem sikeres ellenőrzés
Egy check módot nem támogató task kimaradhat. Egy későbbi task az előző futásának 
eredményét használná, de a szimulációban más információ áll rendelkezésre. A „nem láttunk 
hibát” ezért lehet a hiányos megfigyelés következménye. A kimenetben a skipped és changed 
eredményeket is értelmezni kell.
A task szintű check_mode: false normál végrehajtást kérhet check futás közben is. Ez indokolt
lehet egy biztosan olvasó lekérdezésnél, de rossz helyen valódi módosítást okozhat. A 
playbookot ismerni kell ahhoz, hogy a check mód hatását helyesen ítéljük meg.
Miért nem ugyanaz, mint egy mentett terv?
Az Ansible check kimenete nem olyan mentett műveletterv, amelyet a következő normál futás
változatlanul végrehajt. A következő futás ismét kiértékeli a környezetet. Közben 
megváltozhat a fájl, a csomagforrás vagy a célpontlista. A check az előzetes megértést 
támogatja; az alkalmazás és az utóellenőrzés külön lépés marad.
A diff titkos tartalmat is megmutathat. Egy hozzáférési adatot tartalmazó fájl esetén a teljes 
különbség nyilvános naplóba küldése hibás döntés. Az olvashatóságot és az adatvédelmet 
feladatonként kell összehangolni, nem globálisan minden kimenetet elrejteni vagy mindent 
kiírni.
Ansible • Állapot • Idempotencia • Működési bizonyíték 15

### Jegyzet – 16. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
14. Négy ellenőrzési réteg
A különböző ellenőrzések eltérő hibákat találnak meg. A syntax check azt vizsgálja, 
értelmezhető-e a playbook szerkezete a rendelkezésre álló környezetben. A lint további 
szabályokat alkalmaz a kódra. Ezek olcsó és hasznos szűrők, de nem kapcsolódnak végig a 
szolgáltatás felhasználói útjához. [12]
TERMINÁL · BASH
ansible-playbook -i inventory.ini site.yml --syntax-check
ansible-lint site.yml
A következő réteg a check/diff: előre próbáljuk megérteni a hatást. Ezután jön a valódi futás, 
amely már a célrendszert módosítja. Az azonos bemenetű ismétlés a kezelt állapot 
stabilitásáról ad információt. Végül a működési próba a követelményhez tartozó tényleges 
viselkedést vizsgálja.
Réteg Kérdés Tipikus ellenpélda
Szintaxis és lint Értelmezhető és következetes a leírás? Szintaktikailag jó, de rossz hostot célzó play.
Előrejelzés Mit várunk a változtatástól? Check módban kihagyott, fontos parancs.
Végrehajtás és ismétlés Alkalmazható és stabil az állapot? Stabil, de hibás konfiguráció.
Működés A felhasználó az elvárt eredményt kapja? Élő folyamat, de hibás kérésútvonal.
Az ellenőrzések nem egyszerűen erősségi sorrendbe állított helyettesítők. A klienspróba 
például nem mondja meg, hogy fölöslegesen újraírtunk-e minden fájlt. A változás nélküli 
recap nem mondja meg, hogy helyes-e a válasz tartalma. A teljes képhez több nézőpont kell.
Egy hiba javításakor ugyanazt a próbát ismételjük meg, amely előzőleg kimutatta a hibát. Ha 
a kezdeti tünet rossz válasz volt, a javítás bizonyítéka ne csak egy syntax check legyen. Ezzel 
elkerülhető, hogy a vizsgálat végén egy könnyebb, de más kérdésre válaszoló sikerjelet 
fogadjunk el.
Ansible • Állapot • Idempotencia • Működési bizonyíték 16

### Jegyzet – 17. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
15. Handler: a változás és a következmény 
összekapcsolása
Gyakori igény, hogy konfigurációváltozás után egy szolgáltatás töltse újra a beállításait. 
Felesleges lehet ezt minden futáskor megtenni. A handler olyan task, amelyet egy 
megváltozott feladat értesíthet a notify segítségével. Ha több task ugyanazt a handlert 
értesíti, az értesítések az adott végrehajtási ciklusban összevonódhatnak. [13]
A következő részlet egy megfelelő Linux-szolgáltatáskörnyezetben értelmezhető. Nem önálló 
telepítő: feltételezi az Nginxet, a sablon létezését, a szülőkönyvtárat és a szükséges 
jogosultságot.
YAML · KONFIGURÁCIÓ
tasks:
  - name: Render the managed virtual host
    ansible.builtin.template:
      src: web.conf.j2
      dest: /etc/nginx/conf.d/web.conf
      mode: "0644"
    notify: Reload nginx
handlers:
  - name: Reload nginx
    ansible.builtin.service:
      name: nginx
      state: reloaded
A state: reloaded műveleti igény, nem a state: started egyszerű megfelelője. A reload 
támogatása a szolgáltatástól és a backendtől függ. Ezért a handlerben is a konkrét működési 
modellt kell ismernünk. A cél az indokolt alkalmazás, nem a minden áron elkerült restart.
Mikor fut a handler?
Alapértelmezés szerint a handlerek a megfelelő play-szakasz végén futnak; nem feltétlenül 
közvetlenül a notify után. Ha még előtte teszteljük az új viselkedést, könnyen a régi állapotot 
mérjük. A meta: flush_handlers indokolt helyen korábban lefuttathatja az addig értesített 
handlereket, de a végrehajtási sorrendet ezzel tudatosan módosítjuk.
Az értesítés a task változásjelzésére támaszkodik. Ha valódi fájlmódosítás mellett hamisra 
állítjuk a changed eredményt, a kívánt következmény elmaradhat. Ez újabb ok arra, hogy a 
jelentést ne kozmetikázzuk: a rendszer további lépései döntést hozhatnak belőle.
Ansible • Állapot • Idempotencia • Működési bizonyíték 17

### Jegyzet – 18. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
16. A konfiguráció érvényessége és aktív 
állapota
Egy fájl négy különböző értelemben lehet „jó”. Megfelelhet a sablonnak, lehet szintaktikailag 
érvényes a célprogram számára, be lehet töltve a folyamatba, és eredményezhet helyes üzemi
viselkedést. Ezek nem automatikusan következnek egymásból.
A template validate paramétere a végleges helyre telepítés előtt egy ideiglenes fájlon 
futtathat ellenőrző programot. A parancsnak a %s helyén kell fogadnia ezt az útvonalat. Az 
ellenőrző program és argumentumai a célformátumtól függenek; a mechanizmus nem 
általános shell-pipeline. [4]
Az ellenőrző parancs környezete számít
Egy részkonfigurációt nem feltétlenül lehet teljes konfigurációként validálni. Ha egy állomány
más fájlokra hivatkozik, az ellenőrző programnak a megfelelő összefüggésben kell látnia őket.
Egy olyan vizsgálat, amely véletlenül a régi konfigurációt olvassa, hamis biztonságérzetet 
adhat.
A sikeres validálás után a fájl telepíthető, majd az értesített handler alkalmazhatja az új 
beállítást. Ekkor még külön működési próba szükséges. Egy új upstream-cím szintaktikailag 
teljesen szabályos lehet, miközben a célja nem érhető el. A konfigurációs parser nem 
helyettesíti a hálózati és alkalmazási vizsgálatot.
A fájl és a folyamat szétcsúszhat
Ha egy korábbi task módosította a fájlt, de egy későbbi hiba miatt a handler nem futott le, a 
lemez és a folyamat más változatot képviselhet. A következő futásban a fájl már egyezhet a 
forrással, így új változásértesítés sem biztos, hogy keletkezik. Ilyenkor a fájl további átírása 
helyett az alkalmazási lépés elmaradását kell megérteni. [8]
A force_handlers egyes ilyen helyzetekben módosíthatja a végrehajtást, de nem általános 
helyreállító kapcsoló. Az elérhetetlen gépet nem teszi elérhetővé, és egy rossz konfiguráció 
kényszerített alkalmazása sem jó cél. A handler futtatásának indokoltságát a megfigyelt 
állapotból vezetjük le.
Ansible • Állapot • Idempotencia • Működési bizonyíték 18

### Jegyzet – 19. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
17. Működési bizonyíték: fájl, folyamat, 
felhasználó
A fájlpróba a tartalmat és metaadatokat vizsgálja. A folyamatpróba azt, hogy a szolgáltatás 
fut-e, és milyen beállítást használ. A felhasználói próba a szolgáltatás útját járja végig. A 
három nézőpont egymást erősíti, és hiba esetén segít szűkíteni a keresést.
HTTP-szolgáltatásnál az ansible.builtin.uri válaszkódot vizsgálhat és a válasz tartalmát is 
visszaadhatja. A register a task eredményét változóba menti, az assert pedig kifejezett 
állításokat ellenőrizhet. Így az elvárás végrehajtható formában jelenik meg. [14–15]
Az alábbi taskrészlet szemléltető. A service_url előre megadott, valóban ellenőrizni kívánt 
URL; a szolgáltatás JSON-válaszában environment mezőt feltételezünk.
YAML · KONFIGURÁCIÓ
- name: Request the service from the controller
  ansible.builtin.uri:
    url: "{{ service_url }}"
    status_code: 200
    return_content: true
  delegate_to: localhost
  register: response
- name: Verify the expected environment
  ansible.builtin.assert:
    that:
      - response.json.environment == "staging"
A delegate_to: localhost miatt a kérés a vezérlőgépről indul. Ez nem feltétlenül azonos a 
végfelhasználó hálózati nézőpontjával, de megnevezett és reprodukálható mérési hely. Az itt 
feltételezett JSON-feldolgozáshoz a válasznak a modul által felismerhető JSON-tartalomként 
kell érkeznie. Hiányzó mező vagy rossz környezetérték ne legyen csendben elfogadott siker. 
[16]
Az URI-próba normál végrehajtásra szánt ellenőrzés, nem check módú szolgáltatásszimuláció.
A próba időzítése is számít: a handler után, az indulási időt figyelembe véve végezzük. 
Indokolt esetben korlátozott újrapróbálkozás kell, ismert időhatárral. A végtelen várakozás 
elrejti, hogy a kívánt állapot nem jött létre.
Ansible • Állapot • Idempotencia • Működési bizonyíték 19

### Jegyzet – 20. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
18. Drift és részleges hibák
Drift akkor keletkezik, amikor a tényleges állapot eltér a kijelölt kívánt állapottól. Okozhatja 
kézi beavatkozás, másik automatizmus vagy külső változás. A kézzel módosított konfiguráció 
például egy ideig megoldhat egy üzemi problémát, de a következő futás visszaállíthatja a régi 
forrást. Ezért előbb azt kell eldönteni, melyik állapot helyes.
A drift észlelése nem feltétlenül jelent automatikus visszaírást. Ha a forrás elavult, annak 
javítása lehet indokolt. Ha a külső változtatás téves, a deklaráció alapján helyreállíthatunk. A 
döntéshez a módosítás okát és a szolgáltatás elvárását ismerni kell. A „Gitben ez van” fontos 
információ, de nem tesz minden régi értéket örökké helyessé.
A futás időpontja a működési modell része
Az egyszer elindított Ansible-playbook nem folyamatos vezérlő. A későbbi eltérést csak egy 
újabb futás vagy más megfigyelés észleli. Az ütemezés külön üzemeltetési döntés: milyen 
gyakran vizsgálunk, mikor javítunk, és milyen változtatás igényel előzetes felülvizsgálatot?
Egy túl sűrű, automatikusan visszaíró folyamat elnyomhat egy sürgős kézi beavatkozást. Egy 
túl ritka vizsgálat hosszú ideig hagyhatja fenn az eltérést. A helyes ritmust a szolgáltatás 
igénye, a változtatások természete és a rendelkezésre álló jelzések alapján választjuk meg.
Részleges futás után ne találgassunk
Egy többhostos futásban lehet, hogy néhány gép elkészült, mások hibáztak vagy 
elérhetetlenek voltak. Nem szabad egyetlen globális mondattal leírni az állapotot. Hostonként 
kell azonosítani, melyik lépésig jutottunk, megtörtént-e az alkalmazás, és milyen adat 
változott.
A block, rescue és always struktúrák segíthetnek a hibakezelési és lezárási feladatok 
szervezésében. Ettől a playbook nem lesz automatikus tranzakció, és nem minden hibatípus 
vezet ugyanabba a helyreállítási ágba. Például az elérhetetlenség más helyzet, mint egy 
végrehajtott task hibája. A részleges állapot kezelését külön meg kell tervezni. [17]
Ansible • Állapot • Idempotencia • Működési bizonyíték 20

### Jegyzet – 21. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
19. Hatókör, fokozatos bevezetés és megállás
A változtatás hatása nemcsak attól függ, mit teszünk, hanem attól is, hány rendszeren és 
milyen sorrendben tesszük. Egyetlen host hibája kezelhető lehet, miközben ugyanaz a hiba az
összes példányon szolgáltatáskiesést okoz. A célpontszűkítés és a kötegelés a hatás kézben 
tartásának eszköze.
A --limit a kiválasztott hostkört szűkíti. A play serial beállítása azt szabályozhatja, hogy a 
hostok milyen kötegekben haladjanak végig a playen. Egy serial: 1 a megfelelő playben 
egyhostos kötegeket jelent. Ez jól szemlélteti a fokozatosságot, de önmagában nem garantál 
kiesésmentességet. [18]
A próba döntést válasszon el
A fokozatos bevezetés logikája: kis körön módosítunk, ellenőrizzük az elvárt működést, és 
csak az eredmény alapján lépünk tovább. Ha a próba kizárólag azt nézi, hogy fut-e a folyamat,
az üzemi hiba így is továbbterjedhet. A kapuhoz olyan megfigyelés kell, amely a változtatás 
valódi kockázatára érzékeny.
A kötegméret kapacitási döntés is. Ha túl sok példányt veszünk ki egyszerre, a megmaradó 
gépek túlterhelődhetnek. Ha a példányok közös adatbázis-sémát használnak, az új és régi 
változat együttélését is vizsgálni kell. A hostszintű sorrend nem oldja meg automatikusan a 
rendszerszintű függőségeket.
A megállási feltételt előre rögzítsük: mely hibára, milyen arányra vagy szolgáltatási tünetre 
szakítjuk meg a bevezetést? Az Ansible hibakezelési beállításai, például az any_errors_fatal 
és a max_fail_percentage, eltérő végrehajtási szabályokat adnak. Használatuk előtt a 
kötegekre és hostokra vonatkozó jelentést is érteni kell; ne másoljunk be küszöböt 
magyarázat nélkül. [8, 18]
Ansible • Állapot • Idempotencia • Működési bizonyíték 21

### Jegyzet – 22. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
20. Jogosultság, titok és napló
A kapcsolati felhasználó és az emelt jogosultság külön kérdés. Lehet, hogy egy gépet 
korlátozott felhasználóval érünk el, de egy rendszerkonfiguráció telepítéséhez 
jogosultságemelés kell. A become ennek végrehajtását kéri. Nem a célgépet választja ki, és nem 
indokolja automatikusan az egész play teljes jogú futását. [19]
A szükséges jogosultságot a feladathoz rendeljük. Egy rendszerkönyvtárba írás és egy 
nyilvános HTTP-válasz ellenőrzése eltérő igény. Ha minden művelet ugyanazzal a magas 
jogosultsággal fut, nehezebb észrevenni a túl széles hatást, és a hibák következménye is 
nagyobb lehet.
A titkosított tárolás nem a teljes védelem
Az Ansible Vault titkosítva tárolhat érzékeny adatot. Futás közben azonban a rendszernek fel 
kell oldania azt, hogy használni tudja. A titok megjelenhet egy rosszul megírt debug taskban, 
parancssori argumentumban vagy külső naplóban. A tárolási védelem ezért csak az adat 
életútjának egyik szakasza. [20]
A no_log: true az adott task kimenetének elrejtésével segít csökkenteni a szivárgást. A diff: 
false a különbség megjelenítését tiltja. Ezeket indokolt helyen használjuk, és ne írjuk ki 
később másik taskban ugyanazt az érzékeny értéket. A titkot elfedő jelzés mellett maradjon 
olyan nem érzékeny információ, amelyből a művelet sikere vizsgálható. [21]
A napló célja a megértés
A túl kevés napló ellehetetlenítheti a hiba feltárását, a túl sok pedig adatot szivárogtathat és 
elrejtheti a fontos jelet. A cél a szükséges bizonyíték: célpont, feladat, időpont, eredmény és 
releváns, biztonságosan közölhető állapot. A titok értéke többnyire nem ilyen bizonyíték.
AI-val végzett elemzésnél ugyanez érvényes. Teljes konfiguráció vagy futási napló helyett 
gyakran elegendő egy kiválasztott, titoktalanított részlet és a megfigyelés leírása. Az agentnek 
nem kell hozzáférnie mindenhez ahhoz, hogy hasznos hipotézist adjon.
Ansible • Állapot • Idempotencia • Működési bizonyíték 22

### Jegyzet – 23. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
21. Mutable és immutable megközelítés
Mutable működésben a meglévő példány állapotát módosítjuk. Csomagot frissítünk, fájlt 
cserélünk vagy szolgáltatást állítunk át. Immutable megközelítésben inkább új, verziózott 
futtatási egységet építünk, majd a példányt cseréljük. A döntés központi kérdése: mi a 
változtatás és a visszatérés egysége?
Az immutable modell csökkentheti a kézzel alakult gépek közti eltérést. Ha ugyanabból az 
azonosított image-ből indulnak, jobban követhető az alapjuk. Ettől még a futásidejű 
bemenetek, külső függőségek és tartós adatok eltérhetnek. Az image-azonosság nem jelent 
teljes rendszerazonosságot.
Szempont Mutable Immutable
Módosítás egysége Meglévő példány tulajdonságai. Új verzió és példánycsere.
Jellemző vizsgálat Mi változott a gépen, és betöltődött-e? Melyik image és bemenet fut az új példányon?
Visszatérés Korábbi konfiguráció és szükséges állapot visszaállítása. Korábbi futtatási verzió új példánya, kompatibilitási vizsgálattal.
Tartós adat Külön kezelendő. Ugyancsak külön kezelendő.
A két modell együtt is használható. Ansible például image-építéskor hozhat létre 
gépkonfigurációt, a kész image pedig később cserélhető egységként telepíthető. Más 
rendszerben a hosszú életű gépek bizonyos beállításait folyamatosan konfigurációkezeléssel 
tartják kézben. Az eszköz neve helyett az életciklust vizsgáljuk.
Miért nem automatikus a rollback?
Egy korábbi image visszatelepítése nem alakítja vissza magától az új adatbázissémát. Egy régi 
konfiguráció nem von vissza egy elküldött üzenetet vagy külső API-műveletet. A visszaállítás 
ezért a kódon túl az adat és a mellékhatás kérdése is.
Hasznos előre megnevezni a kompatibilitási ablakot: használhatja-e a régi program az új 
adatot, és fordítva? A mentésből helyreállítás lehet szükséges, de annak időigénye és 
adatvesztési következménye is van. A „visszatesszük az előző verziót” csak akkor teljes terv, 
ha a rendszer többi részére is érvényes.
Ansible • Állapot • Idempotencia • Működési bizonyíték 23

### Jegyzet – 24. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
22. Az AI szerepe a konfigurációkezelésben
Az AI gyorsan készíthet első playbookvázlatot, összehasonlíthat modulokat és segíthet a hiba 
lehetséges okainak felsorolásában. Különösen hasznos lehet egy túl általános követelmény 
pontosításában: mely host, mely fájl, milyen jogosultság és milyen sikerjel tartozik a 
feladathoz? A javaslat azonban nem futási bizonyíték.
Jó feladatleírás az agentnek
Egy használható kérés megadja a kívánt állapotot, a megengedett változtatást és az 
ellenőrzést. Például: „A megadott csoport gépein ez a fájl legyen ilyen tartalmú; csak a role 
feladatait és sablonját módosíthatod; először készíts diffet és ellenőrzési tervet.” Ebből az 
agent jobban érti a feladat határát, mint abból, hogy „javítsd meg az automatizálást”.
Az első válasz értékelésénél különösen nézzük meg a célpontot, a modulválasztást és a 
mellékhatást. Indokolt-e a shell? Miért kell become? Nem rejti-e el a hibát az ignore_errors? 
Valódi állapotot tükröz-e a changed_when? A handler mikor fut, és utána mi igazolja az 
eredményt?
Ezek nem tiltólista-elemek. Mindegyik eszköznek lehet helye. A kérdés az indok és a 
bizonyíték. Egy biztosan olvasó parancsnál a changed_when: false helyes lehet; egy minden 
alkalommal író parancsnál ugyanaz a sor félrevezető.
Kérjünk cáfoló próbát is
A jó diagnózis nemcsak megmagyarázza a tünetet, hanem megmondja, milyen megfigyelés 
cáfolná. Ha a hipotézis szerint a folyamat régi konfigurációt használ, a betöltött állapot vagy a
reload utáni változatlan tünet próbára teszi az állítást. A cáfolhatóság segít elkerülni, hogy 
egy tetszetős magyarázatnál megálljunk.
A javítás legyen a bizonyított okhoz mérten kicsi. Ha egy kimaradt értesítés a probléma, nem 
indokolt az egész role átírása. A diffet és a futtatást a felhasználó értékeli, majd az eredeti 
hibát kimutató próbát ismétli meg. A modell megfogalmazása helyett ekkor már a rendszer 
viselkedésére támaszkodunk.
Ansible • Állapot • Idempotencia • Működési bizonyíték 24

### Jegyzet – 25. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
23. Egy teljes változtatás gondolatmenete
Tegyük fel, hogy egy szolgáltatás naplózási szintjét kell módosítani több hoston. Először 
megállapítjuk, mely környezet érintett, ki kezeli a konfigurációt, és miért szükséges a 
változtatás. Megnézzük az aktuális forrást és a tényleges állapotot. Nem kezdünk azzal, hogy 
minden gépen kézzel átírjuk a fájlt.
Ezután kis forrásmódosítást készítünk. Ellenőrizzük a változó értékének eredetét, a sablon 
renderelt tartalmát és az esetleges újratöltés módját. A syntax és lint után egy kiválasztott 
célpontra check/diff következik. A diffben azt keressük, hogy valóban csak az indokolt 
beállítás változik-e.
A normál futás után három kérdés marad
A fájl a várt tartalmú és hozzáférésű lett? A folyamat alkalmazta? A szolgáltatás továbbra is a 
követelmény szerint működik? A logszintváltásnál ez lehet célzott naplómegfigyelés és egy 
változatlanul sikeres kliensművelet együtt. A működési próba a megőrzendő tulajdonságokra 
is figyel.
Az újrafuttatásnak azonos releváns bemenetek mellett nem kell újabb módosítást okoznia. Ha
mégis változtat, megvizsgáljuk, dinamikus bemenet, külső drift vagy rossz állapotmodell 
okozza-e. A változásjelzés kikapcsolása nem vizsgálat és nem javítás.
Sikeres kis körű próba után a változtatás kiterjeszthető a többi célpontra a választott 
megállási feltételekkel. Hiba esetén rögzítjük a részleges állapotot, és az előre átgondolt 
helyreállítási utat használjuk. A végső feljegyzésben szerepeljen a forrásváltozás, a 
célkörnyezet, a fontos futási eredmény és a működési próba.
Megfigyelés  › Minimális változás  › Ellenőrzés
A javítás akkor tekinthető bizonyítottnak, ha az eredeti tünet megszűnt, és a megőrzendő tulajdonságok is 
teljesülnek.
Ezt a gondolatmenetet más eszközökkel is követhetjük. A hét tartós tudása a felelősségi határ, 
a kívánt állapot, a tényleges mellékhatás és a megfelelő bizonyíték összekapcsolása. Az 
Ansible ehhez ad konkrét, olvasható és automatizálható eszköztárat.
Ansible • Állapot • Idempotencia • Működési bizonyíték 25

### Jegyzet – 26. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
24. Önellenőrzés magyarázott válaszokkal
Kérdések
1. Mi a különbség a provisioning és a konfigurációkezelés között?
2. Miért problémás, ha ugyanazt a fájlt két automatizmus kezeli?
3. Mit jelent az Ansible agent nélküli működése, és mit nem jelent?
4. Mi a különbség az inventorynév és az ansible_host között?
5. Miért nem jogosultsági védelem a --limit?
6. Miben segít a teljes modulnév és az ansible-doc?
7. Lehet-e idempotens egy hibás konfiguráció?
8. Mitől változtathat indokoltan egy második futás?
9. Miért nem javítja meg az append parancsot a changed_when: false?
10. Mikor nem elég a creates feltétel?
11. Miért különbözik a YAML | blokk az egyszeres idézésben szereplő backslash-n értéktől?
12. Mit nem bizonyít a sikeres check mód?
13. Miért nem azonos az Ansible check kimenete egy mentett végrehajtási tervvel?
14. Mikor értesül és mikor fut le egy handler?
15. Hogyan lehet új a fájl, miközben régi állapot szerint működik a szolgáltatás?
16. Miért nem elég csak a HTTP 200 kódot ellenőrizni?
17. Miért nem oldja meg a serial: 1 önmagában a biztonságos bevezetést?
18. Miben különbözik a Vault, a no_log és a become szerepe?
19. Miért nem teljes rollbackterv egy korábbi image visszatelepítése?
20. Milyen bizonyíték alapján fogadható el az AI javítási javaslata?
Ansible • Állapot • Idempotencia • Működési bizonyíték 26

### Jegyzet – 27. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
Magyarázott válaszok – állapot és eszközök
1. Provisioning és konfiguráció. A provisioning elsősorban az erőforrások létét és 
kapcsolatát kezeli; a konfigurációkezelés az elérhető rendszer kívánt beállításait. Egy virtuális
gép létrejötte nem bizonyítja, hogy a szükséges szolgáltatás megfelelően be van állítva rajta. A
rétegek határa tudatos döntés, és az eszközök képességei átfedhetnek.
2. Két kezelő konfliktusa. Ha eltérő kívánt állapotot írnak elő, minden futás visszaírhatja a 
másik módosítását. Ebből ismétlődő változás és nehezen magyarázható állapot keletkezik. A 
megoldás az egyértelmű felelősség vagy a szabályozott átadás, nem az egyik eszköz 
változásjelzésének elrejtése.
3. Agent nélküli működés. A szokásos SSH-alapú modell nem igényel állandó Ansible-
ügynököt a célgépen. Kapcsolat, jogosultság és megfelelő futtatási környezet viszont kellhet. 
Sok Linux-modul Pythont igényel. Az „agent nélküli” nem azt jelenti, hogy a célgépen semmi 
nem fut, és nem az LLM-agent használatáról szól.
4. Logikai név és cím. Az inventorynév a host azonosítója a leírásban; az ansible_host a 
csatlakozáshoz használt címet adhatja. Így a web01 név stabil maradhat, miközben a cím 
változik. Hibakereséskor mindkettőt ismerni kell, különben könnyen másik gépet vizsgálunk, 
mint amelyiket módosítottuk.
5. A limit határa. A kapcsoló a futás célpontjait szűkíti, de nem tiltja meg önmagában más 
gép kezelését. A valódi hozzáférést a hitelesítés, a jogosultság és a végrehajtási környezet 
szabályozza. A limit ettől még hasznos a véletlenül nagy hatókör csökkentésére.
6. Modulnév és dokumentáció. A teljes név egyértelműen jelöli a gyűjteményt. Az ansible-
doc a telepített környezet modulparamétereit és korlátait segít megismerni. Ez csökkenti a 
névütközés és a feltételezés kockázatát, de a konkrét célállapot helyességét továbbra is 
nekünk kell megítélni.
Ansible • Állapot • Idempotencia • Működési bizonyíték 27

### Jegyzet – 28. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
Magyarázott válaszok – ismétlés és előrejelzés
7. Stabilan hibás állapot. Igen. Egy rossz portot tartalmazó fájl ismételten változatlan 
maradhat, miközben a szolgáltatás nem működik. Az idempotencia az ismétlés tulajdonsága, 
a helyesség az elvárt viselkedéshez való viszony. Ezért a változás nélküli futás mellé 
működési próba kell.
8. Indokolt új változás. Megváltozhatott a bemenet, megjelenhetett új csomagverzió, vagy 
valaki kívülről módosíthatta a kezelt állapotot. Ilyenkor a javítás vagy frissítés nem az 
idempotencia hibája. Az összehasonlításnál meg kell nevezni, mely feltételeket tekintettük 
változatlannak.
9. Elrejtett append. A changed_when a jelentést módosítja, nem a parancs mellékhatását. A 
fájl tovább nőhet, a recap mégis changed=0 lehet. Ráadásul a változásra váró handler 
elmaradhat. A tényleges tartalmat és a futási feltételt kell javítani, nem a tünetet jelentő 
számot.
10. A creates korlátja. Ha a fájl létezik, de hibás vagy elavult, a létezési feltétel már 
megállíthatja a parancsot. Ez egyszeri előállításnál lehet megfelelő, általános 
tartalomkezelésnél nem. A guardnak a feladat állapotszerződését kell tükröznie.
11. Sorvég és karakterpár. A blokk skalár valódi sortörést tartalmazhat. Az egyszeres 
idézőjeles backslash-n literális karakterpár marad. A két fájl bájtjai és a program általi 
értelmezése eltérhet. A formázás ezért nem puszta esztétikai kérdés; érdemes a tényleges 
tartalmat vizsgálni.
12. A check bizonyítási határa. Nem bizonyít teljes végrehajtást vagy helyes szolgáltatást. 
Egy task kimaradhat, a függő logika nem feltétlenül modellezhető teljesen, és kifejezett 
kivétellel valódi végrehajtás is történhet. A kimenetet a modul támogatásával és a playbook 
szerkezetével együtt értelmezzük.
13. Újraértékelés. A normál Ansible-futás újra vizsgálja a környezetet, nem a korábbi check 
kimenetét alkalmazza változatlan műveleti csomagként. A két időpont között az állapot és a 
bemenet is változhat. Ezért az előrejelzés után sem maradhat el az alkalmazás utáni 
ellenőrzés.
Ansible • Állapot • Idempotencia • Működési bizonyíték 28

### Jegyzet – 29. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
Magyarázott válaszok – működés és felelősség
14. Handler és értesítés. A notify az értesítő task changed eredményéhez kapcsolódik. A 
handler alapértelmezésben egy későbbi végrehajtási ponton fut, és több értesítés 
összevonódhat. Korábbi futtatást indokolt esetben flush_handlers kérhet. A teszt sorrendjét 
ehhez igazítjuk.
15. Lemez és memória eltérése. A fájl cseréje után elmaradhatott a reload, például hibás 
notify vagy későbbi taskhiba miatt. A következő futás már egyező fájlt lát, miközben a 
folyamat továbbra is a korábbi értéket használja. A betöltött állapot és a felhasználói 
viselkedés megfigyelése segít felismerni ezt.
16. A 200-as válasz határa. Rossz környezet vagy hibás tartalom is érkezhet 200-as kóddal. 
Ellenőrizzük a követelményhez kapcsolódó mezőt, tartalmat vagy mellékhatást, és nevezzük 
meg a mérési helyet. A távoli út és a célgépen belüli localhost-próba nem ugyanazt bizonyítja.
17. Kötegelés és biztonság. Az egyhostos köteg csökkenti az egyszerre érintett kört, de nem 
választ jó konfigurációt, nem biztosít kapacitást és nem oldja meg a verziók közti 
adatkompatibilitást. Érdemi próba, megállási feltétel és helyreállítási terv kell mellé.
18. Három eltérő feladat. A Vault a tárolt titkot védi, a no_log a task kimenetét korlátozza, a 
become a jogosultságemelést szabályozza. Egyik sem helyettesíti a másikat. A futás közben 
feloldott adatot és az utólagos debug kimenetet külön is kezelni kell.
19. Visszatérés és adat. Az előző image nem vonja vissza automatikusan az adatbázis-
migrációt vagy a külső mellékhatást. A régi programnak az aktuális adatokkal is együtt kell 
tudnia működni, vagy külön helyreállítás szükséges. A rollback sikerét ezért működési 
próbával és adatoldali feltételekkel együtt értelmezzük.
20. AI-javaslat elfogadása. A javaslatnak illeszkednie kell a megfigyelt okhoz, a diffnek a 
megengedett hatókörben kell maradnia, és az ellenőrzéseknek teljesülniük kell. A legerősebb 
bizonyíték az eredeti hibát kimutató próba sikeres megismétlése, a megőrzendő 
tulajdonságok ellenőrzésével. A magabiztos magyarázat önmagában kevés.
Ansible • Állapot • Idempotencia • Működési bizonyíték 29

### Jegyzet – 30. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
25. Fogalomtár és további tájékozódás
Fogalom Jelentés ebben a tananyagban
Provisioning Erőforrások létrehozása és életciklusuk kezelése.
Konfigurációkezelés A rendszer kijelölt tulajdonságainak kívánt állapotban tartása.
Inventory Hostok, csoportok és kapcsolódó adatok leírása vagy feloldott listája.
Playbook / play / task Automatizálási dokumentum, célzott végrehajtási egység és egyedi feladat.
Modul Egy művelet vagy állapot kezelését megvalósító Ansible-összetevő.
Collection Modulok, pluginok és kapcsolódó tartalmak terjesztési egysége.
Role Összetartozó konfigurációs feladatok és állományok szervezett egysége.
Idempotencia Azonos állapotátalakítás ismétlése nem okoz újabb állapotváltozást.
Konvergencia Közelítés a kijelölt kívánt állapothoz.
Drift Eltérés a tényleges és a kijelölt kívánt állapot között.
Check / diff Támogatott feladatok változás-előrejelzése és különbségmegjelenítése.
Handler / notify Változásra értesített feladat és az azt kiváltó kapcsolat.
Register / assert Eredmény eltárolása és kifejezett elvárás ellenőrzése.
Become Jogosultságemelés használata a végrehajtáshoz.
Mutable / immutable Meglévő példány módosítása, illetve új verzióval történő példánycsere.
Működési bizonyíték Megnevezett követelményt vizsgáló, értelmezett futási megfigyelés.
Ansible • Állapot • Idempotencia • Működési bizonyíték 30

### Jegyzet – 31. oldal

FELHŐ ÉS DEVOPS ALAPOK 10 / HALLGATÓI JEGYZET
Elsődleges források
A hivatkozások az Ansible hivatalos dokumentációjára mutatnak. A latest tartalma idővel 
változhat; konkrét projektnél a használt kiadáshoz tartozó leírást is ellenőrizzük. A források a
műszaki részletek visszakeresését szolgálják, a fejezetek saját magyarázatai pedig ezek 
értelmezését és a mérnöki döntéseket kapcsolják össze. Ellenőrzés: 2026. szeptember 24.
[1] Ansible telepítés, vezérlő- és célkörnyezet
[2] Inventory kialakítása
[3] ansible.builtin.copy
[4] ansible.builtin.template
[5] ansible.builtin.lineinfile
[6] ansible.builtin.command
[7] ansible.builtin.shell
[8] Hibakezelés, changed_when és failed_when
[9] Változók használata
[10] Role-ok szerkezete és használata
[11] Check és diff mód
[12] Ansible Lint használata
[13] Handlerek és értesítések
[14] HTTP-vizsgálat: ansible.builtin.uri
[15] Állítások: ansible.builtin.assert
[16] Delegálás és a végrehajtás helye
[17] Block, rescue és always
[18] Végrehajtási stratégiák és serial
[19] Jogosultságemelés: become
[20] Ansible Vault
[21] Naplózás és no_log
Ansible • Állapot • Idempotencia • Működési bizonyíték 31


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


