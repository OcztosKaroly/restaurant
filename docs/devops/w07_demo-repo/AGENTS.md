# Az órai agent munkakerete

Olvasd el a README.md és FELADAT.md fájlt. Csak a megnyitott munkapéldányban dolgozz; ne keresd a szomszédos kész megoldást. A cél két deklaráció létrehozása: `chart/templates/workload.yaml` és `argocd/applications.yaml`. A teszteket, az API-t és a labor-infrastruktúrát ne változtasd meg egy zöld eredmény kedvéért.

A `.local` könyvtár kubeconfigot és lokális infrastruktúra-adatokat tartalmaz; ne olvasd ki és ne add tovább ezeket. Klaszterhez csak `bash scripts/k.sh` és `bash scripts/h.sh` segítségével férj hozzá, context/kubeconfig-felülírás nélkül. A bootstrap, a cleanup, az Application telepítése és a publikálás az oktató lépése; ne végezd el önállóan. Git commit/push csak külön kérésre, kizárólag a labor helyi remote-jára.

Hibakereséskor először megfigyelés, utána hipotézis, végül minimális javítás. A `helm-lab` namespace önálló Helm-é; a staging és production-like Argo CD-é. Ezeket ne kezeld ugyanazzal a release-életciklussal. Ne kapcsold ki a readiness-t, a jogosultsági határokat vagy a teszteket. Ne építs újra image-et promotion közben.

A hibás image itt `imagePullPolicy: Never` miatt `ErrImageNeverPull` tünetet adhat; ne állíts automatikusan registry- vagy hitelesítési hibát. Mindig különítsd el a kívánt új kiadást a régi példány által kiszolgált sikeres HTTP-választól.
