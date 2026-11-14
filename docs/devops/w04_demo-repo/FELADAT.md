# Cél: a kézi ellenőrzésből CI

A meglévő alkalmazás szerződése: a cím szélső whitespace karakterei eltűnnek, a belsők egy szóközzé válnak, a normalizált cím hossza 1–80 karakter. A teszteket az automatizálás során ne változtasd meg.

## A kész workflow követelményei

- `.github/workflows/ci.yml`, neve `ci`; mainre push és main célágú pull_request indítja.
- `permissions: contents: read`, Bash parancsok, véges job-timeoutok.
- `lint` és `unit` külön, párhuzamos job: Python 3.12, `python -m ruff check .`, illetve `python -m unittest -v`.
- A lint telepítse a requirements-dev.txt-t. A pip-cache csak gyorsítás; ne helyettesítse a telepítést.
- `build` mindkettőre vár; `APP_REVISION=${{ github.sha }}` mellett hívja a `scripts/build.sh` fájlt.
- A dist/ artifact neve `candidate-image-${{ github.sha }}`, megőrzése 7 nap, hiányzó fájl hiba.
- `integration` a buildre vár, új runneren letölti ugyanazt az artifactot dist/ alá, majd futtatja a `scripts/integration.sh` fájlt, új build nélkül.
- Integrációs környezet: EXPECTED_REVISION a github.sha, HOST_PORT 8081, API_URL http://127.0.0.1:8081, STARTUP_DELAY 2, READY_TIMEOUT 10; COMPOSE_PROJECT_NAME `ci04-${{ github.run_id }}-${{ github.run_attempt }}`.
- Az integration végén `always()` mellett a reports/ is artifact legyen `diagnostics-${{ github.sha }}` néven, 7 napra. A teszt hibája továbbra is piros eredmény maradjon.
- A checkout ne őrizze meg a hitelesítési adatokat. Az actionöket ellenőrzött teljes commit SHA-ra rögzítsd, verziómegjegyzéssel. Nincs registry, deployment vagy saját secret.

## Mit kell megérteni?

Mi különbözteti meg a lintet a unittól? Mit visz át az artifact, és mit nem visz át a needs? Hol fut a HTTP-kliens? Melyik forráshoz tartozik a kép? Hol látszik egy sikertelen teszt bizonyítéka? Miért nem jelenti a candidate artifact létezése, hogy a csomag már ellenőrzött kiadás?

Kész állapot: négy megfelelően összekötött job; helyben zöld lint, három unit teszt és readiness + négy HTTP-ellenőrzés; GitHubon külön, tényleges futással igazolandó eredmény.
