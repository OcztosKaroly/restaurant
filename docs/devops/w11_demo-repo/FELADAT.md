# Órai feladat – mérés, recovery, tartós kontroll

A működő API és megfigyelési réteg adott. A `load.js` smoke profilját alakítsd át reprodukálható terhelési szerződéssé:

1. Egy `steady` szcenárió, `constant-arrival-rate`: rate20, timeUnit1s, duration30s, preAllocatedVUs20, maxVUs40, gracefulStop5s.
2. Három threshold: `business_success: ['rate>0.99']`, `http_req_duration: ['p(95)<250']`, `dropped_iterations: ['count==0']`.
3. A kéréskód, összetett üzleti check, a metrika és a handleSummary maradjon meg. Egy iteráció egy kérés, retry és átirányítás nélkül.
4. `profile-check`, `load baseline`, `verify --phase ready` eredménye legyen megfelelő. Nevezd meg a tényleges kérésszámot és az egységeket.
5. A kontrollált incidens után készíts két hipotézist és hozzájuk cáfoló ellenőrzést. Utána a jó profil visszaállításával és friss méréssel igazold a recoveryt.
6. Töltsd ki a `RUNBOOK.md` és `POSTMORTEM.md` fájlokat a saját `.lab` bizonyítékokra hivatkozva. A postmortem kontrollja a rossz jelöltet elutasító kapu legyen, pozitív és negatív próbával.

A kilépési kódok jelentése: load siker0, thresholdhiba99; kapu elfogadás0, elutasítás és rollback3; eszköz-/konfigurációs hiba1. Elutasítás után is kell új recovery-mérés.

Nem feladat az app, a metrikák, az ellenőrző helper, a tesztek vagy a küszöbértékek átírása. A k6/VU növelése a megadott feladatban nem javítás. A megfigyelt probléma foglalt munkakapacitás, nem bizonyított CPU-throttling.
