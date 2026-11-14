# Az órai agent munkakerete

Csak a megnyitott munkapéldányban dolgozz. Olvasd el a README.md, FELADAT.md és a tényleges forrásfájlok tartalmát. Ne keresd a szomszédos kész megoldást, és ne olvasd a `.local` titok- vagy kubeconfigfájljait.

A cél a Kubernetes működési modelljének bizonyítása. A start-feladat kizárólag `k8s/api.yaml` létrehozása. A Python-programot, a kliens elvárásait és a szándékos 2-es kiadást őrizd meg. Ne kapcsold ki a probe-okat vagy a jogosultsági korlátokat egy zöld eredmény kedvéért.

Klaszterhez csak `bash scripts/k.sh` segítségével férj hozzá; ne írj felül kubeconfig/context/namespace kapcsolót. Előbb olvasó diagnózis, utána bizonyítékkal indokolt kis javítás. A klaszterlétrehozás és -törlés az oktató lépése; ne végezd el önállóan. Csak helyi image-eket használj. Ne pusholj, ne commitolj és ne hozz létre távoli erőforrást külön kérés nélkül.

A HTTP-kliens `--expect unavailable` esetén a várt szállítási hibára 0-val tér vissza; ez nem működő szolgáltatás. Mindig olvasd a `status`, `expected` és `body` mezőket. Kérdéses következtetésnél nevezd meg az ellenőrzés korlátját.
