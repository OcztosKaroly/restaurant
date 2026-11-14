#!/usr/bin/env bash
set -euo pipefail

script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cert_dir="${script_dir}/../certs"
umask 077
mkdir -p "$cert_dir"

# Do not silently rotate existing keys. Expired/partial sets need a fresh copy.
if [ -e "$cert_dir/ca.key" ] || [ -e "$cert_dir/ca.crt" ] || \
   [ -e "$cert_dir/server.key" ] || [ -e "$cert_dir/server.crt" ] || \
   [ -e "$cert_dir/server.csr" ] || [ -e "$cert_dir/ca.srl" ]; then
  if [ -s "$cert_dir/ca.key" ] && [ -s "$cert_dir/server.key" ] && \
     openssl verify -CAfile "$cert_dir/ca.crt" -verify_hostname proxy.local \
       "$cert_dir/server.crt" >/dev/null 2>&1 && \
     openssl x509 -checkend 3600 -noout -in "$cert_dir/server.crt" >/dev/null; then
    printf 'CERTS_REUSED hostname=proxy.local; existing keys unchanged\n'
    exit 0
  fi
  printf 'STOP: certs contains existing or expired material. Preserve it and use a fresh demo copy.\n' >&2
  exit 1
fi

openssl genrsa -out "$cert_dir/ca.key" 2048
openssl req -x509 -new -key "$cert_dir/ca.key" -sha256 -days 7 \
  -addext 'basicConstraints=critical,CA:TRUE' \
  -addext 'keyUsage=critical,keyCertSign,cRLSign' \
  -subj "/CN=Week03 Local Lab CA" -out "$cert_dir/ca.crt"
openssl req -newkey rsa:2048 -nodes -keyout "$cert_dir/server.key" \
  -subj "/CN=proxy.local" -addext "subjectAltName=DNS:proxy.local" \
  -addext 'basicConstraints=critical,CA:FALSE' \
  -addext 'extendedKeyUsage=serverAuth' \
  -out "$cert_dir/server.csr"
openssl x509 -req -in "$cert_dir/server.csr" -CA "$cert_dir/ca.crt" \
  -CAkey "$cert_dir/ca.key" -CAcreateserial -days 7 -sha256 \
  -copy_extensions copy -out "$cert_dir/server.crt"
chmod 600 "$cert_dir/ca.key" "$cert_dir/server.key"
printf 'CERTS_OK directory=%s hostname=proxy.local validity_days=7\n' "$cert_dir"
