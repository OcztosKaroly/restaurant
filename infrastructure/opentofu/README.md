# Restaurant OpenTofu környezet

Ez a könyvtár a restaurant alkalmazás különálló, helyi OpenTofu-környezetét
írja le. Nem a `docker-compose.yml` által kezelt fejlesztői konténereket
használja, hanem saját `restaurant-iac-*` nevű hálózatot, volume-okat,
image-eket és konténereket hoz létre.

## Előfeltételek

- OpenTofu `1.13.11`;
- Docker Desktop Linux konténeres engine-nel;
- működő Docker CLI és Docker daemon;
- internetkapcsolat az első provider- és image-letöltéshez.

## Első futtatás

PowerShellből, a repository gyökeréből:

```powershell
Copy-Item .\infrastructure\opentofu\terraform.tfvars.example .\infrastructure\opentofu\terraform.tfvars
tofu -chdir=infrastructure/opentofu init -input=false
tofu -chdir=infrastructure/opentofu fmt -check
tofu -chdir=infrastructure/opentofu validate
```

```powershell
tofu -chdir=infrastructure/opentofu plan -out=../.local/initial.tfplan
tofu -chdir=infrastructure/opentofu show ../.local/initial.tfplan
```

A terv felülvizsgálata után:

```powershell
tofu -chdir=infrastructure/opentofu apply ../.local/initial.tfplan
curl.exe --fail http://localhost:3001/api/health
curl.exe --fail --head http://localhost:7401
tofu -chdir=infrastructure/opentofu plan -detailed-exitcode
```

A második plan várt eredménye a `0` kilépési kód és a változás nélküli állapot.
A `7401` port foglaltsága esetén a teljes futtatási útvonalhoz ugyanazt a
szabad portot kell megadni a `plan`, `apply` és ellenőrző parancsokban, például:

```powershell
tofu -chdir=infrastructure/opentofu plan -var=frontend_port=7402 -out=../.local/initial.tfplan
tofu -chdir=infrastructure/opentofu apply ../.local/initial.tfplan
curl.exe --fail --head http://localhost:7402
tofu -chdir=infrastructure/opentofu plan -var=frontend_port=7402 -detailed-exitcode
```

Az alkalmazási portok csak a helyi gép loopback interfészére vannak kötve.
Az image-ek építése a két alkalmazási Dockerfile-ból történik, a MongoDB
image-je `mongo:8.0.17`.

## Takarítás

```powershell
tofu -chdir=infrastructure/opentofu plan -destroy -out=../.local/destroy.tfplan
tofu -chdir=infrastructure/opentofu apply ../.local/destroy.tfplan
```

A destroy a `restaurant-iac-*` konténereket, hálózatot és volume-okat is
eltávolítja. A Compose-környezet erőforrásait nem kezeli.

## State és titkok

A local backend state-je az `infrastructure/.local/` könyvtárba kerül, amely
nem verziózott. A `terraform.tfvars` szintén kizárt; a repositoryban csak a
`terraform.tfvars.example` található. A mintában szereplő jelszavak kizárólag
helyi fejlesztési értékek, valódi környezetben ezeket minden futtatás előtt
cserélni kell.
