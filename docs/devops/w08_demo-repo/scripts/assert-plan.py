#!/usr/bin/env python3
"""Check the resource action totals of an OpenTofu JSON plan."""
import argparse
import json
import sys

parser = argparse.ArgumentParser()
parser.add_argument('--add', type=int, required=True)
parser.add_argument('--change', type=int, required=True)
parser.add_argument('--destroy', type=int, required=True)
args = parser.parse_args()

plan = json.load(sys.stdin)
actual = {'add': 0, 'change': 0, 'destroy': 0}
unknown = []
for resource in plan.get('resource_changes', []):
    actions = resource.get('change', {}).get('actions', [])
    if actions in (['no-op'], ['read']):
        continue
    if actions == ['create']:
        actual['add'] += 1
    elif actions == ['update']:
        actual['change'] += 1
    elif actions == ['delete']:
        actual['destroy'] += 1
    elif set(actions) == {'create', 'delete'}:
        actual['add'] += 1
        actual['destroy'] += 1
    else:
        unknown.append(resource.get('address', '<ismeretlen>') + ': ' + repr(actions))

expected = {'add': args.add, 'change': args.change, 'destroy': args.destroy}
if unknown or actual != expected:
    details = '\n'.join(unknown) if unknown else 'nincs'
    raise SystemExit(
        'HIBA: a mentett terv műveletei nem felelnek meg a fázisnak.\n'
        'Elvárt: ' + json.dumps(expected) + '\n'
        'Aktuális: ' + json.dumps(actual) + '\n'
        'Ismeretlen műveletek: ' + details
    )

print('Mentett terv ellenőrizve: ' + json.dumps(actual))

