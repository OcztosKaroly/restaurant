# Órai feladat – egy konténercsomag biztonsági átvilágítása

## A rendszer

Az `app.py` standard könyvtáras HTTP API. A `/healthz` 200-at ad; a `/private` hiányzó vagy rossz
Bearer-tokenre 401-et, érvényesre 200-at. A token futáskor fájlból érkezik, értékét nem írjuk ki.
A `client.py` egy külső könyvtárra épülő kliens; ugyanabba a csomagba (image) kerül, mint a szerver.
A csomag a `Dockerfile` alapján, a `requirements.txt` függőséglistából épül.

## A feladat

Az oktatóval közösen, lépésenként:

1. Térképezzük fel, miből áll össze a futó csomag, és mit kell biztonsági szempontból megvizsgálni.
2. Értelmezzük a vizsgálati eredményeket (`reports/<változat>/`): mi az, ami a mi saját
   függőségeinket érinti, és mi jön az alapimage-ből?
3. Egy kiválasztott leletnél ellenőrizzük forrással, hogy a hiba feltételei a mi kódunkban
   előállnak-e.
4. Ha indokolt, készítsünk célzott javítást, és bizonyítsuk, hogy működik.

## Szabályok a javításhoz

- A `requirements.txt` nem változik: ez az összehasonlítási alap.
- A javított függőséglista a `requirements-fixed.txt` fájlba kerül, ugyanabban a formátumban.
- Csak a szükséges változtatás kerüljön bele, és a választott verziót forrással kell indokolni.
- Nem kell automatikusan a legfrissebb verzió; a választás oka legyen kimondva.

## Mikor kész?

- A javított csomag felépül, és külön összetevő-lista és jelentés tartozik hozzá.
- A kiválasztott lelet már nem szerepel az új jelentésben.
- A működési próbák (200 / 401 / 200) változatlanul teljesülnek.
- A kiadási kapu eredménye külön megállapítás: más összetevők miatt maradhat BLOCK.

## Opcionális kiegészítés: automatizált ellenőrzés (GitHub Actions)

`.github/workflows/security.yml`, neve `security`; `main` célágú pull requestre és `main` pushra
indul. `permissions: contents: read`, egy `security` job, `ubuntu-latest`, 20 perces timeout.
Lépések:

- Checkout, `persist-credentials: false` beállítással.
- Python 3.12 előkészítése.
- `bash fazis/2-atvilagitas.sh fixed`
- `python3 policy/kapu.py reports/fixed/vulnerabilities.json --out reports/fixed/kapu.json`
- A `reports/` feltöltése `always()` feltétellel, `security-reports-${{ github.sha }}` néven,
  7 nap megőrzéssel, hiányzó fájlokra `warn` beállítással.

Teljes commitazonosítóra rögzített actionök:

| Action | Rögzített commit |
| --- | --- |
| actions/checkout (v6) | `d23441a48e516b6c34aea4fa41551a30e30af803` |
| actions/setup-python (v6) | `ece7cb06caefa5fff74198d8649806c4678c61a1` |
| actions/upload-artifact (v4) | `ea165f8d65b6e75b540449e92b4886f43607fa02` |

Ne legyen `continue-on-error`, `|| true`, elnyelt hibakód, registry-push vagy deploy, és ne kerüljön
fel titok vagy privát kulcs. A kapu a valós UTC-dátumot használja; a `--today` csak a helyi próbához
tartozik.
