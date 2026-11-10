#!/usr/bin/env python3
"""Restore the known teaching source baseline after a successful destroy."""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAIN = ROOT / 'infra/main.tf'
OUTPUTS = ROOT / 'infra/outputs.tf'
MOVED = ROOT / 'infra/moved.tf'
VARS = ROOT / 'infra/demo.auto.tfvars.json'
STATE = ROOT / '.local/terraform.tfstate'

if not STATE.exists():
    raise SystemExit('HIBA: nincs state-fájl; a forrás-visszaállítás csak sikeres destroy után futhat.')
state = json.loads(STATE.read_text())
if state.get('resources'):
    raise SystemExit('HIBA: a state még tartalmaz kezelt erőforrást; előbb fejezd be a 09-es destroy fázist.')

main = MAIN.read_text()
outputs = OUTPUTS.read_text()

api_decl = 'resource "docker_container" "api" {'
service_decl = 'resource "docker_container" "service" {'
if service_decl in main and api_decl not in main:
    new_main = main.replace(service_decl, api_decl).replace('docker_container.service', 'docker_container.api')
    new_outputs = outputs.replace('docker_container.service', 'docker_container.api')
elif api_decl in main and service_decl not in main:
    new_main = main
    new_outputs = outputs
else:
    raise SystemExit('HIBA: az API/service deklaráció nem állítható vissza egyértelműen.')

if 'docker_container.service' in new_main or 'docker_container.service' in new_outputs:
    raise SystemExit('HIBA: visszaállítás után service hivatkozás maradna a forrásban.')

if MOVED.exists():
    normalized = re.sub(r'\s+', ' ', MOVED.read_text()).strip()
    expected_moved = 'moved { from = docker_container.api to = docker_container.service }'
    if normalized != expected_moved:
        raise SystemExit('HIBA: az infra/moved.tf nem a gyakorlat ismert api -> service blokkját tartalmazza; nem törlöm.')

# Minden ellenőrzés sikerült; csak ezután írjuk át a forrásokat.
MAIN.write_text(new_main)
OUTPUTS.write_text(new_outputs)
VARS.write_text(json.dumps({
    'message': 'IaC v1',
    'owner': 'hallgato',
    'upstream_port': 8080,
}, ensure_ascii=False, indent=2) + '\n')
if MOVED.exists():
    MOVED.unlink()

print('Tanítási forrás visszaállítva: IaC v1, hallgato, 8080, docker_container.api, moved nélkül.')

