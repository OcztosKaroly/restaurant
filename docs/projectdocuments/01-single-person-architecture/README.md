# Egy főre méretezett, érdemi rendszer és indokolt architektúra

## Rövid indoklás és összefoglalás

Az étteremfoglalási rendszer a PRF-projekt működő alapjára épül, és több
szerepkört, tartós adatkezelést, foglalási-kapacitáslogikát, adminisztrációt
és hibakezelést egyesít. A vendégek éttermeket és ételeket böngészhetnek,
foglalhatnak és lemondhatnak, az adminisztrátorok pedig a kapacitást, étlapot
és foglalásokat kezelhetik. A dokumentum bemutatja, hogy az Angular–Express–
MongoDB felépítés miért érdemi, egy fő számára fenntartható, moduláris és a
rendszer funkciói alapján indokolt architektúra.

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) értékelési táblázatának
következő sorát bontja ki:

> **Egy főre méretezett, érdemi rendszer és indokolt architektúra – 5 pont**

Az 5 pont hivatalosan nincs további részpontokra bontva. A dokumentumban
szereplő szempontok ezért nem külön pontozási szabályok, hanem annak
igazolási területei, hogy a követelmény teljesül.

## A követelmény értelmezése

A követelmény három, egymással összefüggő elvárást tartalmaz:

1. **Érdemi rendszer:** az alkalmazás valós felhasználói és üzleti problémát
   old meg, több együttműködő funkcióval és tartós adatokkal rendelkezik, és
   nem csak statikus oldal vagy alapvető CRUD-felület.
2. **Egy főre méretezhetőség:** a rendszer terjedelme, technológiai
   összetettsége és komponenseinek száma egy fejlesztő számára tervezhető,
   fenntartható és indokolható marad.
3. **Indokolt architektúra:** a rétegek, technológiák és felelősségi határok
   a rendszer funkcióiból és nem önmagában az eszközök számából következnek.
   A választásoknak világos előnyük és vállalt kompromisszumuk van.

## A projekt alapja

A rendszer a korábbi Programrendszerek fejlesztése (PRF) projektben
elkészített étteremfoglalási alkalmazás továbbhasznált alapjára épül. Az
architektúra kiinduló leírása a [PRF
projektdokumentációban](../../archiv/programrendszerek-fejlesztese/PROJEKTDOKUMENTACIO.md)
található, de az értékeléshez mindig a jelenlegi forráskód az elsődleges
bizonyíték.

A rendszer fő célja, hogy:

- a vendégek éttermeket és ételeket böngészhessenek;
- a felhasználók nyitvatartás és szabad kapacitás alapján foglalhassanak;
- a foglalások módosíthatók és lemondhatók legyenek;
- az éttermi adminisztrátorok a saját éttermük működését, kapacitását,
  étlapját és foglalásait kezelhessék;
- a superadmin szerepkör több étterem és adminisztrátori hozzáférés kezelését
  támogassa.

## A jelenlegi architektúra

```mermaid
flowchart LR
    U[Vendég vagy kezelő] --> C[Angular kliens]
    C -->|HTTP/JSON| A[Express REST API]
    A --> MW[Hitelesítés és jogosultság]
    A --> CT[Controller réteg]
    CT --> S[Üzleti szolgáltatások]
    S --> M[Mongoose modellek]
    M --> DB[(MongoDB)]
    A --> UP[uploads képtár]
```

### Frontend

Az Angular kliens a
[client/src/app](../../../client/src/app) alatt található. Az alkalmazás
komponensei külön kezelik a kezdőoldalt, a katalógust, a foglalást, a
felhasználói fiókot, az adminisztrációt és a superadmin-funkciókat.

Az [app.routes.ts](../../../client/src/app/app.routes.ts) alapján a kliens
külön útvonalakat és védelmet használ a vendég-, felhasználói-, admin- és
superadmin-felületekhez. Az API- és munkamenet-kezelést az
[api-auth.service.ts](../../../client/src/app/services/api-auth.service.ts)
és az autentikációs szolgáltatások végzik.

### Backend

A [server](../../../server) könyvtár Node.js és Express alapú REST API-t
tartalmaz. A felelősségek a következőképpen válnak szét:

- a [routes](../../../server/routes) könyvtár definiálja az API-felületeket;
- a [controllers](../../../server/controllers) kezeli a HTTP-kéréseket és
  válaszokat;
- a [services](../../../server/services) tartalmazza az újrahasznosítható
  üzleti logikát;
- a [middlewares](../../../server/middlewares) végzi többek között a
  hitelesítést, jogosultság-ellenőrzést és rate limitinget;
- a [models](../../../server/models) írja le a MongoDB-ben tárolt domainadatokat.

Ez a felosztás egy fő fejlesztő számára átlátható marad, ugyanakkor nem
keveri össze a HTTP-kezelést, az üzleti szabályokat és a perzisztenciát.

### Adatkezelés

A tartós adatokat MongoDB tárolja Mongoose modelleken keresztül. A fő
domainmodellek:

- `User`;
- `Restaurant`;
- `Reservation`;
- `CapacitySlot`;
- `Dish`;
- `Ingredient`;
- `RestaurantMenu`;
- `DietaryFlag`.

A modellek és indexek a
[server/models](../../../server/models) könyvtárban találhatók. Ez az
adatmodell már több, egymással kapcsolatban álló üzleti fogalmat kezel, ezért
az alkalmazás összetettsége nem merül ki egyszerű rekordfelvitelben.

## Az érdemi rendszer teljesítéséhez hozzájáruló elemek

| Igazolási terület | A projektben megjelenő elem | Bizonyíték |
|---|---|---|
| Valós üzleti cél | Étteremkeresés, étel- és étlapböngészés, kapacitásalapú foglalás | [Angular oldalak](../../../client/src/app/pages), [foglalási API](../../../server/routes/booking.routes.js) |
| Több felhasználói szerep | `user`, `admin`, `superadmin` szerepkörök | [auth.middleware.js](../../../server/middlewares/auth.middleware.js), [role.guard.ts](../../../client/src/app/guards/role.guard.ts) |
| Tartós adattárolás | Felhasználók, éttermek, foglalások, kapacitásidősávok, ételek és menük | [Mongoose modellek](../../../server/models) |
| Érdemi üzleti feldolgozás | Nyitvatartás, foglalási időablak, óránkénti kapacitás, foglalás és kapacitás-felszabadítás | [booking.service.js](../../../server/services/booking.service.js), [booking.controller.js](../../../server/controllers/booking.controller.js) |
| Hibaútvonal | Kapacitáshiányos vagy szabálytalan foglalás elutasítása és kliensoldali visszajelzése | [booking.controller.js](../../../server/controllers/booking.controller.js), [api-auth.service.ts](../../../client/src/app/services/api-auth.service.ts) |
| Adminisztratív működés | Éttermi adatok, nyitvatartás, kapacitás, menü és foglalások kezelése | [admin.routes.js](../../../server/routes/admin.routes.js), [admin oldalak](../../../client/src/app/pages/admin) |

## Az egy főre méretezés szempontjai

Az architektúra egy fejlesztő számára az alábbi okok miatt kezelhető:

- egyetlen, jól körülhatárolt üzleti rendszerre koncentrál;
- a kliens, az API és az adatbázis felelőssége elkülönül;
- a backend moduláris monolitként működik, ezért nem igényel több külön
  szolgáltatás, üzenetsor vagy külön üzemeltetési csapat fenntartását;
- a domainlogika a foglalás és éttermi működés köré szerveződik;
- a funkciók közös REST API-n keresztül kapcsolódnak;
- az adatbázis és az üzleti szabályok egyértelműen visszakereshetők a
  forráskódban.

Ebben a követelményben nem az a cél, hogy minél több technológia szerepeljen,
hanem hogy az alkalmazás mérete és felépítése arányos legyen a feladattal és
az egy fejlesztő által fenntartható kerettel.

## Az architektúra indoklása

### Angular

Az Angular választása indokolt a több nézetből, szerepkörből és interaktív
űrlapból álló klienshez. A komponens- és szolgáltatásalapú felépítés
elkülöníti a megjelenítést, a navigációt, a hitelesítést és az API-hívásokat.

### Node.js és Express

Az Express REST API egyszerű, jól elkülöníthető belépési pontot ad az Angular
kliensnek. A middleware-ekkel közösen kezelhető a hitelesítés, a jogosultság,
az inputfeldolgozás és a forgalom korlátozása. Egy fő fejlesztő számára
kevesebb infrastruktúrát igényel, mint több külön backend szolgáltatás.

### MongoDB és Mongoose

Az éttermek, ételek, menük, felhasználói preferenciák és foglalások
dokumentumorientált adatszerkezetben kezelhetők. A Mongoose modellek
validációt, kapcsolatokat és indexeket biztosítanak, miközben az adatkezelés
közvetlenül kapcsolódik a backend domainlogikájához.

### Moduláris monolit

A jelenlegi rendszer nem mikroszolgáltatásos, hanem moduláris monolit. Ez a
projekt méretéhez indokolt kompromisszum: a funkcionális rétegek külön
fájlokban és könyvtárakban maradnak, de az egy fejlesztő számára jelentős
üzemeltetési többletet okozó külön szolgáltatások nélkül.

## A követelményhez tartozó felhasználói folyamatok

Az architektúra érdemi működését legalább az alábbi folyamatokkal kell
bemutatni:

1. **Böngészés:** a felhasználó éttermet választ, megtekinti annak adatait,
   nyitvatartását és étlapját.
2. **Foglalás:** a felhasználó időpontot és létszámot választ, a backend
   ellenőrzi a nyitvatartást és kapacitást, majd létrehozza a foglalást.
3. **Foglalás kezelése:** a bejelentkezett felhasználó megtekinti vagy
   lemondja a foglalását, a lemondás pedig felszabadítja a kapacitást.
4. **Adminisztráció:** az adminisztrátor módosítja az étterem adatait,
   kapacitását, étlapját vagy foglalásait.
5. **Hibafolyamat:** kapacitáshiány vagy érvénytelen foglalási idő esetén a
   backend elutasítja a műveletet, a kliens pedig értelmezhető hibajelzést ad.

## Bizonyítékcsomag az értékeléshez

A követelmény teljesítéséhez a repositoryban az alábbi bizonyítékokat kell
visszakereshetően megőrizni:

- aktuális architektúraábra;
- komponens- és felelősségtérkép;
- kliens–API–adatbázis adatfolyam;
- a technológiai választások rövid indoklása;
- legalább három sikeres felhasználói folyamat leírása;
- legalább egy hibafolyamat leírása;
- a folyamatokhoz tartozó forráskód- és végpont-hivatkozások;
- a PRF-alap és a jelenlegi DevOps-projekt közötti kapcsolat rövid leírása.

## Hatókörön kívüli elemek

Ez a dokumentum csak az „Egy főre méretezett, érdemi rendszer és indokolt
architektúra” értékelési területet bontja ki. Nem ennek a pontnak a
részpontjai:

- automatizált tesztelés és CI;
- artifactkezelés, SBOM és sérülékenységvizsgálat;
- Kubernetes-telepítés és deklaratív erőforrások;
- Helm, GitOps és rollback;
- OpenTofu vagy Ansible;
- metrikák, dashboardok és SLI/SLO;
- mentés, helyreállítás és terhelésvizsgálat.

Ezek a [PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) külön
értékelési területei. A telepítési technológia önmagában nem teszi
indokolttá az alkalmazásarchitektúrát: ebben a pontban a rendszer
funkcionális összetettségét, felelősségi felosztását és technológiai
döntéseit kell bemutatni.
