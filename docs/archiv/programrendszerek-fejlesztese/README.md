> **Archív dokumentum:** ez a README a **Programrendszerek fejlesztése** tárgy
> korábbi követelményrendszeréhez készült. A jelenlegi DevOps projekt aktuális
> útmutatója a repository gyökerében található [README.md](../../../README.md).

## Archivált futtatási útvonal

A korábbi programrendszerek fejlesztéséhez használt Docker Compose-futtatási
útvonal archiválva lett. A korábbi `docker-compose.yml`, környezeti
konfigurációs minták és Compose-specifikus Dockerfile-ok itt, `.archived`
kiterjesztéssel találhatók. Ezek történeti dokumentációt és visszakereshető
projektállapotot őriznek, nem az aktuális DevOps-futtatás részei.

# Étterem foglalási rendszer

Ez a repository egy egyetemi projektként készített, teljes web-rendszert mutat be. A rendszer egy étteremfoglaló alkalmazás, ahol a vendégek éttermeket böngészhetnek és foglalhatnak, az adminok pedig a kapacitást és a foglalásokat kezelhetik.

## Rövid áttekintés

Az alkalmazás MEAN stackben készült, három fő rétegből áll:

- adatbázis: MongoDB
- szerver oldal: Node.js + Express REST API
- webalkalmazás: Angular kliens

A projekt emellett tartalmaz:

- konténerizált futtatási környezetet Docker Compose-szal
- szoftveres dokumentációt a [docs](docs) mappában
- AI prompt-elemzéshez gyűjtött anyagokat a [promptanyagok](./prompts) mappában

## Mit tud az alkalmazás

- éttermek listázása és részleteinek megjelenítése
- menük és ételek böngészése
- foglalási felület időpont- és kapacitáskezeléssel
- regisztráció és bejelentkezés JWT-alapú azonosítással
- szerepkör-alapú működés vendég és admin felhasználóknak
- kapacitás-alapú foglalási logika, visszavonással együtt
- konténerből futtatható fejlesztői környezet

## Technológiai stack - MEAN stack

- Frontend: Angular, TypeScript, SCSS
- Backend: Node.js, Express
- Adatbázis: MongoDB, Mongoose
- Hitelesítés: JWT, bcryptjs, cookie-parser
- Futási környezet: Docker, Docker Compose, Nginx

## A projekt szerkezete

```text
restaurant/
├── client/      # Angular webalkalmazás
├── server/      # Express REST API és adatkezelés
├── docs/        # Projektdokumentáció és promptok
├── docker-compose.yml.archived
└── README.md
```

## Előfeltételek

Ha Dockerrel futtatod az egészet, elegendő a következő:

- Docker
- Docker Compose

Ha külön akarod futtatni a részeket, akkor még szükséges:

- Node.js 24 vagy újabb
- npm
- MongoDB példány

## Környezeti változók

A korábbi konfigurációs minta az
[`.env.example.archived`](.env.example.archived) fájlban maradt meg.

```bash
cp .env.example.archived .env
```

Ha production-szerű beállítást szeretnél, a
[`.env.production.example.archived`](.env.production.example.archived) fájl is
használható történeti mintaként.

Legalább ezeket érdemes helyesen kitölteni:

- `JWT_SECRET`
- `REFRESH_TOKEN_PEPPER`
- `CLIENT_ORIGIN`
- `MONGO_URI`

Időalapú értékeknél, amelyek `_MS` végződésűek, egész millimásodperc értéket kell megadni.

## Futtatás Dockerrel

Ez az ajánlott futtatási mód.

```bash
cp .env.example.archived .env
docker compose -f docker-compose.yml.archived up --build
```

### Elérhetőségek

- Frontend: http://localhost:7400
- Backend health check: http://localhost:3000/api/health
- MongoDB: localhost:27017

## Helyi fejlesztés Docker nélkül

### Backend

```bash
cd server
npm ci
npm run dev
```

### Frontend

```bash
cd client
npm ci
npm run start
```

## Hasznos parancsok

### Frontend build

```bash
cd client
npm run build
```

### Frontend teszt

```bash
cd client
npm test
```

### Backend normál indítás

```bash
cd server
npm start
```

## API és dokumentáció

- A részletes adatmodell leírása: [docs/database-plan.md](docs/database-plan.md)
- A jelenlegi implementációs állapot: [docs/application-status.md](docs/application-status.md)
- További fejlesztési jegyzetek: [docs/ideas.md](docs/ideas.md)
- AI prompt anyagok: [promptanyagok](./prompts)

## Megjegyzés a beadási követelményhez

A repository tartalmaz külön dokumentációt és futtatási útmutatót is. Ez a README kifejezetten azt a célt szolgálja, hogy a rendszer elemei telepíthetők és futtathatók legyenek, illetve gyorsan áttekinthető legyen a projekt szerkezete.

## Kiegészítő információ

- MongoDB image: `mongo:8.0.17`
- Backend Node image: `node:24`
- Frontend: Angular fejlesztői szerver a 7400-as porton

## Fejlesztési státusz

A projekt dokumentált, konténerből futtatható, és a főbb rendszerkomponensek elkülönítve vannak kezelve. A részletes funkcionális státusz a [docs/application-status.md](docs/application-status.md) fájlban található.
