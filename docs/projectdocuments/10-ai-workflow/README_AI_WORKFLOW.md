# AI-támogatott munkafolyamat és szakmai ellenőrzés

## Kapcsolódó projektkövetelmény

Ez a dokumentum a
[PROJEKTKOVETELMENY.md](../../../PROJEKTKOVETELMENY.md) értékelési
táblázatának alábbi területéhez kapcsolódik:

> **Az AI-támogatott munkafolyamat szakmai ellenőrzése – 4 pont**

A projektben az AI használata engedélyezett és támogatott, de az AI nem
helyettesíti a fejlesztő szakmai felelősségét. A beadott kód, konfiguráció és
dokumentáció helyességéért a hallgató felel, az elfogadott vagy elutasított
AI-javaslatokat pedig konkrét ellenőrzéssel kell alátámasztani. Valódi titok és
hozzáférési adat nem adható át AI-eszköznek.

## Cél és alapelvek

Az AI-t a projektben fejlesztési gyorsítóként és gondolkodási partnerként
használtam, nem automatikus kódgenerátorként. A munkafolyamat alapja:

1. a követelmény és a jelenlegi repository megértése;
2. kis, jól körülhatárolt módosítás megtervezése;
3. AI-javaslat vagy AI által támogatott megvalósítás elkészítése;
4. a diff és a hatókör szakmai átvizsgálása;
5. célzott teszt, build, lint, futtatási vagy működési ellenőrzés;
6. a döntés és a bizonyíték dokumentálása.

Ez a folyamat az első heti tananyag „megértés → változtatás → bizonyíték”
szemléletéhez igazodik: [01-git-es-ai-tamogatott-fejlesztes.md](../../devops/w01_demo-repo/01-git-es-ai-tamogatott-fejlesztes.md).

## A projektben alkalmazott AI-támogatás

Az AI-t több, egymással összefüggő feladattípusban használtam:

- a repository és a meglévő architektúra feltérképezésére;
- követelmények, kockázatok és ellenőrzési szempontok összegyűjtésére;
- backend- és frontend-tesztek, valamint rendszerfolyamatok megtervezésére;
- CI-workflow-függőségek és kiadási kapuk kialakítására;
- artifact-, security- és SBOM-folyamatok dokumentálására;
- Kubernetes-, Helm- és GitOps-konfigurációk kialakítására és ellenőrzésére;
- megfigyelhetőségi, SLI/SLO- és dashboard-megoldások kidolgozására;
- mentési, visszaállítási és terhelésvizsgálati eljárások megtervezésére;
- a kapcsolódó műszaki dokumentáció elkészítésére és egységesítésére.

Az AI-javaslatokból csak azok kerültek be a projektbe, amelyek illeszkedtek a
jelenlegi követelményekhez, a repository tényleges szerkezetéhez és az
egyszemélyes projekt fenntartható hatóköréhez.

## A Copilot-instructions szerepe

Jelentős időt fordítottam egy szigorú, de átfogó
[copilot-instructions.md](../../../.github/copilot-instructions.md) elkészítésére.
Ez az utasításfájl rögzíti többek között:

- a projekt aktuális architektúráját és felelősségi határait;
- a frontend- és backend-módosítások elvárt mintáit;
- a biztonsági, validációs és titokkezelési alapelveket;
- a dokumentációs és DevOps-tananyaggal kapcsolatos elvárásokat;
- a célzott változtatás, ellenőrzés és bizonyíték megőrzésének munkafolyamatát;
- a repository-határokat és a nem kívánt, széles körű refaktorok elkerülését.

Az instructions nem tekinthető önmagában működési bizonyítéknak. A szerepe az,
hogy az AI-javaslatok következetesen a projekt aktuális követelményeihez,
biztonsági határaihoz és meglévő konvencióihoz igazodjanak. Az eredményt minden
esetben a módosított forrás, a tesztek, a build- és futtatási ellenőrzések,
valamint a megőrzött CI- és működési bizonyítékok alapján fogadtam el.

## AI-javaslatok szakmai ellenőrzése

Az alábbi példák azt mutatják, hogy az AI-javaslat nem automatikusan elfogadott
megoldás volt.

| Terület | Javaslat vagy támogatott döntés | Döntés | Szakmai ellenőrzés és bizonyíték |
|---|---|---|---|
| CI workflow | A backend- és frontend-unit jobok egymástól függetlenül induljanak, a későbbi integration/build kapuk pedig a közös unit-kapun keresztül, párhuzamosan fussanak. | Elfogadva | A workflow-függőségi gráf, a YAML-szerkezet és a diff helyben ellenőrizve lett; a kapcsolódó unit tesztek lefutottak, a távoli GitHub Actions-futás pedig a [README_BRANCH-RULES.md](../03-automated-tests-and-ci/README_BRANCH-RULES.md) szerint további bizonyíték. |
| Frontend CI | Külön frontend integration job bevezetése. | Elutasítva | A repositoryban nincs külön frontend integration tesztbelépési pont. Egy második, azonos `npm test` futtatás új ellenőrzést nem adna, ezért a javaslatot elutasítottam. |
| Recovery | Az alkalmazás induláskor csak teljesen üres adatbázist seedeljen újra. | Elfogadva | Célzott Node.js-teszt és izolált recovery-próba ellenőrizte, hogy a visszaállított, nem üres adatok nem inicializálódnak újra. A folyamat a [README_RELIABILITY_AND_RECOVERY.md](../09-reliability-and-recovery/README_RELIABILITY_AND_RECOVERY.md) dokumentumban szerepel. |
| Recovery-adatok | A MongoDB-adatok és a feltöltések visszaállítását külön, ideiglenes ellenőrzési környezetben kell vizsgálni. | Elfogadva | A recovery drill scratch adatbázist és ideiglenes alkalmazáspéldányt használ; a forrásadatbázist és a fejlesztői PVC-ket nem írja felül. |
| Megfigyelhetőség | A backend-, Helm-, dashboard- és SLI/SLO-módosításokat célzott működési ellenőrzésekkel kell alátámasztani. | Elfogadva | Backend-integrációs teszt, Helm-ellenőrzés, Prometheus-lekérdezés, Grafana API-ellenőrzés és szintetikus riasztási szabályteszt készült; a részletek a [README_OBSERVABILITY_AND_SLI_SLO.md](../08-observability-and-sli-slo/README_OBSERVABILITY_AND_SLI_SLO.md) fájlban találhatók. |
| Terhelésvizsgálat | A rossz mérés miatt emeljük meg a p95-küszöböt. | Elutasítva | Ez a szolgáltatási szerződés utólagos gyengítése lenne, és nem oldaná meg a megfigyelt kapacitásproblémát. A helyes döntés a jó profil visszaállítása és azonos terheléssel történő újramérés volt; ezt a [POSTMORTEM_LOCAL_MONGODB_OUTAGE.md](../09-reliability-and-recovery/POSTMORTEM_LOCAL_MONGODB_OUTAGE.md) rögzíti. |
| Kubernetes és GitOps | Az alkalmazás jelenlegi célplatformjához Helm- és GitOps-alapú, digesttel azonosított kiadási folyamat illeszkedik. | Elfogadva | Helm-renderelés, Helm-ellenőrzés, helyi Kubernetes smoke-ellenőrzés és az image-digestek visszaellenőrzése támasztja alá a döntést. |

## Ellenőrzési módszerek

Az elfogadás előtt a módosítás típusától függően az alábbi ellenőrzéseket
használtam:

- forrás- és diff-átvizsgálás a módosítás hatókörének ellenőrzésére;
- célzott backend- és frontend-unit tesztek;
- integrációs és rendszertesztek valós Express-alkalmazással és MongoDB-vel;
- JavaScript-szintaxis-ellenőrzés és production build;
- Helm-lint és renderelési ellenőrzés;
- Kubernetes readiness, health és smoke-ellenőrzések;
- Prometheus- és Grafana-lekérdezések;
- security gate, sérülékenységvizsgálat és image-alapú SBOM;
- mentési, visszaállítási és terhelési próbák;
- GitHub Actions futások és megőrzött CI-artifactok.

Az ellenőrzés célja nem pusztán az volt, hogy a program „elinduljon”, hanem
annak vizsgálata, hogy a változtatás teljesíti-e a kívánt viselkedést, nem
rontja-e a korábbi működést, és megfelel-e a projekt követelményeinek.

## Titok- és hozzáférési adat kezelése

Valódi JWT-secret, adatbázis-jelszó, refresh-token pepper, registry-credential,
GitHub-token vagy más hozzáférési adat nem került AI-eszközbe. Az AI-val
megosztott konfigurációs példák csak nem érzékeny vagy maszkolt értékeket
tartalmaztak.

A repositoryban a tényleges titkokat nem tároljuk. A konfigurációs példák
placeholder értékeket használnak, a runtime titkok pedig a dokumentált
Kubernetes Secret- és környezeti konfigurációs folyamatból származnak. A
security-folyamat minden titokleletet blokkoló kapuként kezel, és a
sanitizált jelentések nem tartalmazzák a titkok értékét; ennek részletei a
[README_SECURITY.md](../04-artifacts-and-security/README_SECURITY.md) fájlban
találhatók.

## Felelősség és korlátok

Az AI által adott magyarázat vagy magabiztos kódjavaslat önmagában nem
bizonyíték. A végső döntést a követelmények, a repository állapota, a diff,
a reprodukálható ellenőrzések és a megőrzött futási eredmények alapján hoztam
meg.

Az AI-támogatás nem jelenti azt, hogy minden javaslat bekerült a projektbe.
A projekt hatókörét növelő, új ellenőrzést nem adó, a szolgáltatási szerződést
gyengítő vagy a jelenlegi architektúrával ellentétes javaslatokat elutasítottam.
A beadott megoldás minden lényeges részét meg tudom magyarázni, és az állítások
ellenőrizhető repository- vagy futtatási bizonyítékhoz kapcsolódnak.

## Kapcsolódó dokumentumok

- [Projektkövetelmény](../../../PROJEKTKOVETELMENY.md)
- [Projekt TODO](../../../TODO.md)
- [1. heti tananyag – Git és AI-támogatott fejlesztés](../../devops/w01_demo-repo/01-git-es-ai-tamogatott-fejlesztes.md)
- [CI és branch-szabályok](../03-automated-tests-and-ci/README_BRANCH-RULES.md)
- [Security és SBOM](../04-artifacts-and-security/README_SECURITY.md)
- [Observability és SLI/SLO](../08-observability-and-sli-slo/README_OBSERVABILITY_AND_SLI_SLO.md)
- [Reliability és recovery](../09-reliability-and-recovery/README_RELIABILITY_AND_RECOVERY.md)
