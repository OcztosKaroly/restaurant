# 10. heti Ansible-demó – Kész megoldás

A `tasks/configure.yml` készen van, ezért ez a változat önállóan, megoldási lépés nélkül futtatható. A bemenetek az eredeti v1 értékek; a kísérleteket sorrendben végezheted el.

## Mit mutat meg a rendszer?

```text
Böngésző / hostoldali probe
        |
127.0.0.1:18010 → Docker-konténer :8080
        |
Python HTTP-folyamat, PID 1
  /ready     → a folyamat elérhető
  /api/info  → az AKTÍV konfiguráció
        ^
      SIGHUP ← Ansible-handler
        ^
/runtime/config/service.json ← template + validate
        ^
/workspace: a saját forrásmappa, csak olvasható mount
```

Az Ansible az elkülönített konténerben, `connection=local` kapcsolattal dolgozik. A kezelt fájl külön Docker-volume-ban, a `/runtime` alatt van. A Python-folyamat induláskor vagy SIGHUP jelre olvassa be. A lemezen lévő új tartalom önmagában nem módosítja a memóriában aktív beállítást.

Ez valódi Ansible-végrehajtás, valódi sablonrendereléssel, validálással és handlerrel. A kis HTTP-szolgáltatás gyakorlóprogram, nem termelési webszerver. A konténerben nincs systemd: a reloadot a handler közvetlenül a saját PID 1 folyamatának jelzi. A Docker-keret az előkészítésért, az Ansible a szolgáltatáskonfigurációért felel.

## Előfeltételek és előkészítés

- Linux, macOS vagy WSL2; Python 3.10+ a helperhez.
- Docker CLI és működő Docker daemon Linux-konténerekkel, helyi Unix socketen.
- Internet az első image-építéshez.
- Szabad 18010 TCP-port; első prepare-nél `--port 18011` választhat másikat.
- Kb. 1 GB lemez és 1 GB szabad memória kényelmes tartalék. A konténer korlátja 512 MB.

Nem kell hostoldali Ansible, OpenTofu, SSH-kulcs, cloud account vagy külön Python-csomagtelepítés. Az image rögzített Python-base-digestből épül, Ansible-core 2.21.4-et telepít. A pip tranzitív függőségei nincsenek teljes hash-lockkal rögzítve; az első sikeres build után a konténer helyben fut. A teljes próbát Linux amd64-en ellenőriztük, más platformra ez nem futásteszt-garancia.

Egy tiszta munkamásolatban:

```bash
python3 -m unittest discover -s tests -v
python3 lab.py prepare
python3 lab.py inventory
python3 lab.py request /ready
python3 lab.py request /api/info
```

Az első prepare image-et épít, saját konténert és runtime-volume-ot hoz létre. A konfiguráció könyvtárát előkészíti, de **nem alkalmaz Ansible-konfigurációt**. Kezdetben `/ready` = 200, `/api/info` = 503; utóbbi helperparancs 1-es kóddal lép ki. Ez a várt startállapot, nem indítási hiba.

A prepare ismétlése meglévő futó konténernél nem alkalmaz konfigurációt és nem indít reloadot. Ha ugyanott új `--port` értéket adsz meg, a korábban rögzített port marad. Új porthoz külön tiszta munkapéldány kell. A leállított konténer indítása viszont új folyamatindulás, ezért annak reloadszámlálója újraindulhat.

## Az első konfigurálás

A konfiguráló task ebben a változatban már készen van. A [FELADAT.md](FELADAT.md) összefoglalja a megoldás szerződését és az ellenőrizendő tulajdonságokat.

```bash
python3 lab.py ansible site.yml --syntax-check
python3 lab.py ansible site.yml --check --diff
```

Olvasd el a tervezett fájltartalmat. A check nem telepíti a fájlt; a handler command taskja ebben a szimulációban kimaradhat. A check a modulok előrejelzése, nem lefuttatott reload és nem mentett végrehajtási terv.

A diff átnézése után:

```bash
python3 lab.py ansible site.yml
python3 lab.py ansible verify.yml
python3 lab.py probe
python3 lab.py ansible site.yml
python3 lab.py inspect
```

Elvárt első eredmény: `Ansible v1`, `staging`, `INFO`, `reloads: 1`. Az első apply két changed taskot mutat: a template és a handler. A második apply `changed=0`, a reloadszámláló továbbra is 1. A handler jelzése után rövid idő telhet el a betöltésig; a verify.yml korlátozott ideig újrapróbálkozik.

A `verify.yml` a konténeren belül vizsgálja a HTTP-választ. A `probe` a host loopback portján keresztül, proxybeállítás nélkül kérdez. Mindkettő a kívánt üzenetet, környezetet és logszintet ellenőrzi. A HTTP 200 önmagában kevés.

## Fájlok és felelősségek

| Hely | Szerep |
| --- | --- |
| `tasks/configure.yml` | A kész megoldás: template, validate és notify. |
| `site.yml` | Hostcélzás, változófájl, taskimport és kész reload-handler. |
| `verify.yml` | Aktív állapot HTTP-ellenőrzése és assert. |
| `vars/desired.json` | A verziózható kívánt értékek; az Ansible is beolvassa. |
| `templates/service.json.j2` | A célkonfiguráció sablonja; JSON-escaping szűrőkkel. |
| `inventory.ini`, `ansible.cfg` | A konténerbeli helyi végrehajtás beállításai. |
| `app/server.py` | A meglévő alkalmazás és a konfigurációellenőrző. |
| `lab.py` | Előkészítés, célpontellenőrzés és a gyakorlat kísérletei. |
| `.local/settings.json` | Az adott munkapéldány Docker-célja és laborazonosítója. |
| Docker-volume: `/runtime` | A kezelt konfiguráció és a kísérleti append fájl. |

**A playbookokat a lab.py felületén futtasd, ne natívan a hoston.** A `local` kapcsolat mindig azt a környezetet jelenti, amelyben az Ansible-t elindítottad. A konténer forrásmountja csak olvasható; a hostoldali szerkesztések ettől még azonnal láthatók benne. A forrásmappát működő labor közben ne nevezd át és ne helyezd át.

A helper ellenőrzi a munkapéldány útvonalát, a Docker daemon azonosítóját és a saját objektumok tulajdonoscímkéjét. Ezek a véletlen célkeverés ellen védenek, nem rosszindulatú kóddal szembeni sandboxot alkotnak. A konténer nem kap host Docker socketet vagy privileged módot.

## A fő kísérletek

A teljes, önállóan futtatható sorrendet a [fázisszkriptek leírása](fazis/README.md) tartalmazza. Az alábbi rövid példák az egyes műveletek szerepét mutatják:

```bash
# Csak a forrásváltozó módosul, a folyamat még nem.
python3 lab.py set --message 'Ansible v2'

# Kizárólag a runtime-fájlt módosítja, a forrást nem.
python3 lab.py drift --message 'Kezi elteres'

# Olvasó összehasonlítás: forrás, lemez, aktív válasz, napló.
python3 lab.py diagnose
```

A szándékos notify-hibát a `inject-missing-notify`, a kizárólag emiatt módosított forrás visszaállítását a `restore-notify` parancs segíti. A visszaállítás megáll, ha közben más forrásszerkesztés is történt; ekkor diff alapján kézzel/agenttel kell javítani. A forrás javítása nem jelent automatikus újratöltést, ha a fájl már egyezik. A `reload` külön, kifejezett helyreállítási művelet, utána mindig ellenőrizz.

Az `append-demo` egy elkülönített, szándékosan hibás taskot futtat a `/runtime/append.log` fájlon. Minden alkalommal hozzáfűz, miközben `changed_when: false` miatt nem jelent változást. A tényleges sorszámot is kiírja. Az alkalmazás konfigurációját ez nem érinti.

## Takarítás és újrakezdés

A 09. fázis után, a takarítás előtt megoldhatod a rövid [+1 pontos
feladatot](PLUSZPONT.md). A hozzá tartozó ellenőrző szkript a megoldás tesztje
után visszaállítja a működő állapotot.

A cleanup törli a saját konténert és a saját runtime-volume-ot, tehát a kezelt konfiguráció és append fájl is elveszik. Előbb nézd meg az `inspect` kimenetét:

```bash
python3 lab.py inspect
python3 lab.py cleanup
```

A forrás és a `.local` beállítás megmarad. Az image buildcache és a labor eszközimage-e is megmarad a következő előkészítés gyorsítására. Nem történik globális Docker-takarítás. A cleanup ismételhető, ha a konténer/volume már hiányzik.

Teljes újrakezdéshez a ZIP-ből készíts új munkamappát az eredeti v1 bemenetekkel. A `.local` állapotot ne másold át. A prepare meglévő forrást nem állít vissza v1-re: a korábbi v3 vagy szándékosan hibás beállítás egy új runtime-ra is érvényesülne a következő apply során.
