# Frontend Styles Guide

Ez a dokumentum a `client/src/styles.scss` globális stílusait, a színrendszert és az oldalspecifikus használatot foglalja ossze.

## 1. Tema es alapszinek

A projekt elsoleges szine zold, a lila masodlagos.

- `--color-primary`: elsoleges zold (gombok, aktiv allapotok, navigacio)
- `--color-primary-dark`: hover/erositett primer allapotok
- `--color-primary-light`: vilagos primer feluletek
- `--color-secondary`: masodlagos lila (accent jelleg)
- `--color-secondary-light`: vilagosabb lila kiegeszito arnyalat

Feluletek:

- `--surface-soft`: vilagos zoldes kartya-/formhatter
- `--surface-raised`: semleges, enyhen zoldes emelt felulet
- `--background-light`: teljes oldal alap-hattere

Tipografia:

- `--text-dark`: fobb szoveg
- `--text-secondary`: kiegeszito, gyengebb hangsulyu szoveg

## 2. Globális styles.scss felelossegi kor

A `client/src/styles.scss` kezeli:

- CSS valtozok (theme tokenek)
- alap reset (`box-sizing`, margin/padding reset)
- globalis tipografiat
- scrollbart
- Angular Material globális override-okat
- ujrahasznalhato globális utility osztalyokat (`.page-shell`, `.surface-card`, `.gradient-soft`)

Megjegyzes: korabbi kulon `styles/_shared.scss` megszunt, minden kozos stilus a globalis `styles.scss`-be kerult.

## 3. Angular Material override-ok

A globalis override-ok celja:

- `mat-toolbar` primer szin = zold
- `mat-*-button` primer szin = zold
- `mat-*-button` accent szin = lila
- `mat-mdc-form-field` azonnali lathato megjelenes (nem csak focus eseten)
- `mat-card` enyhen zoldes felulet + keret
- `restaurant-card` also tartalmi blokk zoldes atmenet

## 4. Oldalspecifikus konvenciok

### Navbar

Fajl: `client/src/app/components/navbar/navbar.component.scss`

- fix felso sav
- explicit zold hatter
- aktiv menu pont alahuzas

### Login / Register

Fajlok:
- `client/src/app/pages/login/login.component.scss`
- `client/src/app/pages/register/register.component.scss`

- kozepre igazitott oldalvaz
- vilagos zoldes kartya-hatter (`--surface-soft`)
- jo kontrasztu (feher) input mezo-feluletek a kartyan belul

### Restaurants (Ettermek bongeszese)

Fajl: `client/src/app/pages/restaurants/restaurants.component.scss`

- szuropanel zoldes hatter + egyertelmu keret
- desktopon sticky oldalpanel (`position: sticky`), hogy hosszabb listanal is elerheto maradjon
- mobilon a sticky kikapcsolva (`position: static`), hogy ne akadjon a feed elejere
- form mezo kontraszt noveles (hatter + border + focus shadow)
- ettermi kartya also resze zoldes atmenet, hogy ne olvadjon feherbe

### Dishes (Etelek)

- az ettermekhez hasonlo, konzisztens oldalsav stilus
- desktopon sticky szuropanel, mobil nezetben normal folyam-resz
- kartya tetejen vizualis kephely (placeholder) a tartalmi ritmus miatt
- osszetevo jelolok nagyobb kontraszttal, badge-szeruen

### Restaurant detail

Fajl: `client/src/app/pages/restaurant-detail/restaurant-detail.component.scss`

- menu item kartyak alsó tartalma zoldes atmenet
- badge, ikon, allapotjelzes primer zold rendszerhez igazitva

### Booking / Home / Not Found

- Home: zoldes-lime atmenetes blokkok, konzisztens feluletek
- Home hero: Material icon helyett asset alapu `restauranthub_icon.png`
- Booking:
	- booking kartya alap hattere `var(--color-primary-light)`
	- formon beluli tipografia (label/input/ikon/checkbox) kenyszeritett `var(--text-dark)` a jo kontraszt miatt
	- `Foglalas megerositese` gomb Angular Material `color="primary"` (default lila tema)
	- a `Megsem` gomb visszalep az elozo oldalra, ha van history
- Not Found: ugyanaz a globalis zoldes vizualis nyelv

## 8. Booking routing minta

- Fobb eleres: `/booking` (navbar link)
- Ettermi preselect atadas: query parammal (`/booking?restaurant=<slug>`)
- Kerultuk a user-facing booking path segmentet (`/booking/:slug`), hogy az URL egyszerubb es stabilabb maradjon.

## 7. Ikonhasznalat

- Favicon: `client/src/index.html` -> `assets/restauranthub_icon.png`
- Home hero logo: `home.component.html` -> kep alapu ikon
- Celuzenet: markakonzisztencia Angular default favicon helyett.

## 5. Gyakorlati hasznalat uj stilusnal

Ha uj komponenshez stilust adsz:

1. Elsokent a `styles.scss` valtozoit hasznald (`var(--...)`).
2. Keruld a hardcoded szineket, kiveve ha allapotszin (`error/success/warning`).
3. Form elemeknel hasznald a globalis Material megjelenest, csak helyi finomhangolas legyen.
4. Ha uj kozos minta jelenik meg, utility osztalykentshift a `styles.scss`-be.

## 6. Karbantartasi iranyelvek

- Nincs kulon shared SCSS modul.
- Egyetlen kozos stilusforras: `styles.scss`.
- Komponens SCSS-ben inkabb layout es helyi kulonbsegek legyenek.
- Minden szinvaltas a tokenek szintjen tortenjen, ne komponensenkenti masolassal.
