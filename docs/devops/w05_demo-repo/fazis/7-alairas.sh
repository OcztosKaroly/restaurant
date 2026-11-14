#!/usr/bin/env bash
# 7. fázis – Ujjlenyomat és aláírás.
# Aláírjuk a baseline összetevő-listát (SBOM), majd megmutatjuk:
#  1) egyetlen bájt változás is megtöri az aláírást;
#  2) ha a támadó a nyilvános kulcsot is kicserélheti, saját aláírása „hitelesnek” látszik.
source "$(dirname "$0")/kozos.sh"

EREDETI=reports/baseline/sbom.cdx.json
K=reports/alairas
cim "7. fázis – Ujjlenyomat és aláírás"

if ! grep -q '^COLLECTED' reports/baseline/STATUS.txt 2>/dev/null; then
  rossz "Nincs teljes baseline vizsgálat. Futtasd: bash fazis/2-atvilagitas.sh"; exit 2
fi
mkdir -p "$K" .lab .local-secrets
chmod 700 .local-secrets

ujjlenyomat() { python3 -c 'import hashlib,sys; print(hashlib.sha256(open(sys.argv[1],"rb").read()).hexdigest())' "$1"; }
ellenoriz() {  # leírás nyilvános_kulcs aláírás fájl elvárt(OK|HIBÁS)
  local eredmeny
  if openssl dgst -sha256 -verify "$2" -signature "$3" "$4" >/dev/null 2>&1; then eredmeny=OK; else eredmeny=HIBÁS; fi
  if [[ "$eredmeny" == "$5" ]]; then
    jo "$eredmeny (elvárt: $5)   $1"
  else
    rossz "$eredmeny (elvárt: $5)   $1"
  fi
}

lepes "1. A kiadó kulcspárja"
if [[ ! -f .local-secrets/kiado.pem ]]; then
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out .local-secrets/kiado.pem 2>/dev/null
  chmod 600 .local-secrets/kiado.pem
fi
openssl pkey -in .local-secrets/kiado.pem -pubout -out "$K/kiado.pub"
info "Privát kulcs (titok, sehova nem kerül fel): .local-secrets/kiado.pem"
info "Nyilvános kulcs (bárki megkaphatja):         $K/kiado.pub"

lepes "2. Aláírás és ellenőrzés"
openssl dgst -sha256 -sign .local-secrets/kiado.pem -out "$K/sbom.sig" "$EREDETI"
ellenoriz "Eredeti SBOM, kiadó aláírása, kiadó kulcsa" "$K/kiado.pub" "$K/sbom.sig" "$EREDETI" OK

lepes "3. Egyetlen bájt változás (egy soremelés a fájl végére)"
cp "$EREDETI" "$K/sbom-modositott.json"
printf '\n' >> "$K/sbom-modositott.json"
info "Ujjlenyomat (SHA-256), eredeti:   $(ujjlenyomat "$EREDETI")"
info "Ujjlenyomat (SHA-256), módosított: $(ujjlenyomat "$K/sbom-modositott.json")"
ellenoriz "Módosított SBOM, kiadó aláírása, kiadó kulcsa" "$K/kiado.pub" "$K/sbom.sig" "$K/sbom-modositott.json" HIBÁS
ellenoriz "Eredeti SBOM újra – a kulcs és aláírás változatlan" "$K/kiado.pub" "$K/sbom.sig" "$EREDETI" OK

lepes "4. A támadó: saját kulcspár, saját aláírás a módosított fájlra"
openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out .lab/tamado.pem 2>/dev/null
openssl pkey -in .lab/tamado.pem -pubout -out .lab/tamado.pub
openssl dgst -sha256 -sign .lab/tamado.pem -out .lab/tamado.sig "$K/sbom-modositott.json"
ellenoriz "Módosított SBOM + támadó aláírása + TÁMADÓ kulcsa" .lab/tamado.pub .lab/tamado.sig "$K/sbom-modositott.json" OK
ellenoriz "Módosított SBOM + támadó aláírása + KIADÓ kulcsa" "$K/kiado.pub" .lab/tamado.sig "$K/sbom-modositott.json" HIBÁS

lepes "Tanulság"
info "Az ujjlenyomat a legkisebb változást is jelzi, de azt nem, hogy ki készítette a fájlt."
info "Az aláírás csak annyit ér, amennyire megbízható helyről jön a nyilvános kulcs."
info "Az érvényes aláírás NEM jelenti, hogy a csomag biztonságos – a baseline sérülékeny maradt."
