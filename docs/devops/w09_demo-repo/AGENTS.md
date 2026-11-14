# Agenthasználat a kész laborban

Olvasd el a `README.md` és `FELADAT.md` fájlokat. A `tasks/configure.yml` ebben a változatban már készen van; először elemezd a működését, és csak kifejezett kérésre módosíts forrást. Ne módosítsd az alkalmazást, a `lab.py` keretet, a Dockerfile-t, a teszteket vagy a verifikációt az elvárások megkerülésére.

Az Ansible-parancsokat a `python3 lab.py ansible ...` felületen futtasd: ez a kijelölt konténerben dolgozik. A playbookokat ne futtasd natívan a hoston, mert `connection=local` szerepel bennük. Normál apply, reload, drift és cleanup csak a felhasználó kifejezett kérése után következzen.

A kísérletek során a vars/desired.json és a konfiguráló task módosulhat. Ne rejts el változást changed_when: false segítségével. Hiba esetén először a kívánt értéket, a lemezt és az aktív HTTP-választ hasonlítsd össze. A zöld recap nem működési bizonyíték.

A `.local` célbeállításokat ne szerkeszd és ne másold másik munkapéldányba. Ne használj globális Docker prune parancsot, hostrendszer-módosítást vagy host Docker socketet a konténerben. Módosítás előtt mutasd meg a tervezett kis diffet, utána pedig a megfelelő ellenőrzés eredményét.
