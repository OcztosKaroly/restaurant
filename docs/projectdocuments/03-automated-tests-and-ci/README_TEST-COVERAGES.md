# Automatizált tesztek kódlefedettsége

## Cél és értelmezés

Ez a dokumentum a backend és a frontend unit tesztjeinek kódlefedettségi
eredményeit rögzíti. A százalékok azt mutatják, hogy az adott futtatás során
a lefedettségmérő által vizsgált, tesztből betöltött forráskód mekkora része
futott le.

Az eredmények a 2026. november 14-i helyi futásokból származnak. A
lefedettség nem önálló minőségi mutató: a lefedett sorok és ágak lefutása nem
bizonyítja, hogy minden üzleti elvárásra megfelelő ellenőrzés készült. A
backend és frontend eltérő mérőeszközt használ, ezért az összesített
százalékaik közvetlen összehasonlítása nem értelmezhető.

## Backend

A backend lefedettségi riportja a Node.js beépített
`--experimental-test-coverage` mérésével készül. A parancs csak a
`server/test/*.test.js` unit teszteket futtatja; az integrációs és
rendszertesztek nem részei ennek a riportnak.

Futtatás a repository gyökeréből:

```powershell
Set-Location .\server
node --experimental-test-coverage --test test/*.test.js
```

| Forrásfájl / összesítés | Sorok | Ágak | Függvények |
|---|---:|---:|---:|
| `middlewares/login-rate-limit.middleware.js` | 80,87% | 59,09% | 83,33% |
| `middlewares/reservation-limit.middleware.js` | 82,14% | 85,71% | 100,00% |
| `services/auth.service.js` | 76,57% | 80,00% | 70,59% |
| `services/booking.service.js` | 72,03% | 100,00% | 46,15% |
| `services/catalog-mapping.service.js` | 100,00% | 100,00% | 100,00% |
| **Összes vizsgált backendfájl** | **77,96%** | **77,78%** | **69,77%** |

## Frontend

A frontend riportot az Angular unit-test futtató Vitest V8 coverage
providere készíti. A mérés a frontend unit tesztek által lefedett fájlokat
mutatja.

Futtatás a repository gyökeréből:

```powershell
Set-Location .\client
npm ci
npm test -- --watch=false --coverage
```

| Forrásfájl / összesítés | Utasítások | Ágak | Függvények | Sorok |
|---|---:|---:|---:|---:|
| `src/app/components/navbar/navbar.component.html` | 48,70% | 43,75% | 0,00% | 56,00% |
| `src/app/components/navbar/navbar.component.ts` | 60,71% | 75,00% | 57,14% | 54,54% |
| `src/app/services/api-auth.service.ts` | 60,00% | 56,52% | 60,00% | 61,36% |
| `src/app/services/auth.service.ts` | 75,00% | 56,66% | 70,58% | 75,00% |
| **Összes vizsgált frontendfájl** | **58,98%** | **58,92%** | **62,22%** | **63,34%** |

## Korlátok

- A backend eredménye csak a unit tesztfuttatásban betöltött öt backendfájlt
  foglalja össze; nem a teljes Express alkalmazásra vagy minden route-ra
  vonatkozó teljes projektlefedettség.
- A frontend eredménye a Vitest riportjában megjelenő négy fájlt és azok
  összesítését tartalmazza; ez sem jelenti a teljes Angular alkalmazás
  lefedettségét.
- A riportokat a kód vagy a tesztek változásakor újra kell futtatni. A
  táblázatok pillanatfelvételt mutatnak, nem garantált, állandó értékek.
