> **Archív dokumentum:** ez a projektdokumentáció a **Programrendszerek
> fejlesztése** tárgy korábbi követelményrendszeréhez készült. A jelenlegi
> DevOps projekt dokumentációjaként nem tekintendő aktuálisnak.

# Étterem Foglalási Rendszer - Projektdokumentáció

## 1. Technológia Stack

### 1.1 Szerver oldali technológiák

#### Node.js + Express.js
- **Választás indoklása**: A Node.js event-driven, non-blocking architektúrája kiváló a valós idejű web-alkalmazásokhoz. Az Express.js keretrendszer egyszerű, moduláris és elég rugalmas a projekt méretéhez.
- **Verzió**: Node 24 LTS
- **Fő függőségek**:
  - `express`: HTTP szerver kezeléshez
  - `mongoose`: MongoDB ORM-ként
  - `jsonwebtoken`: JWT-alapú autentikációhoz
  - `bcryptjs`: Jelszóhasználat biztonságos tárolásához
  - `cors`: Kereszt-origin kérések kezeléséhez
  - `cookie-parser`: Cookie-k feldolgozásához
  - `multer`: Fájlfeltöltések kezeléséhez

#### MongoDB
- **Választás indoklása**: 
  - Dokumentum-alapú adatbázis, amely jól illik a projekthez (éttermi információk, foglalások, menük természetesen hierarchikus struktúrájúak)
  - Rugalmas séma lehetővé teszi az iteratív fejlesztést
  - Beépített tömb-támogatás (pl. menüpontok, nyitvatartási idők tárolásához)
  - Konténerizálható, így egyszerű a telepítés más gépekre
- **Verzió**: MongoDB 8.0.17 (konténerizálva)
- **Hosztolás**: Docker konténerben, de lehetőség a MongoDB Atlas felhőalapú megoldás használatára is

### 1.2 Kliens oldali technológiák

#### Angular
- **Választás indoklása**:
  - Enterprise-szintű, teljes featured framework
  - Beépített dependency injection, route-olás, form kezelés
  - Erős TypeScript támogatás a kódminőség javításához
  - Modular komponens-alapú architektúra biztosít strukturált kódot
  - Akár larger scale projektek kibővítésére alkalmas
- **Verzió**: Angular 19+
- **TypeScript**: Típusbiztonság, fejlesztői élmény javítása

#### SCSS (Sass)
- **Választás indoklása**:
  - CSS-előfeldolgozó, amely lehetővé teszi a kódismétlés csökkentését
  - Változók, mixins, függvények segítségével jobb maintainability
  - Beágyazott szelektorok csökkentik a CSS kód szintjét
  - Könnyebb a skálázható style-rendszer felépítése

### 1.3 Infra és DevOps

#### Docker + Docker Compose
- **Választás indoklása**:
  - Teljes környezet konténerizálása biztosítja, hogy "works on my machine" probléma ne lépjen fel
  - Könnyű telepítés bármelyik gépen (szerver, másik fejlesztő)
  - Elkülöníti az alkalmazást az operációs rendszertől
  - Production-ready megoldás

#### JWT (JSON Web Tokens)
- **Választás indoklása**:
  - Stateless autentikáció, nincs szükség szerver-oldali session tárolásra
  - Konténerizált, elosztott rendszereknél tökéletes
  - Kliens-oldali tárolás (localStorage/sessionStorage) könnyű

---

## 2. Projekt Architektúra

### 2.1 Általános felépítés

```
restaurant/
├── server/                  # Backend (Node.js + Express)
│   ├── app.js              # Express app konfigurálása
│   ├── index.js            # Szerver indítás, port hallgatás
│   ├── controllers/        # Business logic (CRUD műveletek)
│   ├── models/             # MongoDB Mongoose sémák
│   ├── routes/             # API endpoint-ok definíciója
│   ├── middlewares/        # JWT autentikáció, CORS, stb.
│   ├── services/           # Segédlogika (pl. email, notifikcók)
│   └── test-data/          # Demo adatok MongoDB-be
│
├── client/                  # Frontend (Angular)
│   ├── src/
│   │   ├── app/            # Angular komponensek, modulok, servicek
│   │   ├── assets/         # Képek, ikonok
│   │   ├── styles.scss     # Globális style-ok
│   │   └── index.html      # HTML entry point
│   ├── angular.json        # Angular CLI konfiguráció
│   └── nginx.conf          # Nginx konfiguráció (production)
│
├── docs/                    # Projektdokumentáció (ez a fájl)
├── docker-compose.yml       # Docker konténerek orchestrálása
└── README.md               # Telepítési útmutató
```

### 2.2 Adatfolyam (Request-Response)

1. **Felhasználó az Angular UI-ban intézkedik** (pl. új foglalás nyújtása, étterem böngészése)
2. **Angular komponens HTTP kérést indít** a backend REST API felé
3. **Express szerver fogadja a kérést**, a middleware lánc feldolgozza (CORS, JWT validáció)
4. **Kontroller** meghívja a szükséges business logicot
5. **Service vagy mongoose modell** adatbázis lekérdezést hajt végre (MongoDB)
6. **Backend validáció** (email formátum, foglalási ablak, kapacitás ellenőrzése)
7. **MongoDB** visszaadja az adatokat vagy állapotot
8. **Express** JSON választ küld a kliensnek
9. **Angular komponens** megkapja az eredményt, frissíti az UI-t vagy hibaüzenetet jelenít meg

### 2.3 Role-alapú hozzáférés (RBAC)

A projekten kétféle felhasználó típus működik:

- **Vendég**: Böngészhet éttermeket, foglalhat, megtekintheti a foglalási előzményeit
- **Étteremvezető (Admin)**: Kezelheti az éttermét (nyitvatartás, kapacitás, menü, foglaláskezelés)
- **Szuperadmin** (opcionális): Összes étterem és felhasználó kezelése

Ezeket a jogosultságokat a JWT token `role` mezője határozza meg, amit a middlewares ellenőriznek.

---

## 3. Megvalósított Funkcionális Követelmények

### 3.1 Felhasználó kezelés

- [x] Regisztráció (email és jelszó alapján)
- [x] Bejelentkezés
- [x] JWT token alapú autentikáció
- [x] Jelszó titkosítása (bcryptjs)
- [x] Felhasználó profil (preferenciák, allergia/érzékenység kijelölés)
- [x] Kijelentkezés (token invalidálás)

### 3.2 Étterem kezelés

#### Vendég oldali
- [x] Étterem lista böngészése
- [x] Szűrés étterem neve, szolgáltatások, nyitvatartás alapján
- [x] Étterem részletei (nyitvatartás, szolgáltatások, rövid leírás)
- [x] Menü megtekintése étteremenként
- [x] Receptelemek és diétás jelölések megjelenítése

#### Admin oldali
- [x] Étterem adatainak szerkesztése
- [x] Nyitvatartási idők beállítása (napok, órák)
- [x] Szolgáltatások (kültéri ülőhely, vegán opció, stb.) definiálása
- [x] Menüpontok létrehozása, szerkesztése, törlése
- [x] Menü aktívváltása/inaktívváltása

### 3.3 Foglalás kezelés

#### Vendég oldali
- [x] Foglalás létrehozása (étterem, dátum, időpont, vendégszám)
- [x] Nyitvatartás alapján történő szűrés (nem választható zárva óránként)
- [x] Maximális 1 hónapos időablak előre foglalás
- [x] Preferenciák megadása (asztaltípus, különleges alkalom, megjegyzések)
- [x] Foglalások listázása (saját foglalási előzmények)
- [x] Foglalás módosítása
- [x] Foglalás lemondása

#### Admin oldali
- [x] Fogalások listázása (szűrés dátum, étterem alapján)
- [x] Fogalások jóváhagyása/elutasítása
- [x] Kapacitás kezelés (hány vendéget tud ellátni az étterem egy órában)
- [x] Fogalások törlése

### 3.4 Ételek/Receptek

- [x] Étellista, ételkatalógus bármelyik étteremben kapható ételből
- [x] Szűrés ételnév, összetevő, allergia/érzékenység alapján
- [x] Étel-étterem kapcsolat megjelenítése
- [x] Összetevők listázása

---

## 4. Megvalósított Nem-Funkcionális Követelmények

### 4.1 Teljesítmény

- [x] Progresszív adatok betöltése (nem blokkoló UI)
- [x] Pagináció (lista végpontok)
- [x] Frontend caching (ahol szükséges)
- [x] Optimalizált adatbázis indexek
- [x] MongoDB egyedi indexek (restaurant_id + slot_start, stb.)

### 4.2 Biztonság

- [x] HTTPS/TLS támogatás (konfigurálható)
- [x] JWT autentikáció
- [x] CORS (Cross-Origin Resource Sharing) konfigurálható
- [x] Jelszóhasználat (bcryptjs, 10+ salt rounds)
- [x] XSS (Cross-Site Scripting) védekezés (Angular beépített)
- [x] CSRF token 
- [x] Rate limiting (DDoS védelem, például loginon)
- [x] Input validáció (szerver oldalon, kliens oldalon is)
- [x] SQL injection nem lehetséges (MongoDB dokumentum alapú, de attól függően még XSS-szerű injekció lehetséges, így védeni kell)

### 4.3 Adatintegritás

- [x] Tranzakció-szerű foglalás feldolgozás (rollback biztonság)
- [x] Szerver oldali validáció (e-mail, dátum, nyitvatartás, stb.)
- [x] Kliens oldali validáció (UX javítása, szerver terhelés csökkentése)
- [x] Duplikáció elkerülése (MongoDB unique indexek)

### 4.4 Skálázhatóság

- [x] Konténerizálás (Docker)
- [x] Stateless backend (JWT, nem szükséges szerver session tárolás)
- [x] Adatbázis indexelés
- [x] Progresszív betöltés (nem csak az összes adat az egyszerre)

### 4.5 Karbantarthatóság

- [x] Moduláris kódstruktúra (Controllers, Models, Services szétválasztása)
- [x] TypeScript típusbiztonság (frontend)
- [x] Komponens-alapú Angular felépítés (ismétlésmentesség)
- [x] Angol nyelvű kódbeli kommentek és dokumentáció
- [x] .env alapú konfigurálás (biztonsági adatok nem hardcoded)

### 4.6 Hozzáférhetőség (Accessibility)

- [x] Szematikus HTML (form labelek, aria-* attribútumok)
- [x] Képernyőolvasó kompatibilitás (Angular accessibility modulok)
- [x] Billentyűzet navigáció támogatása

### 4.7 Browser kompatibilitás

- [x] Modern browserek (Chrome, Firefox, Safari, Edge) támogatása
- [x] Responsive design (mobile, tablet, desktop)

---

## 5. Adatbázis Struktúra

### 5.1 Kollekcók és Sémák

#### 1. `users` (Felhasználók)
```javascript
{
  _id: ObjectId,
  email: String,           // Unique
  passwordHash: String,
  role: String,            // "guest" | "admin" | "superadmin"
  profile: {
    firstName: String,
    lastName: String,
    phone: String,
    preferences: {
      seatingArea: String, // pl. "inside", "outside"
      allergies: [ObjectId], // allergia_flag refs
      sensitivities: [ObjectId] // érzékenység refs
    }
  },
  createdAt: Date,
  updatedAt: Date
}
```

#### 2. `restaurants` (Éttermek)
```javascript
{
  _id: ObjectId,
  adminId: ObjectId,       // User ref
  name: String,
  slug: String,           // URL-friendly identifier
  location: {
    address: String,
    city: String,
    zipCode: String,
    coordinates: [Number] // Longitude, Latitude (GeoJSON)
  },
  contact: {
    email: String,
    phone: String,
    website: String
  },
  description: String,
  openingHoursWeekly: [
    {
      day: Number,        // 0-6 (hétfő-vasárnap)
      startTime: String,  // HH:MM
      endTime: String,    // HH:MM
      closed: Boolean
    }
  ],
  services: [String],     // pl. ["outdoor seating", "vegan options", "wheelchair access"]
  defaultCapacityPerSlot: Number,
  bookingPolicy: {
    slotMinutes: Number,  // pl. 60, 90, 120
    minAdvanceMinutes: Number,  // legkésőbb når lehet foglalni
    maxAdvanceMinutes: Number   // maximum mikor lehet foglalni (pl. 2592000000 ms = 30 nap)
  },
  images: [String],       // URL-ek
  createdAt: Date,
  updatedAt: Date
}
```

#### 3. `capacity_slots` (Kapacitási sloton)
```javascript
{
  _id: ObjectId,
  restaurantId: ObjectId,      // Restaurant ref, Indexed
  slotStart: Date,             // Unique with restaurantId
  slotEnd: Date,
  maxGuests: Number,
  reservedGuests: Number,
  isOpen: Boolean,
  createdAt: Date,
  updatedAt: Date
}
```
**Index**: Unique `{ restaurantId, slotStart }`

#### 4. `reservations` (Foglalások)
```javascript
{
  _id: ObjectId,
  restaurantId: ObjectId,      // Restaurant ref
  userId: ObjectId,            // User ref (nullable, ha nem bejelentkezett vendég)
  guestContact: {
    email: String,
    phone: String,
    firstName: String,
    lastName: String
  },
  partySize: Number,
  startAt: Date,               // Foglalás kezdete
  endAt: Date,                 // Foglalás vége
  slotStarts: [Date],          // Mely slotonokat foglalja (indexelés biztonsaghoz)
  status: String,              // "confirmed" | "pending" | "cancelled"
  preferences: {
    seatingArea: String,
    specialOccasion: String,   // pl. "birthday", "anniversary"
    notes: String
  },
  createdAt: Date,
  updatedAt: Date
}
```

#### 5. `restaurant_menus` (Menük)
```javascript
{
  _id: ObjectId,
  restaurantId: ObjectId,      // Restaurant ref
  name: String,                // pl. "Fő étlap", "Desszert"
  isActive: Boolean,
  items: [
    {
      _id: ObjectId,
      name: String,
      description: String,
      price: Number,           // Forint
      ingredients: [ObjectId], // Ingredient refs
      dietary_flags: [ObjectId], // Allergia/érzékenység refs
      preparationTime: Number  // Percekben
    }
  ],
  createdAt: Date,
  updatedAt: Date
}
```

#### 6. `ingredients` (Összetevők)
```javascript
{
  _id: ObjectId,
  name: String,
  dietary_flags: [ObjectId]    // Allergia/érzékenység refs (pl. szezám, mogyoró)
}
```

#### 7. `dietary_flags` (Allergia/Érzékenység jelölések)
```javascript
{
  _id: ObjectId,
  name: String,                // pl. "glutén", "szezám", "vegán"
  icon: String,                // URL vagy emoji
  isAllergen: Boolean,
  isSensitivity: Boolean
}
```

### 5.2 Összes entitás száma
Legalább 7 kollekcó jól definiált kapcsolatokkal (users → restaurants, restaurants ↔ capacity_slots ↔ reservations, menus → items → ingredients → dietary_flags).

---

## 6. REST API Végpontok

### 6.1 Autentikáció

| Módszer | Végpont | Leírás |
|---------|---------|--------|
| POST | `/api/auth/register` | Új felhasználó regisztrálása |
| POST | `/api/auth/login` | Bejelentkezés, JWT token kiadása |
| POST | `/api/auth/logout` | Kijelentkezés |
| POST | `/api/auth/refresh` | Token frissítés |

### 6.2 Felhasználó

| Módszer | Végpont | Leírás |
|---------|---------|--------|
| GET | `/api/users/:id` | Felhasználó adatai (saját profil) |
| PUT | `/api/users/:id` | Felhasználó profil frissítése |
| GET | `/api/users/:id/reservations` | Felhasználó foglalásai |

### 6.3 Éttermek

| Módszer | Végpont | Leírás | Auth |
|---------|---------|--------|------|
| GET | `/api/restaurants` | Éttermek listázása | - |
| GET | `/api/restaurants/:id` | Étterem részletei | - |
| GET | `/api/restaurants/:slug` | Étterem slug alapján | - |
| POST | `/api/restaurants` | Új étterem létrehozása | Admin |
| PUT | `/api/restaurants/:id` | Étterem szerkesztése | Admin |
| DELETE | `/api/restaurants/:id` | Étterem törlése | Superadmin |
| GET | `/api/restaurants/:id/menu-items` | Menüpontok | - |
| GET | `/api/restaurants/:id/booking-availability` | Elérhető foglalási sloton-ok | - |

### 6.4 Kapacitás és Sloton

| Módszer | Végpont | Leírás | Auth |
|---------|---------|--------|------|
| GET | `/api/restaurants/:id/capacity-slots` | Sloton-ok időtartományban | Admin |
| POST | `/api/restaurants/:id/capacity-slots/bulk` | Sloton-ok tömeges feltöltése | Admin |
| PUT | `/api/restaurants/:id/capacity-slots/:slotId` | Sloton módosítása | Admin |

### 6.5 Foglalások

| Módszer | Végpont | Leírás | Auth |
|---------|---------|--------|------|
| POST | `/api/reservations` | Új foglalás létrehozása | - (Vendég is) |
| GET | `/api/reservations/:id` | Foglalás részletei | Vendég/Admin |
| PUT | `/api/reservations/:id` | Foglalás módosítása | Vendég/Admin |
| DELETE | `/api/reservations/:id` | Foglalás törlése | Vendég/Admin |
| POST | `/api/reservations/:id/cancel` | Foglalás lemondása | Vendég/Admin |
| GET | `/api/restaurants/:id/reservations` | Étterem foglalásai | Admin |

### 6.6 Ételek (Aggregált nézet)

| Módszer | Végpont | Leírás |
|---------|---------|--------|
| GET | `/api/dishes` | Aggregált étellista |
| GET | `/api/dishes?filter=...&search=...` | Szűrés, keresés |

### 6.7 System / Health Check

| Módszer | Végpont | Leírás |
|---------|---------|--------|
| GET | `/api/health` | Backend státusz ellenőrzés |

---

## 7. Biztonsági Megoldások

### 7.1 Autentikáció

- **JWT (JSON Web Tokens)**: Stateless autentikáció
- **Refresh Token**: Hosszú élettartamú token frissítéshez (cookie-ben tárolva, httpOnly flag)
- **Access Token**: Rövid élettartamú token API kérésekhez
- **Jelszóhasználat**: bcryptjs, 10+ salt rounds

### 7.2 Felhatalmazás (Authorization)

- **Role-based Access Control (RBAC)**: `guest`, `admin`, `superadmin`
- **Middleware ellenőrzés**: JWT validáció minden protected végponton
- **Szerver-oldali validáció**: Jogosultságok ellenőrzése minden műveletnél

### 7.3 Adatvédelem

- **HTTPS/TLS**: Támogatott (.env `HTTPS_KEY`, `HTTPS_CERT` alapú)
- **CORS**: Konfigurálható `CLIENT_ORIGIN`
- **Input validáció**: Email regex, dátum formátum, foglalás mérete (szerver és kliens)
- **XSS védekezés**: Angular beépített (property binding, innerHTML kerülése)

### 7.4 Adatbázis biztonság

- **MongoDB user autentikáció**: Ajánlott production-ban
- **Indexek**: Injection elleni védekezés (dokumentum-alapú, SQL injection nem lehetséges)
- **Validáció**: Mongoose schemákban type checking

---

## 8. Telepítés és Futtatás

### 8.1 Előfeltételek

- Docker és Docker Compose telepítve
- vagy: Node.js 24+, MongoDB 8.0.17, npm/yarn

### 8.2 Docker-alapú telepítés (ajánlott)

```bash
# Repository klónozása
git clone https://github.com/OcztosKaroly/restaurant.git
cd restaurant

# .env fájl másolása
cp .env.example .env

# Docker konténerek indítása
docker-compose up --build
```

**Elérhetőség:**
- Frontend: http://localhost:7400
- Backend: http://localhost:3000
- MongoDB: localhost:27017 (konténeren belüli, host-ról nem közvetlenül elérhető)

### 8.3 Helyi fejlesztés (Node.js)

```bash
# Backend
cd server
npm ci
npm run dev

# Frontend (másik terminál)
cd client
npm ci
npm run start
```

Viszont a docker-compose alapvetően elvégzi

### 8.4 Demó adatok betöltése

Automatikusan lefut a db összeállítását követően

---

## 9. Fejlesztési Munkafolyamat

### 9.1 Branch stratégia és verziókezelés

A fejlesztés alapvetően két gépen történt, így szükséges volt Git használata.

Új funkciók feltöltéséhez a dev brach volt használva.

### 9.2 Tesztelés

Főként széleskörű manuális tesztelés lett végezve a projekten.

---

## 10. Ismert Korlátozások és Jövőbeli Fejlesztések

### 10.1 Jelenlegi korlátozások

1. **Fizetés feldolgozás**: Még nincs integráció (Stripe, PayPal, stb.)
2. **Email notifikáció**: Bejelentkezési megerősítés, foglalási megerősítés és lemondás email nincsen
3. **Többnyelves támogatás**: Jelenleg csak magyar + angol kódmegjegyzések
4. **Rate limiting**: Fejlesztési verzióban nincsen
5. **Képfeltöltés**: Az `multer` integrálva van, de a feltöltött fájlok csak lokálisan kerülnek be

### 10.2 Jövőbeli fejlesztési lehetőségek

- [ ] Fizetés integrálás (Stripe/PayPal)
- [ ] Email/SMS notifikáció
- [ ] Google Calendar integráció
- [ ] Többnyelves felület (i18n)
D
---

## 11. Köszönetnyilvánítás és Megjegyzések

Fejlesztés során az **AI (GitHub Copilot)** eszközökre erősen támaszkodtam. Így szeretném megköszönni a hozzájárulását a GPT 5.3 Codex-nek és Claude Haiku 4.5-nek, akik szinte bármikor a rendelkezésemre álltak. A kooperáció során készült írásos beszélgetést a `prompts/` mappában lehet megtalálni. Olvasható formában pedig a `prompts/readable/` mappában.

---

## 12. Kontakt és Támogatás

- **Repository**: https://github.com/programrendszerek-fejlesztese-2026/projektmunka-OcztosKaroly
- **Fejlesztő**: Ocztos Károly Levente
- **Intézmény**: Szegedi Tudományegyetem
- **Tárgy**: Programrendszerek fejlesztése
- **Félév**: 2025/26/2

---

**Dokumentáció verziója**: 1.0 
**Utolsó frissítés**: 2026. május 6. 
**Státusz**: Lezárt
