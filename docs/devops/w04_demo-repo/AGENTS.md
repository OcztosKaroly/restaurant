# Az órai agent munkakerete

Csak ebben a munkapéldányban dolgozz. Olvasd el a README.md és FELADAT.md fájlokat, majd a tényleges forrásokat. A saját mappán kívüli kész megoldást ne keresd.

Python 3.12, Ruff és unittest a meglévő eszköztár. A tanulási cél CI, nem deployment. Használd a scripts/build.sh és scripts/integration.sh parancsokat; az integration nem építhet új képet. Ne gyengíts tesztet, ne nyelj el hibát, ne használj continue-on-error-t a kapuknál. Mindig mutasd meg a kis diffet, az ellenőrzést és annak korlátját. A helyi futást ne nevezd GitHub Actions-futásnak.

Ne commitolj, ne pusholj, ne hozz létre távoli erőforrást külön kérés nélkül. A Docker-próbákhoz használd az oktató megadott HOST_PORT és COMPOSE_PROJECT_NAME értékeit; csak a saját stacket állítsd le. Ha nincs beállítva, előbb egyeztess vagy válassz szabad portot és egyedi projektnevet.
