# 5. heti DevSecOps-demó – kiinduló állapot

Egy kis helyi webes szolgáltatást (`app.py`) és a hozzá tartozó klienst (`client.py`) vizsgálunk.
Ugyanabba a konténercsomagba (image) kerülnek. Az órán fázisonként egy-egy szkriptet futtatunk,
és közösen értelmezzük, amit kiír.

## Előfeltételek

Docker (Linux-konténerek) Compose v2-vel, Bash, Git, Python 3 és OpenSSL. Az első csomagépítés és a
scanner adatbázisának letöltése internetet és néhány GB szabad helyet igényel.
A szolgáltatás csak a saját gépen, `127.0.0.1` címen érhető el, kitalált mintajelszóval.

## Fázisok

| Szkript | Mit csinál? |
| --- | --- |
| `fazis/0-elokeszites.sh` | Eszközök ellenőrzése, mintajelszó, alapcsomag építése, scanner-adatbázis letöltése (óra előtt). |
| `fazis/1-rendszer.sh` | Elindítja a szolgáltatást, és három működési próbát végez. |
| `fazis/2-atvilagitas.sh` | Felépíti a csomagot, összetevő-listát (SBOM) és sérülékenységi jelentést készít, összefoglalja. |
| `fazis/3-javitott-csomag.sh` | A `requirements-fixed.txt` alapján új csomagot épít, átvilágít, kipróbál, és összeveti a régivel. |
| `fazis/4-kapu.sh` | A kiadási kapu döntése a valódi jelentésekre, és a kapu saját próbája ismert bemenetekkel. |
| `fazis/5-git-tortenet.sh` | Külön gyakorló Git-tárolóban megmutatja, hogy a törölt fájl a történetben megmarad. |
| `fazis/6-jelszocsere.sh` | Lecseréli a mintajelszót, és kétoldalról ellenőrzi: a régi nem nyit, az új igen. |
| `fazis/7-alairas.sh` | Ujjlenyomat, digitális aláírás, egy bájtos módosítás és egy „támadói” kulcscsere. |
| `fazis/8-leallitas.sh` | Leállítja a szolgáltatást. |

Mindegyiket a mappa gyökeréből futtasd, pl. `bash fazis/1-rendszer.sh`. A `fazis/kozos.sh` és a
`fazis/segedek.py` segédfájl, ezeket a fázisszkriptek használják.

Alapértelmezett beállítások: projekt `sec05-ora`, csomagnév-előtag `sec05-ora`, port `8082`. Ha egy
gépen két példány fut (pl. főpróba), a második előtt állíts be másikat:
`export COMPOSE_PROJECT_NAME=sec05-proba IMAGE_PREFIX=sec05-proba HOST_PORT=8083`.

## Mi hova kerül?

`dist/` – elmentett csomagok, `reports/` – jelentések, `.cache/` – scanner-adatbázis,
`.local-secrets/` – mintajelszó és aláírókulcs, `.lab/` – gyakorló Git-tároló. Ezek nem a forrás
részei (`.gitignore`), és a `.local-secrets` mappát soha ne oszd ki.

A szolgáltatás minden kérésnél újraolvassa a jelszófájlt. A fájlos Compose secret nem központi
titokkezelő, a helyi aláírás pedig nem intézményi kiadói identitás.
