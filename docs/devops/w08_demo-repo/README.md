# 9. heti IaC-demó – Hallgatói útmutató

A működő API, a tesztek, az előkészítő eszközök és a bemenetek készen vannak. A feladatod az `infra/main.tf` elkészítése a `FELADAT.md` alapján. A `prepare` már a deklaráció elkészítése előtt is sikeres lehet, a `validate` azonban addig hivatkozási hibát jelezhet.

## A rendszer

```text
kliens a saját gépen
  http://127.0.0.1:18090/api/info
           |
        gateway (Nginx)
        /ready: saját állapot
        edge hálózat + belső app hálózat
           |
        api:8080 (Python)
        csak belső app hálózat, hostport nélkül
           |
        /data → Docker volume → visits.json
```

Az OpenTofu a két hálózatot, a kötetet és a két konténert kezeli a Docker API-n keresztül. A `terraform_data.intent` egy külön, beépített adatobjektum: megmutatja a helyben frissítés és a konténercsere különbségét. A state helyi fájlban van, nem a Dockerben és nem a szolgáltatás adatkötetében.

A gateway elérési portja csak loopbacken publikált. Az API nincs hostportra kötve, és az app hálózat internal. Ez helyi hálózati elkülönítés, **nem felhős IAM, többzónás működés vagy termelési biztonsági konfiguráció**. A Docker-admin továbbra is hozzáférhet a konténerekhez. A kis számláló a kötet életciklusát szemlélteti, nem adatbázis-tranzakciós garanciát nyújt.

## Előfeltételek

- Linux, WSL2 vagy macOS, Python 3.8+, működő Docker Engine/Docker Desktop **Linux konténerekkel** és `docker` CLI-vel.
- A Docker daemon helyi Unix socketen érhető el; a bootstrap ellenőrzi és rögzíti a célját. Távoli TCP/SSH Docker-host nem támogatott ebben a laborban.
- Kb. 1 GB szabad memória és 1 GB lemez kényelmes tartalék az eszközöknek/image-eknek; a két konténer memóriakorlátja összesen 192 MB. Nincs kind, Kubernetes, cloud account vagy fizetős szolgáltatás.
- Internet az első eszköz-, provider- és image-letöltéshez. Az előkészített labor további futása helyben történik.
- Szabad `127.0.0.1:18090` TCP-port. Másik port választható az első prepare során.
- A `jq` opcionális a közvetlen JSON-szűréshez. A probe és a többi helper nem igényli.

Ellenőrzött verziók: **OpenTofu 1.12.6**, **kreuzwerker/docker 4.6.0**. A provider verziója és kiadási hash-ei az `infra/.terraform.lock.hcl` fájlban vannak. Az image-ek többarchitektúrás digestje a `lab.py` elején rögzített. Az előkészítés a megfelelő helyi image ID-t adja át a providernek; az `apply` nem épít és nem tol fel image-et.

A tényleges teljes futás Linux amd64-en lett ellenőrizve. A telepítő Linux/macOS amd64/arm64 csomagot választ, a provider lock ezekhez is tartalmaz kiadási ellenőrző összegeket; ez nem jelent külön macOS/arm64 futástesztet.

## Előkészítés

Ezt a mappát **önálló munkakönyvtárként** használd, korábbi `.local`, `.tools`, `.git` és cache tartalom nélkül. Egy aktív labor könyvtárát ne nevezd át: a helyi beállítás a munkapéldány elérési útját is ellenőrzi.

A választott munkapéldány gyökerében:

```bash
python3 scripts/install-tools.py
python3 -m unittest discover -s tests -v
python3 lab.py prepare
```

Más port első előkészítéshez:

```bash
python3 lab.py prepare --port 18091
```

A telepítő csak a helyi `.tools/tofu` fájlt írja, a letöltött kiadási SHA-256 alapján ellenőriz. Nem telepít globális programot. A prepare letölti a két image-et, kiválasztja a Docker daemont, laborazonosítót hoz létre, és `init -lockfile=readonly` parancsot futtat. **Nem alkalmaz infrastruktúrát.**

A `.local/settings.json` az előkészített célpontot tartalmazza. A `lab.py` CLI-változóként rögzíti a technikai célparamétereket; ezek a tfvars fájloknál magasabb precedenciájúak. A gyakorlat során módosított bemenetek a verziózható `infra/demo.auto.tfvars.json` fájlban vannak. Másik porthoz külön tiszta munkapéldányt készíts, az aktív állapotot ne módosítsd kézzel.

A prepare ismétlése ugyanabban a munkapéldányban megtartja az azonosítót és erőforrásokat, és újra inicializál. Meglévő beállítás mellett az új `--port` nem módosítja a korábban rögzített portot. Ha a legelső előkészítés részben meghiúsul, a kiírt hibát javítsd, majd ugyanott ismételd. Az állapotot tartalmazó `.local` törlése nem helyreállítás.

## Helyek és felelősségek

| Fájl vagy könyvtár | Szerep |
| --- | --- |
| `infra/main.tf` | Az öt Docker-erőforrás deklarációja; a feladat megoldásfájlja. |
| `infra/versions.tf` | Eszköz/provider-verzió, provider és helyi backend. |
| `infra/variables.tf` | Technikai és demonstrációs bemenetek. |
| `infra/demo.auto.tfvars.json` | Message, owner és upstream_port; ezeken végzünk kis változtatásokat. |
| `infra/intent.tf` | Beépített adatobjektum a helyben módosítás bemutatásához. |
| `infra/outputs.tf` | URL, konténerazonosítók, kötetnév és az intent kimenete. |
| `templates/default.conf.tftpl` | Nginx-konfiguráció, futás közbeni Docker DNS-feloldással. |
| `app/server.py` | A meglévő, tesztelt API. |
| `.local/terraform.tfstate` | Kezelt erőforrások nyilvántartása; futáskor keletkezik. |
| `.local/*.tfplan` | Mentett változtatási tervek; nem forrásfájlok. |
| `.local/terraform/` | Provider- és backend-munkakönyvtár. |
| `.tools/` | Helyi OpenTofu bináris. |

A `python3 lab.py tofu ...` ugyanazt az OpenTofu parancsot futtatja, amelyet utána megadsz, az `infra` munkakönyvtárból. Emiatt a terv útvonala `../.local/valami.tfplan`. A wrapper ellenőrzi a Docker daemon azonosítóját, a state tulajdonoscímkéit és alkalmazás előtt a mentett terv célparamétereit. Apply csak a saját `.local` alatti mentett tervvel használható. A keret véletlen célkeverést előz meg; nem ellenséges kóddal szembeni biztonsági sandbox.

## A kész infrastruktúra első futtatása

Előbb készítsd el a `FELADAT.md` szerinti `infra/main.tf` fájlt.

```bash
python3 lab.py tofu fmt -check
python3 lab.py tofu validate
python3 lab.py tofu plan -out=../.local/initial.tfplan
python3 lab.py tofu show ../.local/initial.tfplan
```

Az első terv 6 létrehozást mutasson. A terv felülvizsgálata után:

```bash
python3 lab.py tofu apply ../.local/initial.tfplan
python3 lab.py probe --visits 0
python3 lab.py tofu plan -detailed-exitcode
```

Elvárt eredmény: működő HTTP, `IaC v1`, `staging`, nulla látogatás és eltérés nélküli plan, 0-s kilépési kóddal. A `-detailed-exitcode` mellett a 2-es eredmény tervezett eltérés, az 1-es hiba. A mentett terv apply-ja nem kér új interaktív igenlő választ; ezért a show és az érdemi döntés megelőzi.

## Megfigyelés és kis változtatások

```bash
python3 lab.py inspect
python3 lab.py request /ready
python3 lab.py request /api/info
python3 lab.py request /api/visits --post
python3 lab.py request /api/visits
python3 lab.py tofu state list
```

A GET nem növeli a számlálót, csak a POST. Az instance a valódi API-konténer hostname-je; csere után változik. A számláló a kötetben marad. A helper `set` kizárólag a demonstrációs JSON-fájlt módosítja, infrastruktúrát nem:

```bash
python3 lab.py set --owner csapat09
python3 lab.py set --message 'IaC v2'
```

A két módosítást **külön plan/apply/próba lépésben** végezd el. Ha egyszerre írod át mindkettőt, összekevered a helyben frissítés és a konténercsere megfigyelését.

A hibakereséshez `python3 lab.py diagnose` mutatja a gateway egészségét, a kliensútvonalat, az API belső health-válaszát, a tényleges proxykonfigurációt és a gateway utolsó naplósorait. Olvasó műveleteket végez; önmagában nem javít.

## Takarítás és újrakezdés

Még az eredeti munkapéldányban, a state megőrzésével:

```bash
python3 lab.py tofu plan -destroy -out=../.local/destroy.tfplan
python3 lab.py tofu show ../.local/destroy.tfplan
```

Ez a terv **a látogatásszámláló kötetét és adatát is törli**. Az érintett labornevek ellenőrzése után:

```bash
python3 lab.py tofu apply ../.local/destroy.tfplan
python3 lab.py tofu state list
```

Az állapotlistában nem marad erőforrás. Az image-ek és a letöltött eszköz megmaradnak, más Docker-erőforrást nem takarítunk globálisan. Nincs `docker system prune` és nincs kézi state-törlés.

Új futáshoz a sikeres destroy után készíthetsz új, tiszta munkapéldányt. A sorszámozott `fazis/09-takaritas.sh` kizárólag az üres state ellenőrzése után visszaállítja a gyakorlat ismert forrásmódosításait, így ugyanaz a munkapéldány is újrafuttatható. Az aktív state-et ne másold másik munkapéldányba. Ha egy saját kísérletben módosítottad a HCL-címet, a meglévő state és a hozzá tartozó munkapéldány maradjon együtt a takarításig.

## A labor határai

A labor a plan, a state, az API és a tapasztalt működés különbségét tényleges futással mutatja be. A cloud költség, a régiók és zónák, a felhős IAM, a távoli backend és a titkosítás kapcsolódó témák, de ezeket a labor nem emulálja Docker-beállításokkal.
