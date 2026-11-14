# A gyakorlat fázisai

Ezek a szkriptek az oktatói forgatókönyv parancsait tartalmazzák az eredeti
sorrendben, magyarázó kommentekkel. Minden fázis a munkapéldány gyökerére áll,
ezért a gyökérből így futtatható:

```bash
bash fazis/00-elokeszites.sh
bash fazis/01-celpontok-es-allapotok.sh
```

Mindig frissen kimásolt `01-start` vagy `02-complete` munkapéldányból indulj. A
fázisok egymásra épülnek, és szándékosan módosítják a klasztert, valamint a
helyi Git-történetet. Egy fázist ne ismételj meg vakon; sikertelen vagy megszakított
futás után előbb olvasd el az aktuális állapotot.

## Sorrend

1. `00-elokeszites.sh` – venv, helyi eszközök, bootstrap és alapellenőrzés.
2. `01-celpontok-es-allapotok.sh` – context, namespace-ek és values fájlok.
3. Az első agent-prompt után: `02-chart-ellenorzes.sh`.
4. `03-helm-release-es-rollback.sh` – jó release, szándékos hiba, rollback.
5. A második agent-prompt után: `04-git-es-argocd.sh`.
6. `05-drift-es-self-heal.sh` – kézi drift, majd szabályozott visszaállítás.
7. `06-hibas-git-kiadas-es-javitas.sh` – hibás commit és tartós Git-javítás.
8. `07-promotion.sh` – ugyanazon v2 artifact továbbadása.
9. Opcionálisan: `08-opcionalis-prune.sh`.
10. Az óra végén: `09-takaritas.sh`.

A `02`, `04`, `05`, `06`, `07` és `08` fázis interaktív terminálban megáll
azokon a pontokon, ahol a kimenetet értelmezni kell. Enterrel lehet továbblépni.

## Szándékos hibák

A 3. fázis hiányzó Helm image-et telepít, ezért az `upgrade` hibája elvárt.
A 8. fázis utolsó ConfigMap-lekérdezése `NotFound` eredményt kell adjon.
A szkriptek ezeket ellenőrzik: a várt hibát bizonyítékként kezelik, a váratlan
sikert viszont hibának tekintik.

Az agent-promptok, az oktatói kérdések és a részletes elvárt eredmények a
csomag gyökerében lévő `PROMPTOK.md`, illetve `OKTATOI-FORGATOKONYV.md`
fájlban találhatók.
