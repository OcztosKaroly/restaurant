# Órai feladat – az infrastruktúra deklarálása

Készítsd el az `infra/main.tf` fájlt a meglévő alkalmazás, provider, változók és kimenetek alapján. A kezdő csomagban csak ez a megoldásfájl hiányzik. A feladat teljesítéséhez nincs szükség az alkalmazás vagy a tesztek átírására.

## Szerződés

Az összes név a már definiált `local.prefix` értékével kezdődjön. Minden Docker-erőforráson legyen `devops.lab_id = var.lab_id` label. A label HCL-ben ilyen blokk:

```hcl
labels {
  label = "devops.lab_id"
  value = var.lab_id
}
```

| HCL-cím | Feladat és követelmény |
| --- | --- |
| `docker_network.edge` | Név: `${local.prefix}-edge`; normál bridge hálózat. |
| `docker_network.app` | Név: `${local.prefix}-net`; `internal = true`. |
| `docker_volume.data` | Név: `${local.prefix}-data`; az API adatainak tartós kötete. |
| `docker_container.api` | Név: `${local.prefix}-api`; csak az app hálózaton, `api` hálózati aliasszal, publikált hostport nélkül. |
| `docker_container.gateway` | Név: `${local.prefix}-gateway`; az app és edge hálózaton; kizárólag `127.0.0.1:var.host_port` → konténer `8080/tcp`. |

A `terraform_data.intent` már készen van az `intent.tf` fájlban. Emiatt az első teljes plan **6 létrehozást** mutat: 5 Docker-erőforrást és 1 beépített adatobjektumot. Új provider vagy erőforrás hozzáadása nem szükséges.

## API-konténer

- Image: `var.api_image_id`, az előkészítéskor letöltött, rögzített image helyi azonosítója.
- Parancs: `["python", "-u", "/app/server.py"]`.
- Környezet: `APP_MESSAGE=${var.message}` és `APP_ENV=staging`.
- Feltöltött fájl: `/app/server.py`, tartalma `file("${path.module}/../app/server.py")`.
- A `docker_volume.data.name` kötet csatolási helye `/data`.
- `restart = "unless-stopped"`, `memory = 128`, `memory_swap = 256`.
- `network_mode = "bridge"`; a tényleges tagságot `networks_advanced` adja.
- Healthcheck: `python -c "import urllib.request; urllib.request.urlopen('http://127.0.0.1:8080/health', timeout=2)"`, exec-formátumban: `CMD`, `python`, `-c`, majd a Python-kifejezés.
- Healthcheck interval: `2s`, timeout: `3s`, retries: `10`.
- `wait = true`, `wait_timeout = 45`.

## Átjáró

- Image: `var.gateway_image_id`.
- Feltöltött fájl: `/etc/nginx/conf.d/default.conf`.
- Tartalom: `templatefile("${path.module}/../templates/default.conf.tftpl", { upstream_port = var.upstream_port })`.
- `restart = "unless-stopped"`, `memory = 64`, `memory_swap = 128`.
- `network_mode = "bridge"`; app és edge hálózati tagság.
- Healthcheck exec-lista: `["CMD", "wget", "-q", "-O", "/dev/null", "http://127.0.0.1:8080/ready"]`.
- Healthcheck interval: `2s`, timeout: `3s`, retries: `10`; `wait = true`, `wait_timeout = 45`.
- Függőség: `depends_on = [docker_container.api]`.

A gateway `/ready` próbája a gateway saját működését jelzi. Nem helyettesíti az API-n keresztül vezető klienspróbát. A belső API `/health` próbája sem ellenőrzi a gateway konfigurációját.

## Ellenőrzés és megállási pont

```bash
python3 -m unittest discover -s tests -v
python3 lab.py tofu fmt
python3 lab.py tofu validate
python3 lab.py tofu plan -out=../.local/initial.tfplan
```

Az agent itt álljon meg, és magyarázza el a tervet. Az apply és a hibainjektálás az oktató külön lépése. A részletes sorrend a csomag gyökerében található oktatói forgatókönyvben van.
