# Prompt elemzés

A fejlesztés során minden részben használtam AI-t.

Először létrehoztuk a konténerizált környezetet.

Majd megterveztem nagyjából, utána közösen véglegesítettük a MongoDB-t.

Majd igazából egyből az oldalakat kezdtük létrehozni, hogy lássuk folymaatosan, hogy működik az adatbázis. És akkor az oldal és a backend között végigvezettük a folyamatot. Ha végeztünk, új oldalba kezdtünk.

Sőt, a végén még a dokumentáció megírásában is tudott segédkezni az asszisztens.


---

Az alábbi lista konkrét idézetpárokat tartalmaz a `docs/prompts/readable` HTML-lé konvertált beszélgetésekből. (Az exportált json beszélgetéseket egy python fájl alakítja HTML-lé.) Minden pontnál szerepel a fájl neve, a user-idézet, az asszisztens válasza és a kezdő sorszám nagyjából.

Legjobbak:

1. jwt_and_middlewares_auto.hmtl

Tiszta kérések voltak, kielégítő válaszok. Először csak tervezés és felvesszük a kontextust, kiszűrjük mire van szükség és hogy egyre gondolunk-e, és utána végrehajtunk.

,,Helló! Jelenleg nem vagyon megelégedve a JWT-vel. Kérlek elemezd, és mondd el a véleményed, min lehetne javítani, és mi a hiba a jelenlegivel."

,,....A jelenlegi rendszer egy jó induló alap, de production szinthez a refresh lookup logikát mindenképp újra kell tervezni. Ez most a legnagyobb technikai és biztonsági kockázat. A második legfontosabb a refresh token rotáció és a JWT verify policy szigorítása.
Ha szeretnéd, következő lépésben adok egy konkrét, lépésenkénti refaktor tervet (adatmodell + endpoint változások), és akár azonnal be is építem a kódba...."

,,Kérlek csoportosítsd a problémákat aszerint, hogy ez egy nagyobb projektnek, vagy egy kis 3 hónapos egyetemi projektnek a problémája."

,,...**Kis, 3 hónapos egyetemi projektben is valódi probléma**
1.Refresh token keresés O(n) módon történik (minden jelölt user végigellenőrzése bcrypttel). Ez kevés usernél is rossz minta, és hamar belassul.
2.Refresh token nincs rotálva refresh híváskor. Tokenlopás esetén nő a kockázat.
3.Hibákban visszaküldött details mező (belső hibaüzenet szivárgás).
4.Refresh endpointre nincs külön rate limit (legalább alap védelem jó lenne)...
... Ha szeretnéd, következő körben adok egy minimál, 3 hónapos projektre optimalizált javítási sorrendet (mi az a 3-4 dolog, amit tényleg érdemes most megcsinálni)."

,,Javítsd a ki egyetemi projektet érintő problémákat. A bcrypt a jelszavak hasheléséhez kötelező, a webtokeneknél nem elvárás."

,,A kért javításokat most közvetlenül beépítem: gyorsítom a refresh token ellenőrzést, bevezetem a refresh token rotációt, leveszem a hibaszivárgást, és teszek refresh rate limitet. Utána ellenőrzöm, hogy maradt-e hiba a módosított fájlokban..."


2. create_db_gpt5.3-codex.html

A követelmények és elvárások vázolása után az AI egyből tudott készíteni egy használható MongoDB alapot, Mongoose könyvtárat is bevezette, hogy a későbbiekben egyszerűek legyenek a CRUD műveletek a szigorúbb ellenőrzései miatt.

,,Helló! Segítened kellene megterverzi az alkalmazáshoz az adatbázist. Jelenleg még csak a kontenerizált környezet áll rendelkezésre, semmi más..."

,,Szuper alapkövetelmény-lista, ebből már lehet stabil MongoDB adatmodellt tervezni.  
Az alábbi tervet úgy raktam össze, hogy jól illeszkedjen MEAN stackhez és később Mongoose-szal könnyen implementálható legyen..."


3. dishes_and_restaurant_pages_gpt5.3-codex.html

Ezzel a paranccsal az AI képességeit teszteltem, hogy képes lehet-e sok apróbb különböző feladatot elvégezni. És meglepő módon egész hamar tudta teljesíteni minden különleges kérésemet.

,,Egy kis észrevéte, a foods helyett jobban hangzik szerintem a dishes kifejezés, inkább erre cseréld le. 
Ezen felül ékezetes betűket használunk, pl az "Etelek Bongeszese" értelmetlen, helyesen ugye "Ételek Böngészése" lenne. 
Szeretnélek megkérni arra is, hogy hozz létre az éttermekhez teszteléshez menüket is, amikhez ugye konkrét ételeket kell majd hozzáadni. De a szükséges dolgokat megtralálod a server/models-ben. Ha úgy érzed valami hiányzik, vagy rosszul van megvalósítva, kérlek jelezd és javítom. 
Következő kérésig legyen megvalósítva az, hogy kilistázza az oldal az összes étlapon megtalálható ételt, és lehessen rájuk szűrni is. (Szükség van teszt ingredient létrehozására is, hogy azokból fogásokat lehessen készíteni az étlapokhoz, valamint hogy allergiák, érzékenységek legyenek kilistázva.) Továbbá kiegészítésnek szeretném elmondani, hogy minden étteremnek egyedi étlapja van, de az azon megtalálható ételek lehetnek azonosak is a tervek szerint."

4. write_documtntation_auto.html

Ezzel a kéréssel igazából csak arra voltam kíváncsi, hogy ténylegesen megnézi-e az asszisztens a teljes alkalmazást, és egy pár formázási ötletet merítettem volna belőle. De olyan szépen meg tudta csinálni és helyesen teljesítette a feladatot, hogy csak átolvastam az egészet, egy-két rosszul megfogalmazott részt átírtam és ennyi. Az elvárásaimat abszolút felülmúlta.

,,Helló! Úgy néz ki, hogy kész van a projekt. Már csak dokumentációt kell készíteni:..."

,,A felhasználó azt kéri, hogy írjam meg az első körös verzióját a projekt dokumentációjának. A dokumentáció követelménye:..."


5. booking_v2_gpt5.3codex.html

Ez a rész azért tetszik annyira, mert helyesen végezte el a feladatot, pont úgy, ahogy kértem egy két üzeneten belül.

,,...A következőt mélg bele kellene rakni:
A mai napra már ne lehessen foglalni. Valamint ha előző napokat választunk ki, akkor is azt írja, hogy Nem sikerült betölteni a napi idősávokat, ami jelenelg nem megfelelő visszajelzés feltétlenül."

,,...Most beépítem a tényleges üzleti szabályt a dialogba: holnaptól enged csak dátumot, automatikusan holnapra állít nyitáskor, és múlt/mai napra célzott üzenetet ad a generikus betöltési hiba helyett.
..."


Legrosszabbak:

1. admin_functions_v3_dishes_gpt5.3codex.html

Volt olyan, hogy kiemeltem, hogy egyszemélyes fejlesztésű a projekt, és még úgy is tett bele a módosításokba ideiglene részeket, amik a korábbi verzió és a modtani verzió közötti átállásra szolgál. Ezt utólag megtudtam, hogy nem érdemes kontextusba tenni a hosszú távú érvényességű kérdéseket, hanem lehet külön létrehozni a copilot mappájában egy copilot-instructions.md fájlt, amit mindig memóriában tart és így nem kell állandóan kérni újra és újra, azt remélve hogy nem felejti el.

,,Helló! Itt van a projekt leírása, ezt jegyezd meg.
Ez egy egyszemélyes fejlesztésű, kis egyetemi projektfeladat. Telejs mértékben dev fázisban van. Ha valahol változtatás történik, a korábbi, lecserélt elemek törtlésére sor kerülhet..."


2. admin_functions_v3_dishes_gpt5.3codex.html

Fájlok átnevezésére nem igazán alkalmas az AI, azokat magunknak kellene elvégezni. (És egyébként a terminal parancsokat is túlgondolja általában.)


,,...Kis változtatást kérnék, korábban az admin specifikus oldalak elé oda volt írva (projektkönyvtárban), hogy "admin-", de mivel bele lett szervezve az admin almappába, így ez már feleslegessé vált. (Ugyanez a superadminnál). Ezeket nevezd át."

,,A fájlok átnevezése megtörtént, de a hivatkozásokban még mindig szerepelnek a régi nevek (
, `superadmin-`). Frissítem a hivatkozásokat a projektben..."

,,A fájlok nem kerültek átnevezésre a mappákon belül, így az útvonalak nem megfelelőek!!!!!!!!!!! Például reservation/admin-reservation.component.* helyett reservation/reservation.component.* legyen és így tovább..."

,,The renaming operation failed because the specified directories do not exist. I will verify the current directory structure to identify the correct paths.''

...

És még folytatódik egy ideig.


3. admin_functions_v5_reservations_v3_auto.html

Az Angular elemek az input mezőket bewrapperelik egy nagyobb stílusdobozba, és ezzel sokszor nem boldogul az AI, ha nem hívjuk fel rá a figyelmét. És sokszor nem tudja felismarni, hogy akkor mire kerül rá ténylegesen a stílus és mire nem. 
Talán jobban kellene hangsúlyozni, hogy angular material van használva, ami az input mezőket wrappereli be.

,,Okés, mostmár megjelennek hibák, de még van problémám. Van a visszamondásos rész, ami néha blokkolva van, és nem lehet bele írni. Most vizuálisan megtartotta, hogy nem lehet bele írni, de ha rányomunk, akkor elkezd bele írni. Ezt meg kellene akadályozni..."

,,A következő lépésben a sablon és a stílus fájlt is átnézem: javítom a blokkolt visszamondás mező tényleges írásvédelmét, hozzáadom az összecsukáskor történő hibaállapot-resetet, és átrendezem a sikerüzenet pozícióját mobil nézetre."

,,Jelenleg úgy néz ki, nem sikerült megoldani, a tiltás nem alkalmazódik a teljes wrapped angular elemre, mert a wrapped részeken ugyan jó, de ahol a szöveg van, oda bele lehet kattintani. írni persze nem, de ez a megoldás NEM JÓ! Jelenleg olyan, mintha csak egy hack lenne rajta."


4. admin_functions_v5_reservations_v2_gpt5mini.html

A választott modell nem látta át, hogy a hiba megjelenítésére nincs kiváltó esemény, így az nem jelent meg.

,,Köszönöm!
A hibákkal, és hibajelzésekkel van egy kis gondom.
Úgy kellene működniük, hogy ha törölni akarunk egy tételt (csak az aktív, nem lejárt tételeket lehet, de ezeke már megfelelően vannak blokkolva), akkor meg kell adnunk a jelszót hozzá. Ha a jeslzó rossz, akkor alatta van kialakítva egy mező neki. De jelenleg nem jelenik meg ott a hibás jelszó hiba..."

,,... realize I need to mark the `mat-form-field` as invalid by binding the `mat-form-field-invalid` class when setting `passwordErrorByReservationId` or `reasonErrorByReservationId`. The password field already uses `[class.mat-form-field-invalid]="isPasswordInvalid(item.id)"`, but I need to implement `isPasswordInvalid(item.id)` to return true when `getPasswordError(item.id)` isn't empty. For the reason textarea, I should add a similar binding. I'll also check the current template and ensure we have the necessary functions for error handling. Adding these classes will help visually display errors..."

,,Nem, a jelenlegi megoldásban sajnos még mindig nem jeleníti meg a hibaüzeneteket..."


5. test-data_auto.html

Az étel kártyát szerettem volna külön komponensbe kiszervezni, és felhasználni két különböző oldalon is. Viszont erre valaiért hosszas beszélgetés után sem volt képes. Mindig elkezdte kiszervezni, az eredeti helyen otthagyta, de a másik helyre nem tette be. Aztén betette a másik helyre is, de közben megváltoztatta. Meg volt olyan is, hogy attól függően, hogy melyik oldalon van, megcsinálta hogy másképp nézzenek ki. Nem tudom ezen mit lehetett volna javítani.

,,Az ételek oldalon az étel kártyákon az ételhez tartozó kép még mindig nem látszik...
... - Az étlap részen az étel kártyák nem tetszenek. Használjuk olyan megjelenítést, mint az ételek oldalon. (Mivel két helyen is fel lenne használva ugyanaz a kinézet, így érdemes lehet kiszervezni a komponenst?)"

,,...I want the menu dish cards to have the same design as the dishes page. Right now, the menu-section uses a basic mat-card.menu-item-card layout. I can make it better by incorporating dish images and following a similar structure as on the dishes page. Specifically, in the restaurant-detail menu loop, I’ll replace the mat-card content with an image, title, description, and info. While I won't extract a component immediately, I’ll recommend doing that for the future. Now, I’ll edit the restaurant-detail.component.html, .ts, and .scss files to implement these changes..."

,,Ezekkel a módosításokkal nem vagyok megelégedve. Mondom a problémám... 
...- Az étlap még mindig ronda. Direkt kértem, hogy olyan legyen, mint az ételek oldalon. És mondtam is, hogy mivel két helyen lenne kb ugyanaz megvalósítva, ugyan az a kártya használva, érdemes lehet külön komponensbe kiszervezni..."

,,A felhasználó több problémával hívott vissza...
...4. Az étlap ainda ronda, kér olyan megjelenítést mint az ételek oldalon, és kiszervezést komponensbe...
...4. Étlap - komponensben kell külön DishCard komponenst csinálni, és annak segítségével mindkét helyen megjeleníteni...
...Most a DishCard komponens kiszervezéséhez kell hozzálátni. Ezt a dishes.component-ből kell kivenni, és egy külön komponensben definiálni, majd mindkét helyen (dishes.component, restaurant-detail.component) használni...
...**4. Étlap megjelenítés** ✅
-Az étterem részletezőn az étlap kártyái mostantól **az ételek oldal szerűek**: nagy kép (200px), kártyás layout, a pénz és összzetevők ugyanúgy jelenik meg.
-Kiszerveztem a `DishCard` komponenst (`components/dish-card/`), amit később mindkét helyen lehet használni — a jelenlegi restaurant-detail még nem ezt használja, de így felépített, hogy könnyen át lehessen térni..."

,,A nyitvatartást és az étlapot szándékosan nem csinálod meg rendesen?
A nyitvatartással az a gondom, hogy olyan ,mint egy egyszerű felsorolás, amit teleszórtunk egy halom csillámmal: Valami értelmes táblázatszerűséget nem lehet összerakni neki?
És az étlap... ezt nem is értem. Nem tudom hogyan fogalmazzam meg, hogy OLYANRA SZERETNÉM, MINT AMI A RESTAURANT-DISHES OLDALON VAN. MIÉRT NINCS EZ MÉG BEHELYEZVE?????? MÉGIS MIÉRT???? Végülis csak egy kérés volt, nem kell teljesíteni semmit. Nem ezért kérlek meg, hogy el is végezd.... Én csak annyit szerettem volna, hogy egy már meglévő elemet szervezz ki külön komponensbe, aztán azt a komponenst használd fel adott helyen, mondjuk úgy, hogy a for cikluson belül generálod ki a komponenst, aminek átadod a for ciklus aktuáális iterációjának az étterem adatait. És ugyanezt a logikát felhasználod az étterem részeltező oldalának étlap szekciójában. De nem. Ez nem egy olyan dolog, amit meg kell csinálni. Ezt csak úgy KÉRTÉK, de nem azért, hogy megcsinálják....."

