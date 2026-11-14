# A konfiguráló task szerződése

A `tasks/configure.yml` ebben a változatban már elkészült. Az alábbi szerződés alapján ellenőrizheted, hogyan írja le a kívánt fájlállapotot, és hogyan kapcsolja össze a fájlváltozást a handlerrel.

A fájl Ansible-tasklista, pontosan ezzel a viselkedéssel:

- Használd az `ansible.builtin.template` modult.
- Forrás: `service.json.j2` a meglévő `templates` könyvtárból.
- Cél: `/runtime/config/service.json`, kizárólag a labor konténerében.
- Jogosultság: idézett `"0644"`.
- Telepítés előtti ellenőrzés: `/usr/local/bin/python /workspace/app/server.py --validate %s`.
- A megváltozott task értesítse a meglévő `Reload service` handlert: `notify: Reload service`.
- Ne adj `changed_when: false` vagy hibát elnyomó beállítást. Ne helyettesítsd a sablont shell-írással.

A sablon három változóból dolgozik: `service_message`, `service_environment`, `service_log_level`. Ezek a `vars/desired.json` fájlban vannak. A JSON az Ansible számára is olvasható adatforrás. A sablon `to_json` szűrője gondoskodik az idézőjelek helyes kódolásáról.

A prepare létrehozza a konfiguráció könyvtárát, de nem ír alkalmazáskonfigurációt. Így az első check/diff megjósolhatja a fájl létrehozását; a /ready már 200, az /api/info kezdetben 503.

Ellenőrzés:

```bash
python3 lab.py ansible site.yml --syntax-check
python3 lab.py ansible site.yml --check --diff
```

A diff áttekintése után futtasd a normál alkalmazást, majd a `verify.yml` és a hostoldali `probe` ellenőrzést. Az első apply várhatóan két változást jelent: egy template taskot és egy reload handlert. A változatlan második futás `changed=0`, a reloadszámláló pedig nem nő.

A teljes kísérletsort a [fázisszkriptek](fazis/README.md) segítségével önállóan végigfuttathatod.
