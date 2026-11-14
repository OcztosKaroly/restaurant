# Branch-szabályok és fejlesztési folyamat

## Hatókör

Az alábbi szabályok a `main` és a `dev` ágakra egyaránt vonatkoznak. A
beállításokat a GitHub repositoryban kell megadni branch protection rule vagy
ruleset formájában; ez a dokumentum a kívánt állapotot és annak jelentését
rögzíti.

## Kötelező branch-szabályok

| Szabály | Jelentése | Rövid példa |
|---|---|---|
| Pull request kötelező | Közvetlen push helyett PR-en keresztül kerülhet változás a védett ágra. | A `feature/booking-validation` ágról PR készül `dev` célággal. |
| Kötelező CI-ellenőrzések | A merge csak a felsorolt ellenőrzések sikeres futása után engedélyezett. | Sikertelen `System tests` mellett a PR nem merge-elhető. |
| Branch naprakészsége | A `main` esetén aktyv, a `dev` esetén kikapcsolva. | A `dev` integrációs ág nem blokkolható a `main`-hez történő előzetes felzárkóztatással. |
| Force push tiltása | A védett ág története nem írható át force push-sal. | `git push --force origin main` tiltott. |
| Branch törlésének tiltása | A védett ág nem törölhető a GitHubon. | A `main` és `dev` ág megmarad akkor is, ha nincs aktív PR. |

### Kötelező CI-ellenőrzések

A [ci.yml](../../../.github/workflows/ci.yml) jelenlegi jobneveit kell
required status checkként kiválasztani:

1. `Backend unit tests`;
2. `Backend integration tests`;
3. `Frontend unit tests`;
4. `Frontend production build`;
5. `System tests`.

A `CI aggregate report` jelentéskészítő job, és nem kötelező merge-kapu. Csak
sikertelen ellenőrzési lánc esetén is elkészíti az elérhető joberedményeket
összesítő jelentést; ez nem pótolja és nem teszi sikeressé a hibás required
checkeket.

## Mit kell beállítani a GitHubon?

A repositoryban a GitHub felületén:

```text
Settings → Rules → Rulesets
```

vagy az elérhető GitHub-felülettől függően:

```text
Settings → Branches → Branch protection rules
```

A szabályt mindkét ágra alkalmazni kell, de a naprakészségi beállítás nem
azonos:

- `main`: a release-ág védelmi igényei szerint külön beállítandó;
- `dev`: a `Require branches to be up to date before merging` opció
  kikapcsolva marad.

Beállítandó elemek:

- Require a pull request before merging;
- Require status checks to pass before merging;
- `main` esetén szükség szerint Require branches to be up to date before
  merging;
- `dev` esetén a naprakészségi követelmény kikapcsolva;
- tiltott force push;
- tiltott branch-törlés.

A required status checkek kiválasztése előtt legalább egyszer le kell futnia
a workflow-nak, hogy a GitHub megjelenítse az ellenőrzések neveit.

## Ellenőrzött GitHub-állapot

A `main` és a `dev` ág védelme a GitHub repositoryban aktív. Mindkét ág
esetén ellenőrzött:

- a pull request kötelező;
- mind az öt CI-job required check;
- force push és branch-törlés tiltva van;
- az adminisztrátori szabálymegkerülés tiltva van.

A `dev` ágon a PR-ág naprakészségi követelménye ki van kapcsolva. Ennek oka,
hogy a `dev` integrációs ág önmagába történő fejlesztési merge-eit ne blokkolja
egy `main`-hez kötött felzárkóztatási ciklus. A `dev` → `main` PR esetén mindig
a `main` célágra érvényes branch protection szabály dönti el, hogy szükséges-e
a `main` legfrissebb állapotát tartalmaznia a PR-ágnak.

A kötelező review- és approval-feltétel nincs bekapcsolva. A projektet
egyetlen fejlesztő készíti, ezért a fejlesztőbrigád mérete nem indokol külső
reviewert vagy kötelező approvalt. A változtatások ellenőrzését a kötelező
CI-futás, a saját diff- és önellenőrzés, valamint a technikai bizonyítékok
megőrzése biztosítja.

Az öt required check a következő:

1. `Backend unit tests`;
2. `Backend integration tests`;
3. `Frontend unit tests`;
4. `Frontend production build`;
5. `System tests`.

## Commit-szabályok

A commit legyen egy logikai változtatási egység, rövid, angol, felszólító
jellegű üzenettel. A projektben javasolt prefixek:

- `feat:` – alkalmazási funkció;
- `fix:` – hibajavítás;
- `test:` – tesztváltoztatás;
- `ci:` – CI- vagy workflow-változtatás;
- `docs:` – dokumentáció.

Példák:

```text
ci: run system tests in GitHub Actions
docs: document protected branch rules
test: cover invalid reservation date
```

Egy commit ne keverjen össze nem kapcsolódó feladatokat. Például a CI
workflow módosítása és egy teljesen független frontend-design átalakítás
külön commitba kerüljön.

## Változtatás-ellenőrzési folyamat

1. A fejlesztő külön ágat hoz létre.
2. A változtatást commitolja és pusholja.
3. Pull requestet nyit `dev` vagy `main` célággal.
4. A fejlesztő áttekinti a diffet, a kapcsolódó TODO-t és a dokumentációt.
5. A GitHub Actions ellenőrzi az öt kötelező jobot.
6. Sikeres CI és saját ellenőrzés után történhet merge; külső approval nem
   kötelező.

Példa: ha egy PR-ben a backend unit teszt hibázik, a CI-lánc megáll a hibás
ellenőrzésnél, a PR nem merge-elhető, és a hiba javítása után új CI-futás
szükséges.

## Változáskövetés

Minden jelentős változtatás legyen visszakövethető az alábbi láncon:

```text
TODO-feladat → branch → commit → pull request → CI-run → artifact
```

Például a rendszereszt CI-ba kötése esetén:

- a feladat megjelenik a `TODO.md` fájlban;
- a módosítás külön CI-ágon készül;
- a commit leírja a változtatás célját;
- a PR tartalmazza a workflow- és dokumentációs diffet;
- a CI-run az adott commit SHA-ján fut;
- a rendszereszt-log és az összesített jelentés artifactként megmarad.

## Jelentős változások technikai bizonyítéka

Jelentős változásnak számít például:

- új tesztréteg vagy új CI-job;
- futtatókörnyezet vagy függőség verziójának módosítása;
- buildfolyamat módosítása;
- rendszereszt vagy adatbázis-seed módosítása;
- workflow-feltétel vagy branch-szabály módosítása.

Ezekhez legalább a következő bizonyíték tartozzon:

- érintett commit és PR;
- sikeres vagy diagnosztikusan megőrzött CI-run;
- a teszt- és buildlogok artifactja;
- a futtatókörnyezet és a forráscommit metaadata;
- szükség esetén a kapcsolódó dokumentáció frissítése.

## AI-javaslatok ellenőrzése

Az aktuális workflow-függőségi grafban a backend- és frontend-unit job
egymástól függetlenül indul. Sikerük után a backend integration és a
frontend production build közös unit-kapuról, párhuzamosan fut; ezek sikerétől
függ a system tests. Külön frontend integration job jelenleg nincs, mert a
repositoryban nincs hozzá külön tesztbelépési pont.

Az AI-javaslat nem automatikusan elfogadott megoldás. A fejlesztőnek
ellenőriznie kell, hogy a javaslat megfelel-e a projekt követelményeinek és
nem rontja-e a meglévő működést.

Rövid példa a jelenlegi CI-változtatásra:

1. Az AI javasolta a unit jobok párhuzamosítását és a későbbi kapuk közös
   függőségi grafba rendezését.
2. A diff ellenőrzése igazolta, hogy a két unit job közös előfeltétel nélkül
   indul, majd a backend integration és a frontend build közös unit-kapu után
   párhuzamosan fut.
3. A workflow YAML-szerkezetét, a diff whitespace-hibáit és a függőségi
   állításokat helyben ellenőriztük.
4. A módosításhoz kapcsolódó helyi backend- és frontend-unit tesztek
   sikeresen lefutottak.
5. A GitHub Actions következő futása bizonyítja, hogy a workflow a távoli
   runneren is végrehajtható.

Ha egy AI-javaslatot elutasítunk, annak rövid oka lehet például:

```text
Külön frontend integration jobot nem vezettünk be, mert jelenleg nincs hozzá
külön frontend integration tesztbelépési pont; egy második azonos npm test
futtatás félrevezető és nem adna új ellenőrzést.
```

## Kapcsolódó dokumentumok

- [CI-dokumentáció](./README_CI.md)
- [Tesztelési dokumentáció](./README_TEST.md)
- [Projekt TODO](../../../TODO.md)
