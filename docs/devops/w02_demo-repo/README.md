# 02. heti Docker-demo

Ez a repository egy egyszerű Python HTTP-szolgáltatást tartalmaz. A `/hits`
végpont egy fájlban tárolt számlálót növel. A cél a projekt háromféle
konténeres futtatásának összehasonlítása: a szándékosan problémás
`Dockerfile.bad`, a javított `Dockerfile`, valamint a tartós adattárolást és
belső ellenőrző klienst is használó Compose-konfiguráció.

A parancsokat ebben a könyvtárban futtasd. Egyszerre csak az egyik változat
fusson, mert mindegyik a `localhost:8080` címet használja.

## 1. Dockerfile.bad

```bash
docker build -f Dockerfile.bad -t week02-demo:bad .
docker run -d --name week02-bad -p 127.0.0.1:8080:8080 week02-demo:bad
curl http://localhost:8080/hits
docker rm -f week02-bad
```

## 2. Dockerfile

```bash
docker build --build-arg APP_VERSION=0.2.0 -t week02-demo:good .
docker run -d --name week02-good -p 127.0.0.1:8080:8080 week02-demo:good
curl http://localhost:8080/hits
docker exec week02-good id
docker rm -f week02-good
```

## 3. Docker Compose

```bash
APP_VERSION=0.2.0 docker compose up -d --build --wait
curl http://localhost:8080/hits
docker compose --profile verify run --build --rm checker
docker compose down
```

További elérhető végpontok: `/`, `/healthz` és `/readyz`.
