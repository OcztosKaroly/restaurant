# Oktatói fázisszkriptek

Ezek a szkriptek a `demo-parts/OKTATOI-FORGATOKONYV.md` parancsait foglalják
bemutatható, egymásra épülő fázisokba. Bármelyik könyvtárból
indíthatók; a demóparancsokat mindig a munkamásolatban futtatják.

Ugyanez a fáziskészlet a `demo-parts/01-start/fazis` és a
`demo-parts/02-complete/fazis` mappában is megtalálható. Az ottani példányok
mindig közvetlenül a saját szülő demómappájukon dolgoznak. Nincs
munkamásolat-készítés, ideiglenes munkakönyvtár vagy külső útvonal.

A ZIP kicsomagolása után például:

```bash
cd 11/demo-parts/01-start
./fazis/00-elokeszites.sh
./fazis/01-alkalmazas-es-megfigyeles.sh
```

Normál órai sorrend:

```text
00 → 01 → 02 → 03 → 04 → 05 → 06 → 09
                                      └→ 07 → 08 ┘
```

A `07` és `08` opcionális: kizárólag a scrape-hibás kísérlethez
kellenek. A fázisok nem használnak globális Docker-takarítást; minden
Docker-műveletet a munkamásolat `lab.py` segédprogramja végez.

A teljes oktatói felépítés a `01-start` mappában mutatható be. A
`02-complete` kész referenciában a megfigyelés már adott, ezért ott a `01`
és `02` fázis kihagyható; a `00` ezt az állapotot automatikusan felismeri.

Az egyedi hostportokat a demó README-jében leírt `W11_API_PORT`,
`W11_PROM_PORT`, `W11_GRAFANA_PORT` és `W11_TEMPO_PORT` változókkal lehet
megadni. Ezeket minden fázis futtatásakor azonosan kell átadni.

