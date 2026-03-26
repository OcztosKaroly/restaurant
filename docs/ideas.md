Projekt otletek, aktualis dontesek es valtozasok

## 1. Technikai alap
- Stack: MEAN (MongoDB, Express, Angular, Node.js).
- Kontenerizacio: docker-compose (frontend + backend + mongo).

## 2. Mostani irany (frissitett)
- Kapacitas alapu foglalasi modell marad (nem asztal-szintu kiosztas).
- Kulon `dishes` oldal: aggregalt etel lista minden aktiv etlapbol.
- A `dishes` API ar-mezoje explicit `fixedPrice` (nem min/max szemantika).
- Ettermek listaja es etelek listaja progressziven (chunkolva) toltenek.
- Restaurant detail oldalon az etlap mar DB-bol jon, nem hardcoded.

## 3. Megvalositott felhasznaloi oldalak (funkcionalis cel)
- `Restaurants` oldal:
  - cel: gyors etterem attekintes, alapszurok, es tovabblepes detail oldalra;
  - jelen allapot: progressziv betoltes + validalt kliens oldali szures.
- `Dishes` oldal:
  - cel: teljes etelkinalat attekintese ettermektol fuggetlenul;
  - jelen allapot: nev/osszetevo/etterem/allergen es ido alapjan szures, expandalhato etteremlista, progressziv betoltes.

## 4. UI/UX elvek amiket kozben pontositottunk
- Magyar feliratok es kovetkezetes terminologia: `dish`/`etel`.
- Kartyaknal vizualis placeholder sav (kep helye) a konzisztencia miatt.
- Sticky filter panel desktopon, de mobil nezetben ne legyen sticky.
- Sajat ikon hasznalata faviconkent es hero elemkent.

## 5. Olyan reszek, amelyek bent vannak, de logikai hatteruk meg reszben hianyzik
- Login/Register oldalak: UI kesz, valodi auth workflow nincs teljesen bekotve.
- Booking oldal: modellhez kozelit, de a teljes validacio/fizetes/admin policy kezelese nincs teljesen kesz.
- Home oldal nepszeru ettermek blokk: placeholder jellegu (nem teljesen adatvezerelt).

## 6. Kovetkezo lepesek
1. Auth endpointok + route guardok teljesitese.
2. Admin oldali kapacitas-slot es etlap kezelesi feluletek.
3. Foglalasi folyamat vegponttol vegpontig (policy, statuszkezeles, visszaigazolas).
