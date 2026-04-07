# Amin funkciókhoz
Helló! Az alábbiakat kérlek jegyezd meg! Ez egy egyszemélyes fejlesztésű, kis egyetemi projekt. A cél egy éttermes foglalásos oldal létrehozása lesz. MEAN stackben folyik, SCSS-sel. Konténerizált környezetre van felosztva a rendszer. Nem működnek az rg kereső parancsok. Fontos a jó szervezettség. Verziókövetéssel fejlesztek és minden szerveroldali változásnál hard resetet végzek az adatbázison és újraseedelem magamnak. Tehát nem kell foglalkozni a korábbi verziókkal való kompatibilitással, és ideiglenes dolgokat sem kell belerakni emiatt. Minden változtatás legyen konkrét és végleges. Jelenleg az admin-roadmap.md alapján haladunk, és rendbeszedjük a félkész elemeket.

Egyelőre csak nézd át (csak magadnak, nekem nem kell kommentálnod) és gyűjtd össze az érintett elemeket frontend és backend oldalon is, hogy meglegyen a kontextus.

## v2
Helló! Az alábbiakat kérlek jegyezd meg! Ez egy egyszemélyes fejlesztésű, kis egyetemi projekt. A cél egy éttermes foglalásos oldal létrehozása lesz. MEAN stackben folyik, SCSS-sel. Konténerizált környezetre van felosztva a rendszer. Nem működnek az rg kereső parancsok. Fontos a jó szervezettség. Verziókövetéssel fejlesztek és minden szerveroldali változásnál hard resetet végzek az adatbázison és újraseedelem magamnak. Tehát nem kell foglalkozni a korábbi verziókkal való kompatibilitással, és ideiglenes dolgokat sem kell belerakni emiatt. Minden változtatás legyen konkrét és végleges. Jelenleg kész van az első teljesnek tekintett változata az alap felhasználóknak (vendég és regisztrált) és az adminoknak.
Mint említettem az alkalmazás egy éttermes foglalós redszer lesz, ami több étterem együttműködéséből kovácsolódik (ez csak történet szerint, de ez ugye egy egyetemi projekt). Meg lehet tekinteni az éttermeket és az éttermekben kapható étlapokat, amiket az adminok tudják szerkeszteni. Az adminok csak egy-egy étteremhez vannak kijelölve, a hatáskörük abba az étterembe korlátozódik, más éttermekbe nem tudnak belenyúlni. Az éttermekbe lehet időpontot foglalni. Ezeket az adminok meg tudják tekinteni (az adatbiztonságra, GDPR-os szabályokra tekintettel léve), és szükség esetén törölni. Itt véget ér az alap funkciók listája. Viszont az adminok fölött fognak állni bizonyos Szuperadminok, akik összekötik az éttermeket. Bírálják és ellenőrzik az adminokat, felügyelik a visszaéléseket. Ezeknek van egy alap, kezdetleges verziója, de jelenleg nem jó, és szinte teljes átalakítást igényel.

Egyelőre csak nézd át (csak magadnak, nekem nem kell kommentálnod) és gyűjtd össze az érintett elemeket frontend és backend oldalon is, hogy meglegyen a kontextus.



# Alap feladatkiírás
A gyakorlat teljesítéséhez szükséges egy projektmunka megvalósítása, amely egy
teljes web-rendszert mutat be. A rendszer technológiától függetlenül megvalósulhat
bármilyen keretrendszert használva. A projektmunka 5 részből áll össze: egy
adatbázisból, egy szerver oldalból (REST végpontokkal), egy web-alkalmazásból,
amelyek együtt egy teljes web-rendszert alkotnak, továbbá egy szoftveres
dokumentációból és egy, az AI használatát ismertető, promptelemzésből. A
hallgatóknak önállóan kell dolgozniuk a projekten, nem csapatmunka!
A szervernek REST API-kat kell biztosítania, amelyek felelősek az alapvető CRUD
(Create-Read-Update-Delete) műveletekért. Kommunikálnia kell egy adatbázis
példánnyal, feldolgoznia a klienstől érkező kéréseket és lekérdezéseket kell indítania
az adatbázis felé. A projektnek a CRUD műveleteknél a hitelesítést (csak autentikált
felhasználó hajthatja végre) és session-kezelést támogatnia kell. Új felhasználók
kezelése érdekében a regisztráció megvalósítása is szükséges.
A web-alkalmazásnak HTTP kéréseket kell tudnia indítani REST-en a szerver felé. A
web-alkalmazásból a a GUI-n keresztül a felhasználónak végre kell tudnia hajtani az
alapvető CRUD műveleteket. A végrehajtott műveletek alapján a szerver
visszaválaszol a kliensnek, ami megjeleníti az eredményeket a böngészőben.
Az adatbázis adatokat tud szolgáltatni a szerveren keresztül a kliensnek. Az
adatbázis lehet helyben host-olt, konténerizált, de akár felhőben host-olt példány (pl.:
MongoDB Atlas) használata is megengedett. Az adatmodellnek tartalmaznia kell
legalább 5 entitást/kollekciót és azok megfelelő kapcsolatkezelését. Az adatbázisnak
alapértelmezetten tartalmaznia kell néhány demó adatot, amely megjeleníthető a
web-alkalmazásban.
A dokumentációnak tartalmaznia kell a választott technológia stack-et, kifejteni és
indokolni, hogy miért azokat a megoldásokat választotta. A dokumentáció térjen ki
arra, hogy milyen megvalósított funkcionális és nem-funkcionális követelményeknek
felel meg a projekt. A dokumentációt a repository-ban egy docs mappába kell tenni.
Az AI használata nem kötelező, de ajánlott. A projekt fejlesztése során használt
prompt-okat (beszélgetéseket) fel kell tölteni (pl.: GitHub Copilot Pro Chat export).
Egy rövid elemzéssel be kell mutatni, hogy mely fázisokra használta a fejlesztő az
AI-t, és kigyűjteni néhány prompt-ot, ami jól működött, és néhányat, ami nem jól
működött. A prompt-ok dokumentálása a repository prompts mappájába történjen
meg. Aki nem használt egyáltalán AI-t, annak a prompts mappában egy md fájlban
erről nyilatkoznia kell. Ilyen esetben megkapja a maximális pontot. Ha nyilatkozik, de
kiderül, hogy mégis használt AI-t, a feladatrész 0 ponttal kerül értékelésre.
A projektet fel kell tölteni a GitHub Classroom-ban létrehozott repository-ba.
Ezenkívül a hallgatóknak készíteniük kell egy Readme.md fájlt, amely segít a
rendszer különböző elemeinek telepítésében és futtatásában.
Projektmunka jelentkezés határideje: 2026. március 8., 23:59 (CooSpace projektmunka jelentkezés)
Beadási határidő: 2025. május 10. (vasárnap) 23:59
Beadás: forráskód és dokumentáció a GitHub Classroom repository-ban
Bemutató: a hallgatók az utolsó alkalmon bemutatják projektmunkájukat
Értékelés:
- szerver: max. 15 pont
- web-alkalmazás: max. 15 pont
- adatbázis: max. 10 pont
- dokumentáció: max. 5 pont
- prompt-olás: max. 5 pont

Étterem foglalási rendszer:
Szerepkörök: étteremvezető (admin) és vendégek (felhasználók).
A vezetők felsorolhatják éttermüket, frissíthetik a foglalható időpontokat, beállíthatják az
egyes időpontokra fogadható vendégek számát és részletezhetik az étterem szolgáltatásait
(pl. kültéri ülőhely, speciális étrendek). Kezelhetik a foglalásokat, beleértve a lemondásokat
és módosításokat is. Az vendégek fiókot hozhatnak létre foglalásokhoz, megadhatják
preferenciáikat (pl. asztal hely, különleges alkalmak) és megtekinthetik foglalási
előzményeiket


# Rendster funkciói és felépítése, adattárolás szempontjából
Helló! Segítened kellene megterverzi egy alkalmazást.
A követelmények:
Egy éttermi foglalásos weboldal. MEAN stack lesz használva.
Az étterem adminisztrátorai tudnak saját éttermeket felvenni és szerkeszteni, oda asztalokat, nyitvatartást kiírni. Meg tudnak adni -tól -ig időpontot, amikor nem lehet majd további foglalásokat leadni adott étteremben. Van olyan másik funkció is, hogy -tól -ig megadásával törlik adott intervallumban az összes foglalást adott étteremben. Foglalás törlésekor majd egy értesítő és visszatérítő emailt is küld. A felhasználók tudnak regisztrálni, asztalt foglalni előre, nyitvatartást, asztalokat és foglaltságukat megtekinteni. Böngészni az éttermek között. Valamint foglalást visszamondani. Megnézhetik saját foglalásaikat, számláikat. Beállíthatnak preferenciákat, mint a kedvenc éttermük, kedvenc ételük, megadhatják érzékenységeiket és allergiáikat. Továbbá meg is tudják tekinteni az étlapokat, összetevőket. Az ételeknek külön vannak felsorolva az összetevőik, az összetevőknek pedig szerepel ott, hogy érzékenység vagy allergia tartozik-e hozzá. Az étleknek szerepel még az áruk is. Minden étterem rendelkezik névvel, helyszínnel, elérhető asztalokkal, saját nyitvatartással és saját étlappal. A számlákban szerepel, hogy kihez tartozik (vagy konkrét felhasználóhoz, vagy egy anonim vendéghez), összeg, fizetve van-e, és a tartalom, hogy miből áll össze a számla. A konkrét asztalok helyett az étteremnek egy kapacitása van megadva. Az asztalokat teljes órás idősávokban lehet foglalni és meg tudják adni, hogy hány főre szeretne foglalni az étteremben asztalt. (Nem haladhatja meg az adott órában a foglalások száma és a te foglalásod az étterem max kapacitását.) 
Lett említve, hogy lesznek majd vendégek (nem regisztrált). Ők foglaláskor majd emailt adnak meg, és ezzel fogják tudni megtekinteni foglalásukat. Nekik szükséges az, hogy előre fizessenek. Nekik is kiküldik az emailt a fizetésről és a foglalásról. Miután véget ért a foglalás, töröljük majd az email címét a rendszerből, csak a számla és fizetettségi állapota marad meg könyveléshez (és az, hogy nem regisztrált felhasználótól van). 
Az előre fizetésre azért van szükség, hogy ne legyen az, hogy lefoglalják az időpontot és utána nem jelennek meg. Regisztrált felhasználóknak viszont nem kötelező előre kifizetni, helyszínen is lehetőség lesz rá.


# Alap köszönő szöveg
Helló! Ez egy kis egyetemi projekt, egy éttermes webalkalmazás, MEAN stackben fejlesztünk. Bármilyen infót megtalálsz a docs/database-plan -ban vagy az docs/ideas-ban, docs/styles-ban, vagy a docs/application-status-ban. Ha valami nem egyértelmű, vagy ellentmondásos, kérdezz rá!