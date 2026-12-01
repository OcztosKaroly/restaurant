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

### A kihagyott könyvtárak indoklása és korlátja

- A [`docs/archiv`](../../archiv/README.md) korábbi tantárgyhoz készült
  projektleírásokat és promptnaplókat őriz, nem az aktuális alkalmazás
  forrása vagy függősége.
- A `docs/chats` fejlesztési beszélgetések exportjait és egy helyi
  exportfeldolgozó segédszkriptet tartalmaz, nem az alkalmazás build- vagy
  futtatási bemenete.
- A [`docs/devops`](../../devops/README.md) tananyagokat és önálló
  demonstrációs munkapéldányokat tartalmaz. Ezek a projekt döntéseihez
  szolgálnak háttérként, de nem a restaurant alkalmazás függőségei.

A frontend és backend Docker build contextje a saját könyvtáruk; az Angular
build és a backend production Dockerfile sem használja ezeket a gyökér alatti
dokumentációs könyvtárakat. Ezért az alkalmazás forrás- és függőségi
vizsgálatából történő kihagyásuk indokolt, és nem az alkalmazás komponenseit
zárja ki.

Az alkalmazás-vizsgálat `--skip-dirs` beállítása kizárja ezeket a könyvtárakat
a sérülékenység-, függőségi- és alkalmazási secret-gate hatóköréből. Ez
szándékos: a tananyagok, archívumok és beszélgetés-exportok nem kerülnek az
alkalmazás artifact- vagy image-folyamatába, és nem számítanak az alkalmazás
forrás- vagy függőségi bemenetének. A könyvtárak oktatási példakódokat és
korábbi fejlesztési exportokat tartalmazhatnak, amelyek secret-scanner
találatot adnak, de nem alkalmazási titkok. Valódi hozzáférési adat ezekbe a
mappákba vagy a Git-előzményekbe sem kerülhet.

A publikálás után a `publish-release` job ugyanazokat az image-eket a GHCR-ből,
konkrét `repository@sha256:...` digest alapján visszatölti. A végleges Trivy
jelentés, az SBOM és a security gate már ebből a digestelt tartalomból készül.
Ha ez a második, publikált-digest kapu nem sikeres, GitHub Release nem készül.
Az image-tag már ekkor létezhet a GHCR-ben, de a kiadás nem tekinthető
ellenőrzöttnek és nem kap tartós GitHub Release-t.

## Eszköz és policy

A workflow a Trivy `0.76.2` kiadásának ellenőrzött, digesttel rögzített
konténerét használja. A vizsgálatok eredménye JSON, az image-leltárak pedig
CycloneDX formátumú SBOM-ok.

A Trivy-konténerek a GitHub runner aktuális UID/GID értékével futnak, és a
cache-t a runner által írható `/tmp/trivy-cache` útvonalra csatolják. Így a
bind mounttal létrehozott jelentések nem lesznek root tulajdonúak, ezért a
következő Node.js-lépések biztonságosan tudják azokat bizonyítékmetaadattal
annotálni és tisztított másolattá alakítani.

A jelenlegi döntési kapu:

- HIGH és CRITICAL sérülékenység blokkol;
- minden titoklelet blokkol;
- a scanner hibája, valamint a hiányzó vagy érvénytelen JSON-jelentés
  blokkolja a továbblépést;
- a release workflow-ban nincs csendes allowlist vagy sérülékenység-
  elnyomás; a kiadási kivételt csak a policy, a bizonyíték és az indoklás
  egyidejű, felülvizsgált módosításával lehetne bevezetni;
- a sanitizált gate-eredmény nem tartalmazza a titok tényleges értékét.

A gate a Trivy-jelentés minimális szerkezetét is ellenőrzi: a `SchemaVersion`,
az `ArtifactName` és az `ArtifactType` megléte kötelező. Az üres Trivy
filesystem-jelentésből hiányozhat a `Results` tömb, ezt a gate üres jelentésként
kezeli; egy tetszőleges, Trivy-metaadat nélküli JSON továbbra sem adhat téves
`pass` eredményt.

Minden publikált image-jelentés saját bizonyítékmetaadatot tartalmaz:

- GHCR image-reference és pontos registry digest;
- ellenőrzött forráscommit;
- GitHub Actions futási azonosító;
- Trivy-verzió;
- a vizsgált image-tar ellenőrzőösszege.

Az SBOM CycloneDX `metadata.properties` mezői ugyanezekhez az image-digesthez
kapcsolják a leltárt. A release manifest a frontend- és backend-digestet
külön-külön is rögzíti.

A policyt a [security-gate.mjs](../../../scripts/security-gate.mjs) hajtja
végre. A kapu külön JSON-eredményt ír ki, amely a lelet típusát, azonosítóját
és súlyosságát, valamint – a release-vizsgálatnál – az artifact- és
provenance-metaadatokat tartalmazza. A tényleges titokértékek nem kerülnek
bele.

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

A `security-gate-regression` job egy szándékosan HIGH súlyosságú, Trivy-formátumú
mesterséges jelentéssel is ellenőrzi, hogy a kapu `block` állapotot ad és nem
nulla hibakóddal áll le. Ugyanebben a tesztben egy üres jelentés sikeres ágát is
ellenőrizzük. A teszt azt is ellenőrzi, hogy egy szintaktikailag érvényes, de
Trivy `Results` tömböt nem tartalmazó JSON nem számít sikeres jelentésnek.
A teszt naplója külön CI-artifactként marad meg. A regresszióteszt az üres,
`Results` nélküli, de hiteles Trivy filesystem-jelentést is lefedi.

Ezek külön GitHub Actions-artifactokként, jelenleg 14 napos megőrzéssel
kerülnek tárolásra. A feltöltött scan-jelentések a titokleletek érzékeny
egyezés- és kód-kontextusát nem tartalmazó, tisztított másolatok. Sikeres
`main` futáskor a sanitizált gate-eredmény, a
frontend- és backend-SBOM, valamint a publikált manifest tartós GitHub Release
assetként is megjelenik. A nyers Trivy-jelentések nem kerülnek nyilvános
release assetként vagy GitHub Actions-artifactként publikálásra.

### Nyers Trivy-jelentések kezelése

A Trivy 0.76.2 a felismert titok egyező részét maszkolja, de a lelet körüli
forrásrészletet is megőrizheti. A CI ezért a gate futtatásához szükséges nyers
jelentést külön, nem publikált munkafájlként használja, majd az
`sanitize-security-report.mjs` csak a szabályazonosítót, kategóriát,
súlyosságot, címet és helymetaadatot őrző másolatot készít. A `Match` és
`Code` mezők nem kerülnek az artifactba. A feltöltési útvonal explicit fájlokat
ad meg, így a nyers `.raw.json` fájlok akkor sem kerülnek fel, ha a gate
blokkol.

Az egyedi gate-eredmény és a tisztított scan-jelentés együtt megőrzi a
kiadási döntéshez szükséges bizonyítékot anélkül, hogy a Trivy által jelentett
forráskontextust továbbadná. Ettől a secret scanner nem válik teljessé:
felismeretlen formátumú titkok továbbra is csak külön szabályokkal találhatók
meg. Valódi titoklelet esetén a titkot így is vissza kell vonni és cserélni.

Forrás: [Trivy secret scanning dokumentáció](https://trivy.dev/docs/latest/guide/scanner/secret/)
és a [Trivy 0.76.2 secret scanner forrása](https://github.com/aquasecurity/trivy/blob/v0.76.2/pkg/fanal/secret/scanner.go).

## Jelenlegi validálási állapot

### 2026. december 1-jei release-gate blokkolás és javítás

A `main` merge utáni
[46705609377-es GitHub Actions-futás](https://github.com/OcztosKaroly/restaurant/actions/runs/46705609377)
release image security gate lépése 10 blokkoló találattal állt le. Ez 7 egyedi
CVE-azonosítót jelentett, amelyek csomagszinten ismétlődtek:

- a frontend Alpine-rétegében az `libcrypto3` és `libssl3` csomag
  `3.5.9-r1`, valamint az `libxml2` `2.13.9-r3` verziója volt érintett;
- a backend Alpine-rétegében az `libcrypto3` és `libssl3` csomag
  `3.5.9-r0` verziója volt érintett;
- a javított Alpine-csomagok rendre `3.5.10-r0`, illetve `2.13.9-r4` vagy
  újabb verziók voltak.

A javítás a production image-ek Dockerfile-jaiban az Alpine-réteg frissítése
lett az alkalmazási csomagok telepítése előtt. A lokálisan újraépített
image-ekben a frontend `libxml2` csomagja `2.13.9-r5`, az OpenSSL-csomagok
pedig `3.5.10-r0` verzióra frissültek. Ugyanazzal a rögzített Trivy 0.76.2
scannerrel végzett újravizsgálás mindkét image-nél 0 blokkoló találatot adott,
és a `scripts/security-gate.mjs` kapu `pass` állapotot eredményezett.

Ez a helyi javítási bizonyíték. A GitHub Actions-ben a javított commit új
release-candidate buildjének és release image security gate-jének sikeres
futása még szükséges a kiadás tényleges engedélyezéséhez.

A workflow-szintű forrásvizsgálat helyi reprodukciója sikeres lett, és a
security-kapu nem talált blokkoló leletet. A production Dockerfile-okból frissen
épített frontend- és backend-image-ek vizsgálata szintén sikeres lett; a
release-kapu `pass` állapotú, és mindkét image-hez CycloneDX SBOM készült.
Korábbi blokkoló leletek a runtime image-ek célzott karcsúsításával és a
production dependency-k elkülönítésével megszűntek.

2026. november 14-én a GitHubon ellenőrzött
[43637236209-es PR-futás](https://github.com/OcztosKaroly/restaurant/actions/runs/43637236209)
az `ab3aa81a1d54fa42eafcca15c4dab448db89d6c9` commiton sikeres volt:
a source scan, a blokkoló és sikeres gate-esetet tartalmazó regressziós
teszt, valamint az alkalmazástesztek és a frontend build is sikerrel zárultak.
Ez PR-futás volt: a release-candidate, image-security és publish jobok
szándékosan kimaradtak, így ez a futás önmagában nem bizonyítja a main
release-láncot.

A GitHub-oldali ellenőrzések el lettek végezve, és a
mainre feltöltött megoldás működik.

A workflow-ban a publikálás utáni digestelt újraellenőrzés biztosítja, hogy a
tartós release assetek ne csak a build-time candidate-re, hanem a GHCR-ben
elérhető konkrét image-tartalomra hivatkozzanak.

## Titokkezelés és jogosultság

A jelenlegi CI-nek nincs szüksége hosszú életű, repositoryban tárolt GHCR
jelszóra vagy személyes access tokenre. A `publish-release` kizárólag a GitHub
által biztosított, futásonkénti `GITHUB_TOKEN`-t használja, és a workflow
job-szintű jogosultsága csak a szükséges `packages: write`, `contents: write`
és artifact-olvasási műveletekre terjed ki. A token értéke nem kerül fájlba,
artifactba vagy naplóba a workflow által megadott kimenetként; a `docker login`
a runner Docker-konfigurációjában hitelesítési adatot tárolhat a job idejére.

A GHCR-csomagok privátak maradnak. A későbbi Kubernetes-futtatáshoz külön,
csak olvasási jogosultságú registry-hitelesítés és `imagePullSecret` szükséges;
ez deploy-oldali konfiguráció, nem a build workflow része. Titokszivárgás
esetén az érintett tokent azonnal vissza kell vonni, új, minimális jogosultságú
tokent kell létrehozni, majd a Kubernetes secretet frissíteni és a régi
értéket minden érintett helyről eltávolítani.

## Digitális aláírási döntés

A jelenlegi, egy fejlesztő által karbantartott egyetemi projektben külön
Cosign-kulcs bevezetése nem indokolt: nem áll rendelkezésre külön kulcskezelő,
független kiadói identitás vagy olyan fogyasztói környezet, amely ezt
megkövetelné. A kiadási útvonal ezért nem állít digitális image-aláírást.

Ezt nem tekintjük hitelességi bizonyítéknak. A jelenlegi ellenőrzési lánc:

1. változatlan candidate image;
2. SHA-256 archive-ellenőrzés;
3. GHCR registry digest;
4. digesthez kötött Trivy scan és CycloneDX SBOM;
5. sanitizált security gate;
6. GitHub Actions-futás és GitHub Release provenance.

Ha a projekt később több üzemeltetési környezetbe kerül, vagy a Kubernetes
telepítés csak aláírt image-et enged, a döntést felül kell vizsgálni és
OIDC-alapú, kulcs nélküli Cosign-aláírást kell bevezetni.

## Korlátok és következő lépések

Ez a blokk nem oldja meg még:

- a GHCR-ből történő privát image-letöltéshez szükséges deploy-oldali
  olvasási jogosultság beállítását. Ez a későbbi Kubernetes/deploy blokk
  feladata, nem a build- és release-CI része.

A kiadási security-kivétel jelenleg szándékosan nem támogatott: a kapu minden
HIGH/CRITICAL és secret találatot blokkol. Ez megakadályozza, hogy egy
elfelejtett vagy időkorlát nélküli kivétel sikeres kiadásként jelenjen meg.

## Kapcsolódó tananyag

- [5. gyakorlat – DevSecOps](../../devops/w05_demo-repo/05-devsecops.md)
- [4. gyakorlat – Continuous Integration](../../devops/w04_demo-repo/04-continuous-integration.md)
- [7. gyakorlat – Kubernetes kiadáskezelés](../../devops/w07_demo-repo/07-kubernetes-kiadaskezeles.md)
