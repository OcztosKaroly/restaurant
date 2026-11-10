# DevOps projektkövetelmények

**Időszak:** 2026. szeptember 1. – 2026. december 13.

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

## 3. Beadási követelmények

A beadásnak tartalmaznia kell:

- a forráskódot és a telepítési konfigurációt;
- a működést és reprodukciót bemutató README-t;
- az architektúra és a fontos döntések dokumentációját;
- az automatizált ellenőrzések bizonyítékait;
- a megfigyelhetőségi eredményeket;
- egy kipróbált helyreállítási eljárást;
- az AI-használat rövid szakmai dokumentációját.

### Minimumkövetelmények

- A projektből legalább **30 pontot** kell elérni.
- A projektnek tiszta környezetben reprodukálhatónak kell lennie.
- A repository nem tartalmazhat valódi hozzáférési titkot.
- Legalább egy felhasználói folyamat működését automatizált ellenőrzésnek kell igazolnia.

## 4. Határidő és értékelés módja

- **Beadási határidő:** 2026. december 13., vasárnap, 23:59.
- Egyetlen formális projektbeadási határidő van.
- Nincs kötelező részbeadás vagy köztes mérföldkő.
- Projektbemutató nem lesz.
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
