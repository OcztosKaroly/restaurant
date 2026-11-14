# 8. hét – Helm és GitOps: futtatható munkapéldány

Ebben a kezdő munkapéldányban az API, a values, a tesztek és a labor-infrastruktúra készen van. Az agent órai feladata a hiányzó `chart/templates/workload.yaml` és `argocd/applications.yaml` elkészítése a FELADAT.md alapján. A `02-complete` ugyanennek a kész forráskódját tartalmazza. Mindkét csomag reprodukálható v1 konfigurációból indul; az infrastruktúrát startból is előre el lehet készíteni.

A bemutató egy kicsi HTTP API-n keresztül teszi láthatóvá a kívánt állapot, a renderelt manifest, a futó workload és a felhasználói válasz kapcsolatát. Az API JSON-ban visszaadja a build verzióját, a környezeti üzenetet és a Pod nevét.

## Mire használjuk az eszközöket?

| Eszköz | Feladat |
| --- | --- |
| Git | A chart és az értékek verziózása; commit és helyi push. |
| Helm | Lint, renderelés; a `helm-lab` namespace-ben release és rollback. |
| Docker és kind | Helyi image-ek, elkülönített Kubernetes-klaszter. |
| kubectl | API-ellenőrzés, rollout, Pod-események, Application-státusz. |
| Argo CD | A Gitből renderelt kívánt állapot fenntartása stagingben és production-like környezetben. |
| Agent | Két kis deklaráció elkészítése, majd bizonyítékon alapuló diagnózis. |

A `lab.py` előkészít és rövidít: minden végrehajtott külső parancsot kiír. Nem helyettesíti a Helm- vagy Argo CD-működést saját szimulációval. A szinkronizációt valódi application controller végzi.

## Feltételek és elkülönítés

- Linux, macOS vagy WSL2; Python 3.10+, Git, működő Docker. Az élő audit Linux amd64 gépen történt.
- Dockernek ajánlott legalább 4 CPU, 6 GB RAM és 8–10 GB szabad tárhely. Az első letöltés időigényes; órakezdés előtt készítsd elő.
- Internet az eszközök, base image-ek és Argo CD letöltéséhez kell. GitHub-fiók, cloud account és külső Git-repository nem kell.
- Tesztelt verziók: kind 0.33.0, Kubernetes 1.34.11, Helm 4.3.0, Argo CD 3.5.3. Az eredeti Argo telepítőmanifest SHA-256 ellenőrzött; a helyi másolatban az Always pull policy IfNotPresent lesz, hogy a betöltött image-eket használja.
- A klaszter neve `devops08`; a kubeconfig csak a munkapéldány `.local/kubeconfig` fájljába kerül. A globális kubeconfig nem módosul.
- Már létező azonos nevű klasztert vagy inicializált munkapéldányt a bootstrap nem ír felül. Egy gépen egyszerre egy normál demópéldány fusson.
- A Git-szerver kizárólag a kind klaszteren belül érhető el, csak olvasásra. A push a gazdagépen lévő bare repositoryba történik. Nincs internetes publikálás.

A laborbeli Git-protokoll hitelesítés nélküli, titkot nem tartalmazó oktatási megoldás. Éles környezetben hitelesített Git-elérés és más infrastruktúra szükséges. A `production-like` szintén helyi oktatási namespace, nem valódi éles környezet.

A teljes gyakorlat sorszámozott, magyarázó kommentekkel ellátott parancssorai
a [`fazis/`](fazis/README.md) könyvtárban találhatók.

## Óra előtti előkészítés

**Másold a választott start vagy complete mappát külön munkakönyvtárba.** A másolatban dolgozz; ne az eredeti tananyagpéldányt módosítsd. A bootstrap ebben a másolatban új Git-repositoryt inicializál, helyi névvel és e-maillel. Meglévő `.git` könyvtár esetén leáll.

A munkapéldány gyökerében:

```bash
python3 -m venv .venv
source .venv/bin/activate
python3 -m pip install -r requirements.txt
python3 scripts/install-tools.py
export PATH="$PWD/.tools:$PATH"
python3 lab.py bootstrap
```

Ha a tesztelt eszközök már telepítve vannak, az `install-tools.py` kihagyható. A wrapper először a `KIND_BIN`, `HELM_BIN`, `KUBECTL_BIN` környezeti változót, majd a helyi `.tools` fájlt, végül a PATH-ot használja. Az opcionális tooltelepítő csak `.tools` alá ír, és ellenőrzi a kiadások checksumját.

A bootstrap létrehozza a klasztert, a namespace-eket és a belső Git-szervert; megépíti és betölti az API v1/v2 image-ét; telepíti Argo CD-t és az AppProjectet. **Nem telepíti az Applicationöket és az API-workloadot.** Start állapotban a hiányzó két fájl nem akadálya az előkészítésnek.

```bash
bash scripts/k.sh get nodes
bash scripts/k.sh -n argocd get pods
bash scripts/k.sh -n gitops-system get pods
git log --oneline -1
```

Mindkét infrastruktúra-namespace-ben várj működő Podokat. Hiba esetén a pontos okot vizsgáld, ne folytasd feltételezett sikerrel. A futás közben megszakadt image/Argo-előkészítéshez használható a `python3 lab.py images` és `python3 lab.py install-argo`; a bootstrapot ne használd általános resetként.

## Rövid futtatási út – kész kóddal

### 1. Chart és önálló Helm

```bash
python3 -m unittest discover -s tests -v
helm lint chart -f chart/values-staging.yaml
helm template api chart -n helm-lab -f chart/values-staging.yaml > .local/rendered.yaml
bash scripts/k.sh -n helm-lab apply --dry-run=server -f .local/rendered.yaml
bash scripts/h.sh upgrade --install api chart -n helm-lab \
  -f chart/values-staging.yaml --wait --timeout 90s
python3 lab.py probe helm-lab v1
bash scripts/h.sh history api -n helm-lab
```

Startból előbb a FELADAT.md 1. feladatát oldd meg. Az API- és guardrail-tesztek már az elején zöldek, a chart/Application tesztek a hiányzó megoldást jelzik. A teljes tesztsor csak mindkét célfájl elkészítése után lesz zöld.

### 2. Argo CD kézi szinkronizációval

A második célfájl elkészülte után:

```bash
# Csak ha a kiinduló Git-commithoz képest valóban van módosítás:
python3 lab.py publish "Complete chart and Applications"

bash scripts/k.sh apply -f argocd/applications.yaml
bash scripts/k.sh -n argocd get applications
python3 lab.py sync staging
python3 lab.py wait staging "$(git rev-parse HEAD)"
python3 lab.py probe staging v1
python3 lab.py sync production-like
python3 lab.py wait production-like "$(git rev-parse HEAD)"
python3 lab.py probe production-like v1
```

**Kész csomagnál**, ha a bootstrap már a megoldott fájlokat commitolta, a fenti `publish` lépést hagyd ki: nincs új változtatás. A `publish` nem gyárt üres commitot. A helyi fájlszerkesztés még nem jut el a Git-szerverhez; ehhez commit és push kell.

A `wait` konkrét commitot, Synced és Healthy státuszt vár, legfeljebb 180 másodpercig. A `probe` külön Service DNS-en végez HTTP-kérést, és ellenőrzi a válasz verzióját és környezeti üzenetét. Egyik ellenőrzés sem helyettesíti a másikat.

A hibás kiadás, a drift, a self-heal, a tartós javítás és a promotion részletes menete a csomag **OKTATOI-FORGATOKONYV.md** fájljában található. A teljes bemutató 100–115 perc, előkészített infrastruktúrával.

## Fontos fájlok

| Útvonal | Jelentés |
| --- | --- |
| `app.py`, `Dockerfile` | Egyetlen API, két image-be épített verzió. |
| `chart/values*.yaml` | Alapértékek és környezeti különbségek. |
| `chart/templates/workload.yaml` | Az első órai célfájl: Deployment és Service. |
| `argocd/applications.yaml` | A második célfájl: forrás–cél kapcsolatok. |
| `argocd/project.yaml` | Forrás-, namespace- és erőforrástípus-korlátok. |
| `Dockerfile.git`, `lab.py` | Helyi labor-infrastruktúra. |
| `tests/` | A kiinduló megoldás ellenőrizhető szerződése. |
| `scripts/k.sh`, `scripts/h.sh` | A labor saját klaszterére irányított kubectl és Helm. |
| `fazis/` | A teljes oktatói forgatókönyv sorrendben futtatható shellfázisai. |
| `.local/` | Futás közben keletkező állapot, kubeconfig, bare Git-repo, image-metaadatok. |
| `reports/` | Megfigyelési pillanatképek, Gitből kizárva. |

## Megfigyelés, UI és lezárás

```bash
python3 lab.py observe baseline
bash scripts/k.sh -n argocd get applications
bash scripts/k.sh -n staging get deployment,pods,service
```

Opcionális Argo CD UI egy külön terminálban:

```bash
bash scripts/k.sh -n argocd port-forward service/argocd-server 18080:443 --address=127.0.0.1
```

Nyisd meg a `https://localhost:18080` címet. A helyi önaláírt tanúsítvány figyelmeztetése várható. Felhasználó: `admin`; a kizárólag helyi, ideiglenes adminjelszó lekérése:

```bash
bash scripts/k.sh -n argocd get secret argocd-initial-admin-secret \
  -o jsonpath='{.data.password}' | base64 --decode
```

A jelszót ne add át agentnek és ne tedd jegyzőkönyvbe. A UI opcionális; a teljes demó CLI-ből is végigvihető. A `lab.py sync` egy Application operationt kér a Kubernetes API-n; nem az Argo CD CLI átnevezése. Az Argo CD saját CLI-je nincs megkövetelve ebben a csomagban.

Lezárás előtt állítsd le a port-forwardot Ctrl+C-vel. A kizárólag ehhez a laborhoz tartozó klaszter törlése:

```bash
python3 lab.py cleanup --confirm devops08
```

A forrás, Git-történet, riportok és Docker-image-ek megmaradnak. Új, tiszta bemutatóhoz készíts új munkamásolatot a start/complete csomagból, és abban futtasd az előkészítést. A régi `.local` mappát ne másold át.

## A helyi modell korlátai

A v1 és v2 tageket egyszer építjük, majd ugyanazokat az image-eket töltjük a kind node-ba. A promotion alatt **nincs új build**; a Podok `imageID` értéke bizonyítja az artifact azonosságát. A tagek nem válnak ettől általánosan megváltoztathatatlanná. Éles folyamatban digestet vagy registryben kikényszerített immutabilityt használunk. A labor `Never` pull policyje miatt a szándékosan hiányzó image tipikus hibája `ErrImageNeverPull`, nem feltétlenül ImagePullBackOff.

Az AppProjectet és Applicationöket itt az oktató bootstrappeli, nem egy szülő GitOps-alkalmazás kezeli. A chart a GitOps által fenntartott forrás; az Application policyjét az órán tudatosan, kézzel állítjuk. Külső PR-jóváhagyást és CI-buildszolgáltatást a labor nem futtat: a diff áttekintését és a lokális commit döntési pontját mutatjuk meg.
