#!/usr/bin/env python3
"""Fail early when a demo phase is started from the wrong source state."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

EXPECTED = {
    'initial': {'message': 'IaC v1', 'owner': 'hallgato', 'upstream_port': 8080},
    'owner': {'message': 'IaC v1', 'owner': 'hallgato', 'upstream_port': 8080},
    'message': {'message': 'IaC v1', 'owner': 'csapat09', 'upstream_port': 8080},
    'drift': {'message': 'IaC v2', 'owner': 'csapat09', 'upstream_port': 8080},
    'route': {'message': 'IaC v2', 'owner': 'csapat09', 'upstream_port': 8080},
    'rename': {'message': 'IaC v2', 'owner': 'csapat09', 'upstream_port': 8080},
}

parser = argparse.ArgumentParser()
parser.add_argument('phase', choices=EXPECTED)
args = parser.parse_args()

actual = json.loads((ROOT / 'infra/demo.auto.tfvars.json').read_text())
expected = EXPECTED[args.phase]
if actual != expected:
    raise SystemExit(
        'HIBA: a fázis kiinduló tanítási bemenete hibás.\n'
        'Elvárt: ' + json.dumps(expected, ensure_ascii=False) + '\n'
        'Aktuális: ' + json.dumps(actual, ensure_ascii=False) + '\n'
        'A fázisokat sorrendben futtasd; teljes ismétlés előtt futtasd sikeresen a 09-es fázist.'
    )

main = (ROOT / 'infra/main.tf').read_text()
outputs = (ROOT / 'infra/outputs.tf').read_text()
if 'resource "docker_container" "api" {' not in main:
    raise SystemExit('HIBA: ez a fázis még a docker_container.api HCL-címet várja.')
if 'docker_container.service' in main or 'docker_container.service' in outputs:
    raise SystemExit('HIBA: a service cím már jelen van; teljes ismétlés előtt futtasd a 09-es fázist.')
if (ROOT / 'infra/moved.tf').exists():
    raise SystemExit('HIBA: az infra/moved.tf már létezik; ezt csak a 08-as fázis hozhatja létre.')

print('Kiinduló forrásállapot rendben: ' + args.phase)

