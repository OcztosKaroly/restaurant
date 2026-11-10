# 01-working – 3. heti hálózati gyakorlat

Önálló projekt, saját konfigurációval és portokkal. Előfeltétel: helyi Docker
Engine, Compose --wait támogatással, Bash, curl és a TLS-részhez OpenSSL 3.x.
A generálás nem indított konténert; tanúsítvány nincs mellékelve.

Minden új shellben a munkamappa gyökeréből:

```bash
. ./demo-env.sh
docker compose config --quiet
docker compose up -d --wait --wait-timeout 90
```

Működő alapállapot: `./scripts/smoke.sh`, majd `./scripts/trace-request.sh`.
TLS: `./scripts/generate-local-ca.sh`, majd
`docker compose --profile tls up -d --wait --wait-timeout 90 tls`, végül
`./scripts/verify-tls.sh`.

Leállítás: `. ./demo-env.sh`, majd `docker compose --profile tls down`.
A leállítás után minden szolgáltatást újra az itt megadott indítással indíts.
Hibás minta helyreállítása: generálj új csomagot új célkönyvtárba.
