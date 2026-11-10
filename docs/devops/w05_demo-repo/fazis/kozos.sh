# Közös beállítások és segédfüggvények.
# NEM önálló fázis: minden fázisszkript ezzel kezdődik (source).
# Bash 3.2-vel (macOS) is működik.
set -euo pipefail

GYOKER="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$GYOKER"

# Ezek felülírhatók exporttal (pl. főpróbához külön mappában).
export COMPOSE_PROJECT_NAME="${COMPOSE_PROJECT_NAME:-sec05-ora}"
export IMAGE_PREFIX="${IMAGE_PREFIX:-sec05-ora}"
export HOST_PORT="${HOST_PORT:-8082}"

# A scanner is függőség: hivatalos aquasec/trivy:0.66.0, digestre rögzítve.
TRIVY_IMAGE='aquasec/trivy@sha256:086971aaf400beebd94e8300fd8ea623774419597169156cec56eec5b00dfb1e'

if [[ -t 1 ]]; then
  F=$'\033[1m'; ZO=$'\033[32m'; PI=$'\033[31m'; SA=$'\033[33m'; N=$'\033[0m'
else
  F=''; ZO=''; PI=''; SA=''; N=''
fi

cim()      { printf '\n%s======== %s ========%s\n' "$F" "$*" "$N"; }
lepes()    { printf '\n%s▶ %s%s\n' "$F" "$*" "$N"; }
info()     { printf '  %s\n' "$*"; }
jo()       { printf '  %s✔ %s%s\n' "$ZO" "$*" "$N"; }
rossz()    { printf '  %s✘ %s%s\n' "$PI" "$*" "$N"; }
figyelem() { printf '  %s! %s%s\n' "$SA" "$*" "$N"; }

ellenoriz_valtozat() {
  case "$1" in
    baseline|fixed) ;;
    *) rossz "Ismeretlen változat: $1 (baseline vagy fixed lehet)"; exit 2 ;;
  esac
}

kepcimke() { printf '%s:%s' "$IMAGE_PREFIX" "$1"; }

reqfajl() {
  if [[ "$1" == fixed ]]; then printf 'requirements-fixed.txt'; else printf 'requirements.txt'; fi
}

# Csomag (image) építése és elmentése fájlba, hogy a scanner Docker-hozzáférés nélkül olvashassa.
epit() {
  local v="$1" req
  req="$(reqfajl "$v")"
  if [[ ! -f "$req" ]]; then
    rossz "Hiányzik a(z) $req fájl."
    info "A javított változathoz ezt előbb el kell készíteni (3. prompt)."
    exit 2
  fi
  info "Függőséglista: $req  →  csomag: $(kepcimke "$v")"
  docker build --quiet --build-arg "REQUIREMENTS_FILE=$req" -t "$(kepcimke "$v")" . >/dev/null
  mkdir -p "dist/$v"
  docker image save -o "dist/$v/image.tar" "$(kepcimke "$v")"
  jo "Felépítve és elmentve: dist/$v/image.tar"
}

# Trivy futtatása konténerben. A hívó a TRIVY_MOUNTS tömbben adja meg, MIT láthat a scanner
# (legkisebb jogosultság: csak azt a mappát, amit vizsgálnia kell; a titkokat soha).
trivy_futtat() {
  mkdir -p .cache/trivy
  docker run --rm --user "$(id -u):$(id -g)" \
    -v "$GYOKER/.cache/trivy:/cache" "${TRIVY_MOUNTS[@]}" \
    "$TRIVY_IMAGE" --cache-dir /cache "$@"
}

token_letrehoz() {
  mkdir -p .local-secrets
  chmod 700 .local-secrets
  python3 -c 'import os; print("DEMO_ONLY_" + os.urandom(24).hex())' > .local-secrets/api_token
  chmod 644 .local-secrets/api_token   # a konténer nem root felhasználójának olvashatónak kell lennie
}

fut_e_a_szolgaltatas() {
  docker compose ps --status running --services 2>/dev/null | grep -qx api
}

inditas() {
  local v="$1" kimenet
  if ! docker image inspect "$(kepcimke "$v")" >/dev/null 2>&1; then
    rossz "A(z) $(kepcimke "$v") csomag még nincs felépítve."; exit 2
  fi
  if [[ ! -f .local-secrets/api_token ]]; then
    rossz "Nincs helyi jelszó. Futtasd előbb: bash fazis/0-elokeszites.sh"; exit 2
  fi
  if ! kimenet="$(IMAGE_TAG="$(kepcimke "$v")" docker compose up -d --no-build --wait --wait-timeout 90 2>&1)"; then
    rossz "A szolgáltatás nem indult el."
    printf '%s\n' "$kimenet"
    info "Napló megtekintése: docker compose logs api"
    exit 1
  fi
  mkdir -p .lab
  printf '%s\n' "$v" > .lab/futo-valtozat
  jo "Fut a szolgáltatás ezzel a csomaggal: $(kepcimke "$v")"
}

# Kopogtatás a futó szolgáltatáson, a konténeren belüli klienssel.
#   kopogtat "leírás" /út elvárt_kód [token]
#   token: üres = jelszó nélkül; /run/... = fájl a konténerben; stdin:<hostfájl> = fájlból, standard bemeneten
HIBAK=0
KLIENS_REQUESTS=''
kopogtat() {
  local leiras="$1" ut="$2" elvart="$3" token="${4:-}" kimenet kapott re
  local parancs="python client.py --url http://127.0.0.1:8080$ut --expect $elvart"
  if [[ -z "$token" ]]; then
    kimenet="$(docker compose exec -T api $parancs < /dev/null 2>&1)" || true
  elif [[ "$token" == stdin:* ]]; then
    kimenet="$(docker compose exec -T api $parancs --token-file /dev/stdin < "${token#stdin:}" 2>&1)" || true
  else
    kimenet="$(docker compose exec -T api $parancs --token-file "$token" < /dev/null 2>&1)" || true
  fi
  re='HTTP ([0-9]+);'
  if [[ "$kimenet" =~ $re ]]; then kapott="${BASH_REMATCH[1]}"; else kapott='?'; fi
  re='requests=([0-9A-Za-z.]+)'
  if [[ "$kimenet" =~ $re ]]; then KLIENS_REQUESTS="${BASH_REMATCH[1]}"; fi
  if [[ "$kapott" == "$elvart" ]]; then
    jo "várt: $elvart  kapott: $kapott   $leiras"
  else
    rossz "várt: $elvart  kapott: $kapott   $leiras"
    printf '%s\n' "$kimenet" | tail -n 2 | sed 's/^/      /'
    HIBAK=$((HIBAK + 1))
  fi
}
