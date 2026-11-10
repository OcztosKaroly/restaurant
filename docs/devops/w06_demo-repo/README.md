# 6. heti demó – kész állapot

Ez az órai feladat működő referenciaállapota. A `k8s/api.yaml` tartalmazza a ConfigMapet, Deploymentet, Service-t és belső kliens-Podot. **Telepítés után két kész, 1-es verziójú API-példányt várunk.** A 2-es image szándékosan előkészített hibakísérlet, nem az alapállapot.

A források és eszközök megegyeznek a start változatéval; a lényegi különbség a kész alkalmazásmanifest. A `FELADAT.md` itt is dokumentálja a megoldott követelményeket. Használható oktatói próbához vagy tartalék munkapéldányként. Ha a start saját klasztere még fut, ne indíts mellé azonos nevű újat: folytasd ugyanabban a munkapéldányban, vagy előbb zárd le azt szabályosan.

## Előfeltételek és célpont

Docker Linux-konténerekkel, Bash, Python 3.12, kubectl és kind szükséges. Az első node-image letöltése nagy; ezt és a buildeket óra előtt végezd el. A node-image a `scripts/cluster.sh` fájlban digesttel rögzített Kubernetes 1.34.11. A kubectl legyen az API-verzióval támogatott eltérésen belül; az ellenőrzött kliens és eszközverzió a csomag `ELLENORZES.md` fájljában szerepel.

- kind telepítési leírás: https://kind.sigs.k8s.io/docs/user/quick-start/
- kubectl telepítési leírás: https://kubernetes.io/docs/tasks/tools/
- A kind bináris helyét a `KIND_BIN` környezeti változóval is megadhatod. A ZIP nem tartalmaz eszközbinárist vagy letöltött image-et.

Minden alábbi parancsot **ennek a munkapéldánynak a gyökerében**, ugyanabban a terminálban futtass. Az alapértelmezett saját klaszter neve `devops06`. A start és a kész mappa két alternatív munkapéldány, nem egyszerre telepítendő két rendszer. Mindkettő külön `.local/kubeconfig` fájlt használ; a globális kubeconfigot nem módosítjuk.

```bash
export CLUSTER_NAME=devops06
export KIND_EXPERIMENTAL_PROVIDER=docker
docker info
kind version
kubectl version --client
bash scripts/cluster.sh
bash scripts/build-load.sh
```

Ha a kind nem a PATH-on van, a `kind version` helyett `"$KIND_BIN" version` futtatható. A cluster.sh új klasztert vár; létező nevet nem sajátít ki. Meglévő saját klaszterhez ugyanazt a munkapéldányt és annak kubeconfigját használd. Ne indítsd újra a cluster.sh-t pusztán azért, mert új terminált nyitottál.

## Mit tartalmaz a példa?

| Elem | Szerep |
| --- | --- |
| `app.py` | Kis HTTP API: verzió, Podnév, konfiguráció, probe-válaszok és tokenellenőrzés. |
| `http_probe.py` | Rövid belső/külső kliens, explicit elvárt HTTP-státusszal. |
| `Dockerfile` | Két helyi kiadás ugyanabból a forrásból; nem root futás. |
| `kind.yaml` | Egyetlen helyi node, loopback API-eléréssel. |
| `k8s/namespace.yaml` | A saját `k8s06` névtér. |
| `scripts/k.sh` | Rövid wrapper explicit kubeconfig/context/namespace választással. |
| `scripts/deploy.sh` | Helyi mintatitok, manifest alkalmazása, rollout-várakozás. |
| `scripts/observe.sh` | Objektumok, UID-k, célpontok, események és logok mentése. |

A `/` válasz 200, és `version`, `pod`, `message` mezőket ad. A `/livez` az élő HTTP-folyamatot jelzi. A `/readyz` indulás után három másodpercig, 2-es verziónál mindig, illetve `/tmp/not-ready` jelölő mellett 503. A `/private` a csatolt mintatoken nélkül 401, megfelelő tokennel 200.

A `k8s06:1` a jó kiadás. A `k8s06:2` szándékosan hibás readinessű változat a kiadáscsere megfigyeléséhez. A „kész állapot” az 1-es kiadást telepíti; a 2-es csak előkészített kísérleti image.

## Telepítés és első bizonyíték

A `k8s/api.yaml` megléte után:

```bash
bash scripts/deploy.sh
bash scripts/k.sh get deploy,rs,pods,svc -o wide
bash scripts/k.sh get endpointslices -l kubernetes.io/service-name=api -o yaml
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/
bash scripts/k.sh exec probe -- python /app/http_probe.py http://api:8080/private --expect 401
bash scripts/observe.sh baseline
```

Várd meg a célpontlista frissülését is: **két ready API-cím**, külön probe kliens, 200-as alapválasz és `version: "1"`. A kliens kilépési kódja csak az explicit elváráshoz való egyezést jelzi. A `body` JSON-mezőt is olvasd.

Az oktatói sorrend és a pontos hibakísérletek a csomag felső szintjén található `OKTATOI-FORGATOKONYV.md` fájlban vannak; a rövid agent-utasítások a `PROMPTOK.md` fájlban. A próba után állítsd vissza a forrás szerinti jó baseline-t.

## Megőrzés és lezárás

A `.local/api_token` csak szintetikus helyi hitelesítő adat, de nem megosztandó tartalom. A `.local/kubeconfig` hozzáférést ad a saját klaszterhez. Mindkettő kizárt a Gitből és a csomagból. Az observe nem kér le Secretet; a saját jelentéseket ettől függetlenül megosztás előtt olvasd át.

A kliens-Pod tíz óráig alszik; újabb alkalom előtt a saját `probe` Pod törlése és a manifest újbóli alkalmazása új klienst hoz létre. A helyi tagek újrabuildelése megváltoztathatja a tartalmat, ezért az óra alatt ne építs azonos tag alá új változatot észrevétlenül.

Lezáráskor előbb ellenőrizd a saját célt, majd az explicit nevű klasztert töröld:

```bash
bash scripts/k.sh get nodes
bash scripts/cleanup.sh --confirm devops06
```

A cleanup csak a megnevezett helyi `devops06` klaszterre készült. A források és reportok megmaradnak. Egyetlen node, kézi skálázás és Pod-pótlás nem bizonyít magas rendelkezésre állást vagy adatbázis-helyreállítást.
