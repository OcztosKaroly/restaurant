# Security és SBOM

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) értékelési
táblázatának alábbi területéhez kapcsolódik:

> **Artifactkezelés, biztonsági vizsgálat, SBOM és titokkezelés – 7 pont**

A security-folyamat a [README_ARTIFACT.md](README_ARTIFACT.md) által leírt
közös release candidate artifactot használja. A security job nem építi újra a
frontend- vagy backend-image-et.

## Futtatási stratégia

Két külön vizsgálati szint van:

1. A `security-source` job minden támogatott CI-futásban a repository forrását
   és függőségi leíróit vizsgálja. Ez a dev ágon és pull requestben is
   visszajelzést ad. A `docs/archiv`, `docs/chats` és `docs/devops`
   könyvtárak nem részei a futó alkalmazásnak vagy a függőségi bemenetnek.
   Ezek ezért a reprodukálható futásidő és a vizsgálati hatókör egyértelműsége
   érdekében kimaradnak ebből a vizsgálatból.
2. A `security-release` job csak a `main` kiadási ágon fut. Letölti a közös
   candidate artifactot, majd ugyanabból a mentett image-archívumból készít
   sérülékenységi jelentést és SBOM-ot. A dev-es teljes release-lánc egyszeri
   tesztelési futás volt, nem a normál fejlesztési folyamat része.

A sikeres `security-release` jobot a `publish-release` job követi, amely a
változatlan candidate image-eket GHCR-be publikálja, és a registry digesteket
visszaírja a közös release-manifestbe.

## Eszköz és policy

A workflow a Trivy `0.76.2` kiadásának ellenőrzött, digesttel rögzített
konténerét használja. A vizsgálatok eredménye JSON, az image-leltárak pedig
CycloneDX formátumú SBOM-ok.

A jelenlegi döntési kapu:

- HIGH és CRITICAL sérülékenység blokkol;
- minden titoklelet blokkol;
- a scanner hibája vagy hiányos jelentése nem számít sikeres, találatmentes
  vizsgálatnak;
- a jelentések nem tartalmazhatják a titok tényleges értékét.

A policyt a [security-gate.mjs](../../../scripts/security-gate.mjs) hajtja
végre. A kapu külön JSON-eredményt ír ki, amely csak a lelet típusát,
azonosítóját és súlyosságát tartalmazza.

## Megőrzött bizonyíték

Forrásvizsgálatkor a workflow a következőket őrzi:

- Trivy forrás- és függőségi jelentés;
- security-kapu eredménye;
- commit-, futás- és scanner-metaadat.

`main` release-vizsgálatkor ehhez hozzáadódik:

- frontend image sérülékenységi jelentése;
- backend image sérülékenységi jelentése;
- frontend CycloneDX SBOM;
- backend CycloneDX SBOM;
- a közös release-manifestre hivatkozó metaadat;
- release security-kapu eredménye.

Ezek külön GitHub Actions-artifactokként, jelenleg 14 napos megőrzéssel
kerülnek tárolásra. Sikeres `main` futáskor a sanitizált gate-eredmény, a
frontend- és backend-SBOM, valamint a publikált manifest tartós GitHub Release
assetként is megjelenik. A nyers Trivy-jelentések nem kerülnek nyilvános
release assetként publikálásra.

## Jelenlegi validálási állapot

A workflow-szintű forrásvizsgálat helyi reprodukciója sikeres lett, és a
security-kapu nem talált blokkoló leletet. A production Dockerfile-okból frissen
épített frontend- és backend-image-ek vizsgálata szintén sikeres lett; a
release-kapu `pass` állapotú, és mindkét image-hez CycloneDX SBOM készült.
Korábbi blokkoló leletek a runtime image-ek célzott karcsúsításával és a
production dependency-k elkülönítésével megszűntek.

## Korlátok és következő lépések

Ez a blokk nem oldja meg még:

- a valódi titkok platformszintű tárolását;
- a GHCR-ből történő privát image-letöltéshez szükséges deploy-oldali
  olvasási jogosultság beállítását;
- a branch protection vagy ruleset kötelező státuszellenőrzését;
- a digitális aláírást;
- a dokumentált security-kivételek kezelését.

Ezekhez a security futás tényleges GitHub Actions-bizonyítékait és a szükséges
manuális GitHub-beállításokat is hozzá kell majd kapcsolni.

## Kapcsolódó tananyag

- [5. gyakorlat – DevSecOps](../../devops/w05_demo-repo/05-devsecops.md)
- [4. gyakorlat – Continuous Integration](../../devops/w04_demo-repo/04-continuous-integration.md)
- [7. gyakorlat – Kubernetes kiadáskezelés](../../devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)
