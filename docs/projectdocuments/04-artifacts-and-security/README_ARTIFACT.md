# Kiadási artifactok

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) értékelési
táblázatának alábbi területéhez kapcsolódik:

> **Artifactkezelés, biztonsági vizsgálat, SBOM és titokkezelés – 7 pont**

Ez a dokumentum az artifactkezelés és a közös release-azonosítás jelenlegi
megvalósítását írja le. A sérülékenységvizsgálat, az SBOM és a titokkezelés
részletes folyamata a [README_SECURITY.md](README_SECURITY.md) dokumentumban
található.

## Közös release

A frontend- és backend-image nem külön kiadási egység. A közös kiadás verzióját
a repository gyökerében lévő [VERSION](../../../VERSION) fájl tartalmazza.
A CI ebből képezi a Git tag, a GHCR image tag és a GitHub Release azonosítóját:

```text
VERSION: v1.0.1
Git tag: v1.0.1
GitHub Release: RestaurantHub v1.0.1
```

A `v<major>.<minor>.<patch>` értéket main kiadás előtt kézzel kell növelni.
A CI a kiadás előtt ellenőrzi a SemVer-formátumot, majd elutasítja a futást, ha
a hozzá tartozó Git tag már létezik. Így ugyanazt a verziót nem lehet véletlenül
újra kiadni.

```text
RestaurantHub v1.0.1
```

A release verziója olvasható és stabil, a pontos provenance azonban továbbra
is megmarad a manifestben: abban szerepel a teljes forráscommit, a workflow
futási azonosítója, a GHCR image-ek digestjei és a biztonsági bizonyíték.

Egy release két külön artifactot tartalmaz:

- a frontend production image-et;
- a backend image-et.

A két image-et a `release-manifest.json` kapcsolja össze. A manifest rögzíti
a forrás repositoryt és commitot, a workflow-futást, a két image-hivatkozást,
az image-azonosítókat, a mentett image-archívumok SHA-256 értékeit és a
security-ellenőrzés kezdeti állapotát.

## Candidate artifact előállítása

A [CI workflow](../../../.github/workflows/ci.yml) a meglévő backend-, frontend-
és rendszertesztek sikeres lefutása után indítja a `release-candidates` jobot.
Ez a job:

1. ugyanabból a checkoutból elkészíti a frontend- és backend-image-et;
2. mindkét image-et `docker save` segítségével menti;
3. rögzíti a helyi image-azonosítókat és az archívumok SHA-256 értékeit;
4. elkészíti a közös `release-manifest.json` fájlt;
5. ellenőrzi az archívumok ellenőrzőösszegét;
6. a csomagot egyetlen GitHub Actions-artifactként tölti fel.

A workflow a candidate előállítása után nem építi újra az image-eket. A
következő security-lépésnek ezt a megőrzött candidate artifactot kell
letöltenie és vizsgálnia.

A publikálás után a workflow a GHCR-ből a konkrét registry-digest alapján
visszatölti az image-eket, és az ellenőrzött release bizonyítékait már ebből a
publikált tartalomból készíti. Ez nem új build: a candidate image változatlan
marad, csak a registry által kiosztott digestelt tartalmat ellenőrizzük.

A release frontend-image a [client/Dockerfile](../../../client/Dockerfile),
a backend-image pedig a
[server/Dockerfile.production](../../../server/Dockerfile.production) alapján
készül. A fejlesztői Compose-folyamat ettől függetlenül a fejlesztői
Dockerfile-okat használja.

## Az artifact tartalma

```text
release-artifacts/
├── backend-image.tar
├── backend-image.tar.sha256
├── backend-image-id.txt
├── frontend-image.tar
├── frontend-image.tar.sha256
├── frontend-image-id.txt
└── release-manifest.json
```

Az image-archívum SHA-256 értéke az átadott fájl sértetlenségét ellenőrzi.
Ez nem azonos a későbbi registry manifest digestjével, és önmagában nem
bizonyítja az artifact megbízhatóságát.

## GHCR-stratégia

A projekt iránya a privát GHCR. A kiadási útvonal csak a `main` ágra történő
push után publikál. A `publish-release` job csak a candidate
ellenőrzőösszegének validálása és sikeres security kapu után publikálja a
candidate image-eket. Új image-build nem történik: ugyanazokat a letöltött
image-archívumokat tölti be és tageli GHCR-re. A dev-es teljes release-lánc
egyszeri tesztelési célból futott le; a normál dev/PR CI nem publikál release-t.

A publikált image-ek csak a közös release-azonosítást tartalmazó, változatlan
release taget kapják. A manifest a frontend- és backend-registry digestet is
rögzíti; a mozgó `latest` tag nem része ennek a kiadási útvonalnak.

A privát image-ekhez a telepítő vagy üzemeltető környezetnek GitHub Container
Registry-olvasási jogosultságot kell kapnia. Ettől függetlenül valódi titok,
személyes adat és nem nyilvános konfiguráció nem kerülhet sem az image-be, sem
a hozzá tartozó naplóba vagy artifactba.

## Tartós release és megőrzés

A candidate release Actions-artifact megőrzési ideje 14 nap. Ez ideiglenes
CI-átadási csomag, nem a tartós kiadás.

Sikeres `main` futás után a workflow GitHub Release-t is létrehoz vagy frissít.
Ennek assetjei:

- a publikált release-manifest;
- a sanitizált security-kapu eredménye;
- a frontend- és backend-CycloneDX SBOM;
- az ezekhez tartozó `SHA256SUMS`.

A tisztított Trivy scan-jelentések és a publikálás utáni digest-metaadatok
külön, 14 napos GitHub Actions-artifactként maradnak meg. A nyers
`.raw.json` munkafájlok nem részei a feltöltési útvonalnak. A tartós Release
assetek mérete ezért kicsi marad, miközben a kiadási döntéshez szükséges SBOM
és gate-eredmény visszakereshető.

A nyers image-tarokat nem másoljuk be a GitHub Release-be, mert az image-ek
tartós példánya a GHCR-ben található. A GitHub Release és a GHCR image-ek
törlésig megmaradnak, kivéve ha a GitHubon külön törlés vagy cleanup policy
érvényesül.

A GHCR package alapértelmezés szerint privát marad. A GitHub package settings
felületén csak akkor kell láthatóságot módosítani, ha később publikus
fogyasztást szeretnénk. A workflow a package-láthatóságot nem módosítja.

## Kapcsolódó tananyag

- [4. gyakorlat – Continuous Integration](../../devops/w04_demo-repo/04-continuous-integration.md)
- [5. gyakorlat – DevSecOps](../../devops/w05_demo-repo/05-devsecops.md)
- [7. gyakorlat – Kubernetes kiadáskezelés](../../devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)
