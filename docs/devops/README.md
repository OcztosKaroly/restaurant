# DevOps órai anyagok

## A könyvtár szerepe

Ez a könyvtár a DevOps-kurzus órai tananyagait és az azokhoz tartozó
útmutató, gyakorló munkapéldányokat tartalmazza. Az itt található fájlok a
fő projekt megoldásához felhasználható technológiák és módszerek alapjai:
fogalmi hátteret, döntési szempontokat, ellenőrzési eljárásokat és
demonstrációs példákat adnak.

Az órai feladatok **nem a restaurant alkalmazás megoldandó funkciói**, és nem
képezik az alkalmazás futtatási vagy buildelési részét. Ezek tananyagok és
útmutató feladatok. A fő projektben az itt megismert elveket kell a
restaurant rendszer igényeihez igazítva kiválasztani, indokolni,
megvalósítani és ellenőrizhető bizonyítékokkal alátámasztani.

## A heti mappák felépítése

Minden heti mappában megtalálható az adott óra géppel olvasható Markdown
jegyzete és az eredeti PDF-jegyzet. A mappákban lévő `README.md`, `FELADAT.md`,
`AGENTS.md`, szkriptek és egyéb fájlok a gyakorlati bemutató
munkapéldányához tartoznak; nem a restaurant alkalmazás forrásfájljai.

| Óra | Téma | Géppel olvasható jegyzet | Eredeti PDF |
|---|---|---|---|
| 1. | Git és AI-támogatott fejlesztés | [01-git-es-ai-tamogatott-fejlesztes.md](w01_demo-repo/01-git-es-ai-tamogatott-fejlesztes.md) | [PDF](w01_demo-repo/1.%20gyakorlat%20-%20Git%20%C3%A9s%20AI-t%C3%A1mogatott%20fejleszt%C3%A9s%20-%20jegyzet.pdf) |
| 2. | Docker és Docker Compose | [02-docker-es-docker-compose.md](w02_demo-repo/02-docker-es-docker-compose.md) | [PDF](w02_demo-repo/2.%20gyakorlat%20-%20Docker%20%C3%A9s%20Docker%20Compose%20-%20jegyzet.pdf) |
| 3. | Hálózatok DevOps szemmel | [03-halzatok-devops-szemmel.md](w03_demo-repo/03-halzatok-devops-szemmel.md) | [PDF](w03_demo-repo/3.%20gyakorlat%20-%20H%C3%A1l%C3%B3zatok%20DevOps%20szemmel%20-%20jegyzet.pdf) |
| 4. | Continuous Integration | [04-continuous-integration.md](w04_demo-repo/04-continuous-integration.md) | [PDF](w04_demo-repo/4.%20gyakorlat%20-%20Continuous%20Integration%20-%20jegyzet.pdf) |
| 5. | DevSecOps | [05-devsecops.md](w05_demo-repo/05-devsecops.md) | [PDF](w05_demo-repo/5.%20gyakorlat%20-%20DevSecOps%20-%20jegyzet.pdf) |
| 6. | Kubernetes alapok | [06-kubernetes-alapok.md](w06_demo-repo/06-kubernetes-alapok.md) | [PDF](w06_demo-repo/6.%20gyakorlat%20-%20Kubernetes%20alapok%20-%20jegyzet.pdf) |
| 7. | Kubernetes kiadáskezelés | [07-kubernetes-kiadaskezeles.md](w07_demo-repo/07-kubernetes-kiadaskezeles.md) | [PDF](w07_demo-repo/7.%20gyakorlat%20-%20Kubernetes%20kiad%C3%A1skezel%C3%A9s%20-%20jegyzet.pdf) |
| 8. | IaC és felhőalapok | [08-iac-felho-alapok.md](w08_demo-repo/08-iac-felho-alapok.md) | [PDF](w08_demo-repo/8.%20gyakorlat%20-%20IaC%2C%20Felh%C5%91%20alapok%20-%20jegyzet.pdf) |
| 9. | Konfigurációkezelés és automatizálás | [09-konfiguraciokezels-es-automatizalas.md](w09_demo-repo/09-konfiguraciokezels-es-automatizalas.md) | [PDF](w09_demo-repo/9.%20gyakorlat%20-%20Konfigur%C3%A1ci%C3%B3kezel%C3%A9s%2C%20%C3%A9s%20automatiz%C3%A1l%C3%A1s%20-%20jegyzet.pdf) |

## A tanórák rövid tartalma

1. **Git és AI-támogatott fejlesztés:** kis, áttekinthető változtatások,
   tesztelés, visszajelzés, bizonyíték és az AI-javaslatok szakmai ellenőrzése.
2. **Docker és Docker Compose:** image-ek, build context, rétegek, konténerek,
   környezeti változók, volume-ok, healthcheckek és reprodukálható helyi
   futtatás.
3. **Hálózatok DevOps szemmel:** szolgáltatáselérés, DNS, portok, proxyzás,
   TLS, forgalmi irányok és hálózati hibák diagnosztikája.
4. **Continuous Integration:** automatikus build, statikus ellenőrzés,
   tesztelés, hibás futás kezelése és CI-artifactok megőrzése.
5. **DevSecOps:** forrás-, függőség- és image-vizsgálat, titokkezelés, SBOM,
   sérülékenységek kezelése és az artifactok életciklusa.
6. **Kubernetes alapok:** deklaratív erőforrások, Deployment/StatefulSet,
   Service, ConfigMap, Secret, probe-ok, tárolás és működési bizonyítékok.
7. **Kubernetes kiadáskezelés:** Helm, környezetek, GitOps, Argo CD, drift,
   self-heal, kiadás, verzióváltás és rollback.
8. **IaC és felhőalapok:** infrastruktúra deklarálása, state, `plan`,
   változás-jóváhagyás, reprodukálhatóság és az infrastruktúra életciklusa.
9. **Konfigurációkezelés és automatizálás:** Ansible inventory, playbookok,
   modulok, idempotencia, handlerek, ellenőrzés és működési bizonyíték.

## Helyes felhasználás a projektben

- A kapcsolódó TODO-feladat megkezdése előtt olvasd el az adott heti
  Markdown-jegyzetet; a PDF az eredeti órai forrás és hivatkozási alap.
- A tananyagban szereplő technológiát ne automatikusan, hanem a restaurant
  rendszer mérete, követelményei, biztonsága és reprodukálhatósága alapján
  válaszd ki.
- A bemutató munkapéldányának kódját ne másold át változtatás nélkül a
  projektbe. A projekt saját forráskódjába, CI-folyamataiba és telepítési
  konfigurációjába csak indokolt, ellenőrzött megoldás kerüljön.
- A heti mappákban lévő gyakorlati feladatokat nem kell külön beadandóként
  vagy alkalmazási funkcióként megoldani. A fő projekt TODO-listája rögzíti,
  hogy mely tananyag mely projektfeladathoz ad hátteret.
- A heti munkapéldányokat ne importáld az Angular- vagy Node.js-alkalmazásba,
  ne használd őket runtime-függőségként, és ne kezeld őket a restaurant
  rendszer build- vagy deploy-forrásaként. Ettől a dokumentáció és a
  demonstrációs fájlok jelenléte nem változtatja meg az alkalmazás működését.
- A tananyagok módosítása csak külön dokumentációs vagy órai feladat esetén
  indokolt; a fő projekt megoldását a repository megfelelő saját
  könyvtáraiban kell elkészíteni.

Az aktuális projekt követelményeit és a teljesítendő feladatokat a gyökérben
található [PROJEKTKOVETELMENY.md](../../PROJEKTKOVETELMENY.md) és
[TODO.md](../../TODO.md) határozza meg.
