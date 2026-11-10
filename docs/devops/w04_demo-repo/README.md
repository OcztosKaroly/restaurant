# Kész referenciaállapot – 4. heti CI-demó

A teljes CI-workflow is rendelkezésre áll. Ugyanaz az alkalmazás és ugyanazok a tesztek szerepelnek itt, mint a start állapotban; a megoldás az automatizált folyamat hozzáadása. Ez ellenőrizhető referencia és órai tartalék, nem előre gyártott futási bizonyíték.

# A példa használata

Ez egy önálló oktatási repó a 4. héthez. A kis HTTP API a feladatcímek whitespace-ét normalizálja; üres vagy 80 karakternél hosszabb normalizált címet nem fogad el. Nincs adatbázis, bejelentkezés vagy feladatlista. A Python szabványos HTTP-szervere itt tanulási eszköz, nem production webszerver.

| Végpont | Viselkedés |
| --- | --- |
| GET /healthz | 200, a folyamat válaszol. |
| GET /readyz | Induláskor 503; STARTUP_DELAY elteltével 200 és ready állapot. |
| GET /version | A buildben megadott APP_REVISION értéke. |
| GET /normalize?title=... | 200 és normalizált cím, hibás bemenetnél 400. |
| Más út | 404. |

## Mi a feladat?

Térképezd fel a tesztelés és a csomag útját; futtass jó alapállapotot, majd külön kódhibát és célcímhibát. A hibát javítsd, ne az ellenőrzést gyengítsd. A részletes oktatói lépéseket a csomag `OKTATOI-FORGATOKONYV.md` fájlja tartalmazza. Az AI használható a feltérképezéshez, de a kliens helyét, a jobfüggést és a kapuk állítását neked kell elmagyaráznod.

## Gyors helyi indítás

Előfeltételek: Python 3.12 és venv, Docker Engine / Docker Desktop Linux-konténerekkel, Docker Compose v2, Bash, Git, sha256sum. Windows alatt WSL2 Bash ajánlott. Az első build és a Ruff telepítése hálózatot igényel. Parancsok e repó gyökeréből:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m ruff check .
python -m unittest -v
bash scripts/build.sh
bash scripts/integration.sh
python -m json.tool reports/smoke.json
```

A build `dist/image.tar` fájlt és kísérő azonosítókat készít. Az integration script ellenőrzi és betölti a képet, elindítja, majd a host `127.0.0.1:8081` címén vizsgálja. Végül leállítja a saját Compose stacket; a `reports/` könyvtárban megmarad a diagnosztika. A következő próba felülírhatja a munkafájlokat, ezért a fontos eredményeket előbb más néven mentsd.

| Beállítás | Alapérték és jelentés |
| --- | --- |
| APP_REVISION | local; csak buildkor, a képbe kerül. |
| EXPECTED_REVISION | Helyben az átadott manifestből; a CI-ben az esemény SHA-jához is összevetjük. |
| HOST_PORT | 8081; a hoston publikált port. Belső port mindig 8080. |
| API_URL | http://127.0.0.1:HOST_PORT; a teszt tényleges célja. |
| STARTUP_DELAY | 2 másodperc; a készülődés szimulációja. |
| READY_TIMEOUT | 10 másodperc; a readiness-várakozás kerete. |
| COMPOSE_PROJECT_NAME | ci04-local; párhuzamos példányhoz adj egyedi nevet. |

## Mi hol van?

`app.py`: alkalmazás; `test_app.py`: három unit tesztmódszer; `requirements-dev.txt` és `pyproject.toml`: Ruff; `Dockerfile`: nem root alkalmazáskép; `compose.yaml`: kizárólag a már elkészített kép indítása; `scripts/build.sh`: csomagolás; `scripts/integration.sh`: betöltés, életciklus és takarítás; `scripts/smoke.py`: korlátos readiness és négy HTTP-ellenőrzés.

A `dist/`, `reports/` és `.venv/` nem verziókövetett bemenet. A tar ellenőrzőösszege, a Docker image-ID és a commit SHA külön azonosító; a tag önmagában nem immutable. A változó `python:3.12-slim` alapimage miatt egy későbbi újrabuild nem garantáltan bitazonos.

## GitHub Actions

Az **állapotmappa teljes tartalma** legyen a saját repository gyökerében, rejtett `.github` könyvtárral együtt. A kurzus alkönyvtárából a workflow nem indul automatikusan. Main célágú PR és mainre történő push indítja; a lint és unit párhuzamos, utána build, majd integration.

A build artifactként adja át a képet, az integration nem épít újat. A candidate artifact a HTTP-teszt előtt készül, ezért piros futásból nem tekinthető ellenőrzött kiadásnak. Nincs registry-push, deployment vagy külön secret. A branch protection / ruleset beállítása nem része a workflow fájlnak.

A GitHubon őrizd meg az eseményt, a run URL-t, a SHA-t és a jobok eredményét. PR-nél a vizsgált SHA alapértelmezetten merge commit lehet. Saját jelentést REPORT.md, AI-használati feljegyzést AI-NOTES.md néven készíts; a kezdő repó ezeket szándékosan nem tölti ki előre.
