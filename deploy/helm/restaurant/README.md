# Restaurant Helm chart

Ez a chart a Kubernetes alkalmazási erőforrásait és a `dev`, `test`, `prod`
környezeti értékeket foglalja közös sablonba. A runtime Secretet és a GHCR
pull Secretet nem a chart tárolja; ezeket a telepítési környezetnek kell
biztonságosan létrehoznia.

A test és prod release image-tagjeit, valamint a renderelt Kubernetes
`app.kubernetes.io/version` címkét a gyökérbeli `VERSION` alapján a
`start.ps1`, `start.sh` és a CI állítja be. Emiatt új release-nél nem kell a
`values.test.yaml` és `values.prod.yaml` fájlokat kézzel szinkronizálni.
Devben a lokális `dev` image-tag változatlan marad. A `Chart.yaml`
`appVersion` mezője chart-metaadatként fallback érték; a telepített release
verzióját a `VERSION` adja.

A `test` és `prod` values-fájlokban a frontend- és backend-image digestje is
rögzített. A chart digest esetén `repository@sha256:...` formátumot renderel,
így a mozgó image-tag nem az egyetlen kiadási azonosító. A `latest` tag
használatát a values-séma és a CI renderelési ellenőrzése kizárja.

Renderelési ellenőrzés:

```powershell
helm lint .\deploy\helm\restaurant
helm template restaurant .\deploy\helm\restaurant `
  --namespace restaurant-dev `
  --values .\deploy\helm\restaurant\values.dev.yaml
helm template restaurant .\deploy\helm\restaurant `
  --namespace restaurant-test `
  --values .\deploy\helm\restaurant\values.test.yaml
helm template restaurant .\deploy\helm\restaurant `
  --namespace restaurant-prod `
  --values .\deploy\helm\restaurant\values.prod.yaml
```

Az első szakasz után a gyökérszintű indítók ezt a chartot használják Helm
release-ként. A runtime Secretet és a GHCR pull Secretet az indító hozza létre
a release telepítése előtt.

A korábbi Kustomize-alapú telepítési útvonalat a Helm váltotta fel; az aktív
telepítési forrás kizárólag ez a chart.

A gyökérszintű indítók meglévő runtime Secretnél nem generálnak új MongoDB-
jelszót. Így a megőrzött PVC és a hitelesítés újraindítás után összhangban
marad.
