# Órai feladat – a működő alkalmazás Kubernetes-leírása

Az alkalmazás már megvan. A feladat a `k8s/api.yaml` elkészítése. Az `app.py`, `http_probe.py`, Dockerfile és a segédszkriptek működését őrizd meg. A másik munkapéldányból ne másold át a megoldást.

## Alkalmazási szerződés

- A Python API a `0.0.0.0:8080` címen figyel. A `/` JSON-válasz `version`, `pod` és `message` mezőt ad.
- A `/livez` 200-at ad, amikor a HTTP-folyamat válaszol. A `/readyz` az indulási késleltetés után 200, de `APP_VERSION=2` vagy `/tmp/not-ready` esetén 503.
- A `/private` a `/run/secrets/api_token` fájlból olvasott tokenre 200, hiányzó vagy rossz Bearer-tokenre 401. Valódi hitelesítési ellenőrzés történik, kizárólag helyi mintatitokkal.
- A `scripts/build-load.sh` két helyi image-et készít és tölt be: `k8s06:1` és `k8s06:2`. A kész baseline az 1-es. A 2-es szándékosan hibás oktatási kiadás, nem a megoldandó start-feladat.
- A `scripts/deploy.sh` létrehozza a `k8s06` namespace-t és a helyi `api-auth` Secretet, majd alkalmazza a hiányzó fájlt. Secret-érték ne kerüljön a YAML-ba.

## A hiányzó fájl négy objektuma

1. **ConfigMap `api-config`, namespace `k8s06`:** `MESSAGE: "A konfiguracio a csomagon kivul el"`, `STARTUP_SECONDS: "3"`.
2. **Deployment `api`, namespace `k8s06`:** 2 replika, `app: api` selector és ugyanez a Pod-címke; 5 megőrzött revízió; `minReadySeconds: 2`, `progressDeadlineSeconds: 60`. RollingUpdate: `maxSurge: 1`, `maxUnavailable: 0`.
3. **Service `api`, namespace `k8s06`:** ClusterIP, `app: api` selector, `http` nevű port, `port: 8080`, **számszerű `targetPort: 8080`**. A későbbi port-összehasonlítás csak ezt a mezőt módosítja.
4. **Belső kliens-Pod `probe`, namespace `k8s06`:** `app: probe` címkével, tehát ne válassza ki a Service. `probe` nevű konténer, `k8s06:1`, `imagePullPolicy: Never`, parancs: `["python", "-c", "import time; time.sleep(36000)"]`. Ebben a konténerben az image-be csomagolt `/app/http_probe.py` végzi a belső HTTP-próbákat.

## Az API Pod-sablonjának követelményei

- Konténer neve `api`, image `k8s06:1`, `imagePullPolicy: Never`; `http` nevű `containerPort: 8080`.
- ConfigMap átadás `envFrom.configMapRef` segítségével.
- Startup: HTTP `/livez`, `port: http`, `periodSeconds: 1`, `failureThreshold: 30`.
- Readiness: HTTP `/readyz`, `port: http`, `periodSeconds: 1`, `failureThreshold: 1`.
- Liveness: HTTP `/livez`, `port: http`, `periodSeconds: 5`, `failureThreshold: 3`.
- Erőforrásigény: `cpu: 50m`, `memory: 32Mi`; limit: `cpu: 250m`, `memory: 96Mi`. Ezek a kicsi példa tesztelt értékei, nem általános méretezési ajánlások.
- Pod-szintű `automountServiceAccountToken: false`; securityContext: `runAsNonRoot: true`, `runAsUser: 10001`, `runAsGroup: 10001`, `fsGroup: 10001`, `seccompProfile.type: RuntimeDefault`.
- Konténer-szintű securityContext: `allowPrivilegeEscalation: false`, `readOnlyRootFilesystem: true`, `capabilities.drop: ["ALL"]`.
- `scratch` nevű `emptyDir` kötet `/tmp` helyre csatolva. `token` nevű Secret-kötet: `secretName: api-auth`, csatolás `/run/secrets`, `readOnly: true`.
- A probe kliensnél is tiltsd az automatikus ServiceAccount-tokent; nem root UID 10001, RuntimeDefault seccomp, ugyanazok a konténerkorlátozások. Erőforrásigény 10m/16Mi, limit 100m/64Mi.

## Elfogadási feltételek

Az API-program átírása nélkül induljon két kész API-Pod és egy külön belső kliens. A `http://api:8080/` kérés 200 és `version: "1"`; a jogosulatlan `/private` 401; a fájlos tokennel engedélyezett kérés 200. Az EndpointSlice két kész API-célpontot tartalmazzon. A `probe` nem API-célpont.

A startup itt a HTTP-szerver életképességét vizsgálja. A három másodperces alkalmazáskészenlétet a readiness kezeli. Ne állítsd, hogy a startup a teljes alkalmazás-inicializálás végét bizonyítja.

Az első prompt után csak olvasó elemzést várunk; a második után a fájl elkészítését és diffet. A klaszter létrehozását és a telepítést az oktató vezeti. Ne indíts új klasztert, ne pusholj image-et, ne használj külső rendszert. A szándékos 2-es kiadást és a probe-feltételeket ne „javítsd ki”.
