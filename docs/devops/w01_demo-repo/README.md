# Title Normalizer – 01. heti gyakorlóprojekt

Ez egy szándékosan kicsi Python-projekt, amely felhasználótól érkező címeket készít elő további feldolgozásra. A `normalize_title()` függvény jelenleg:

- szöveggé alakítja a kapott értéket;
- eltávolítja a cím eleji és végi whitespace-t;
- elutasítja az üres és a 120 karakternél hosszabb címeket;
- visszaadja a normalizált címet.

A projekt nem webalkalmazás, nincs benne adatbázis és nem kell elindítani szervert. Az `app.py` tartalmazza a működést, a `test_app.py` pedig a jelenlegi viselkedés példáit és automatikus ellenőrzéseit.

## Fejlesztői környezet és baseline

Ismerd meg a repository fájljait, majd készíts helyi Python-környezetet és futtasd a teszteket:

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements-dev.txt
python -m pytest -q
```

A kiinduló állapotban három tesztnek kell sikeresen lefutnia. Piros vagy ismeretlen baseline mellett ne kezdj új funkció fejlesztésébe.

## A feladat

A címek később egysoros felületen jelennek meg, ezért a normalizáló utasítson el **minden `\n` vagy `\r` sortörést tartalmazó címet** `ValueError` kivétellel. A normál, egysoros címek jelenlegi viselkedése nem változhat meg.

Dolgozz kis, ellenőrizhető lépésekben:

1. Készíts saját branchet: `git switch -c feat/<azonosito>-multiline-title`.
2. Térképezd fel a projektet és fogalmazd meg, hol érdemes tesztelni és módosítani. Ehhez AI-t is használhatsz.
3. Először készíts olyan célzott tesztet, amely a hiányzó viselkedést mutatja meg, és futtasd a javítás előtt.
4. Készíts minimális implementációt. A funkcionális változtatás legfeljebb az `app.py` és `test_app.py` fájlokat érintse.
5. Vizsgáld át a diffet, majd futtasd a célzott és a teljes tesztkészletet.
6. Commitold a változtatást, és dokumentáld röviden a probléma, döntés, javítás és ellenőrzés lényegét a `REPORT.md` fájlban.

Az AI feladata lehet a projekt feltérképezése, tesztesetek vagy kockázatok javaslata. A generált változtatás nem bizonyíték: neked kell értened a diffet, futtatnod az ellenőrzéseket és indokolnod legalább egy elfogadott vagy elutasított AI-javaslatot az `AI-NOTES.md` fájlban.

## Ellenőrzési pontok

```bash
git status
python -m pytest -q
git diff --check && git diff
python -m pytest -q
```

A kész megoldásban a teljes tesztkészlet zöld, a változás kicsi és a Git-munkafa tartalma pontosan ismert.
