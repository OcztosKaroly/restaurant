# A 9. heti órai agent munkakerete

Olvasd el a README.md és FELADAT.md fájlokat. Csak a megnyitott munkapéldányban dolgozz; ne keresd a szomszédos kész megoldást. Az első feladat kizárólag az infra/main.tf elkészítése. Az API-t, teszteket, lab.py-t, verziókat, lock fájlt és sablont ne írd át egy zöld eredmény érdekében.

Az infrastruktúrát a `python3 lab.py tofu ...` felületen keresztül vizsgáld. A wrapper a helyi lab célpontját rögzíti. Ne kerüld meg másik backenddel, állapottal, Docker-hosttal vagy workspace-szel. A `.local` tartalmazza az állapotot és a tervet; ezeket ne töröld, ne szerkeszd kézzel és ne másold másik munkapéldányba. Gépi kivonathoz célzott show/JSON nézetet használj, ne teljes state-et idézz.

Az első feladatnál fmt, validate és plan engedélyezett; apply, destroy, prepare és drift-remove-api az oktató lépése. Az agentnek adott későbbi kifejezett utasítás felülírhatja ezt a munkamegosztást. A mentett terv apply-ja nem kér új interaktív jóváhagyást.

Későbbi diagnózisnál először megfigyelés, utána hipotézis, majd a legkisebb indokolt javítás következzen. A változtatási kísérletek az infra/demo.auto.tfvars.json fájlt érintik. Címátnevezésnél az infra/main.tf, infra/outputs.tf és infra/moved.tf lehet érintett. Ne adj hozzá create_before_destroy beállítást a rögzített nevű konténerekhez; a névütközés nem megoldás a csere kockázatára.

Ne változtasd meg a teszteket, a portpublikálást vagy a hálózati határt a hibás próba elfedésére. A gateway /ready 200 válasza, az API belső healthcheckje és a felhasználói /api/info út külön bizonyíték. A Docker sockethez való hozzáférés nem felhős IAM-modell; ezt ne állítsd a megoldásról.
