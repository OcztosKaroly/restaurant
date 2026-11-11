# DevOps projektkövetelmények

**Időszak:** 2026. szeptember 1. – 2026. december 13.

## 0. Kurzustematika és projektütemezés

A projekt a DevOps-kurzus alábbi témáihoz kapcsolódik. A tematika a projekt
technikai döntéseinek és ellenőrzési bizonyítékainak tanulási sorrendjét is
meghatározza.

| Hét | Téma |
|---:|---|
| 1. | DevOps-szemlélet, kurzuskövetelmények, Git-alapok és AI-támogatott mérnöki munkavégzés |
| 2. | Docker és Docker Compose: konténerizáció és reprodukálható fejlesztői környezetek |
| 3. | Hálózatok DevOps-szemszögből: DNS, portok, HTTP, reverse proxy, TLS és hálózati hibakeresés |
| 4. | Folyamatos integráció (CI) GitHub Actions használatával: automatizált tesztek, buildfolyamatok és artifactkezelés |
| 5. | DevSecOps és a szoftverellátási lánc biztonsága: sérülékenységvizsgálat, SBOM, titokkezelés és digitális aláírás |
| 6. | Kubernetes-alapok: Pod, Deployment, Service, konfiguráció, állapotellenőrzés, skálázás és hibakeresés |
| 7. | Regenerációs hét: nincs oktatás, új tananyag vagy rendes beadási határidő |
| 8. | Kubernetes-kiadáskezelés, Helm és GitOps: deklaratív telepítés, környezetek, verzióváltás és visszaállítás |
| 9. | Felhőszolgáltatási alapfogalmak és infrastruktúra mint kód (IaC) OpenTofu használatával |
| 10. | Konfigurációkezelés és automatizálás Ansible használatával; idempotencia és infrastruktúrarétegek |
| 11. | Megfigyelhetőség és SRE-alapok: metrikák, strukturált naplózás, Prometheus, Grafana, SLI/SLO és incidensdiagnózis |
| 12. | Megbízhatóság, terhelésvizsgálat, helyreállítás és hibáztatásmentes incidenselemzés |
| 13. | Projektzáró műhely, reprodukálhatósági és beadási ellenőrzés; végleges projektbeadás |
| 14. | Challenge-védések helyszíni CooSpace-teszt formájában és külön engedélyezett javítások; új tananyag nincs |

Az aktuális repositoryban a géppel olvasható heti tananyag jelenleg az 1–9.
heti témákhoz áll rendelkezésre; a később érkező tananyag nem módosítja a
projekt alapkövetelményeit. A TODO-listában szereplő összes pontozott
technikai területnek legkésőbb a **9. oktatási hét végére** működő, első
teljes változatban, ellenőrizhető bizonyítékokkal kell rendelkeznie. A
10–13. hét feladata a később érkező tananyag beépítése, a terhelési,
megfigyelhetőségi és helyreállítási bizonyítékok megerősítése, valamint a
végleges dokumentáció és beadás ellenőrzése; ezek nem új, a 9. hét után
megnyíló alapkövetelmények.

## 1. A projektmunka jellege

> A projektmunka egyéni, egy fő által készített munka, legfeljebb 60 pontért. Csapatmunka nem fogadható el.

A hallgató egy nem triviális, de egy fő által megvalósítható rendszerhez alakít ki reprodukálható fejlesztési és üzemeltetési folyamatot.

### Kötelező rendszerjellemzők

A rendszernek rendelkeznie kell:

- felhasználói vagy API-belépési ponttal;
- tartós adattárolással;
- legalább egy érdemi kiegészítő feldolgozással vagy integrációval;
- legalább három dokumentált felhasználói folyamattal, amelyek közül az egyik hiba- vagy helyreállítási útvonal.

> Egy statikus oldal, változtatás nélkül átvett tutorial vagy kizárólag alapvető CRUD-műveleteket megvalósító alkalmazás önmagában nem elegendő.

## 2. Értékelés

| Terület | Pont |
|---|---:|
| Egy főre méretezett, érdemi rendszer és indokolt architektúra | 5 |
| Reprodukálható helyi környezet és áttekinthető repository | 5 |
| Automatizált tesztek és folyamatos integráció | 9 |
| Artifactkezelés, biztonsági vizsgálat, SBOM és titokkezelés | 7 |
| Deklaratív telepítés, elkülönített környezetek, verzióváltás és visszaállítás | 9 |
| CD/GitOps: Gitben tárolt kívánt állapot és automatizált kiadáskezelés | 5 |
| IaC- és konfigurációkezelési döntések, reprodukálhatóság | 5 |
| Metrikák, naplózás, dashboard és SLI/SLO | 7 |
| Megbízhatósági és helyreállítási bizonyítékok | 4 |
| Az AI-támogatott munkafolyamat szakmai ellenőrzése | 4 |
| **Összesen** | **60** |

Az értékelés nem a felhasznált eszközök számán alapul. A technológiai választásokat a rendszer igényeivel kell indokolni. Egy adott eszköz helyett alkalmazott alternatíva esetén dokumentálni kell, hogyan teljesül az elvárt képesség.

A „Egy főre méretezett, érdemi rendszer és indokolt architektúra” értékelési
terület részletes értelmezése és bizonyítéklistája a
[kapcsolódó dokumentációban](docs/projektkovetelmenyek/01-egy-fo-architektura/README.md)
található.

## 3. Beadási követelmények

A beadásnak tartalmaznia kell:

- a forráskódot és a telepítési konfigurációt;
- a működést és reprodukciót bemutató README-t;
- az architektúra és a fontos döntések dokumentációját;
- az automatizált ellenőrzések bizonyítékait;
- a megfigyelhetőségi eredményeket, dashboardot és az SLI/SLO-k
  értelmezését;
- egy kipróbált helyreállítási és terhelésvizsgálati eljárást, valamint egy
  hibáztatásmentes incidenselemzést;
- a kiadási artifactok sértetlenségének ellenőrzését és – ahol a választott
  megoldás indokolja – digitális aláírását;
- az AI-használat rövid szakmai dokumentációját.

### Minimumkövetelmények

- A projektből legalább **30 pontot** kell elérni.
- A projektnek tiszta környezetben reprodukálhatónak kell lennie.
- A repository nem tartalmazhat valódi hozzáférési titkot.
- Legalább egy felhasználói folyamat működését automatizált ellenőrzésnek kell igazolnia.

## 4. Határidő és értékelés módja

- **Beadási határidő:** 2026. december 13., vasárnap, 23:59.
- Egyetlen formális projektbeadási határidő van.
- A 9. oktatási hét vége technikai készültségi mérföldkő: ekkorra a TODO
  minden pontozott területének első teljes, futtatható és ellenőrizhető
  változata elkészül.
- A 13. hét projektzáró és beadási ellenőrzési szakasz; a végleges beadás a
  fenti határidőig történik.
- A 14. héten nincs új tananyag vagy rendes beadási határidő; ekkor a
  challenge-védések és a külön engedélyezett javítások zajlanak.
- Az értékelés a beadott repository és az ellenőrizhető technikai bizonyítékok alapján történik.

## 5. AI-használat

Az AI-eszközök használata engedélyezett és támogatott.

### AI-használati elvárások

- A hallgató felel a beadott kód, konfiguráció és dokumentáció helyességéért.
- A hallgatónak képesnek kell lennie megmagyarázni a saját megoldását.
- Az AI-javaslatok elfogadását vagy elutasítását konkrét ellenőrzéssel kell alátámasztani.
- Valódi titkok és hozzáférési adatok nem adhatók át AI-eszközöknek.

## 6. Kapcsolódó anyagok

A gyakorlati tananyagok, a géppel olvasható jegyzetek és az eredeti PDF-ek a
[`docs/devops/README.md`](docs/devops/README.md) által leírt heti mappákban
találhatók.
