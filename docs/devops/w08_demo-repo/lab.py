#!/usr/bin/env python3
"""Local week09 lab: explicit OpenTofu commands, identified Docker target, HTTP evidence."""
import argparse
import json
import os
from pathlib import Path
import secrets
import shutil
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent
API_IMAGE = 'python:3.13-alpine@sha256:79e7a9b9ff1cbceff819f856fb374477792a5967759d94df266de7b7b4120e6f'
GATEWAY_IMAGE = 'nginx:1.28-alpine@sha256:a8b39bd9cf0f83869a2162827a0caf6137ddf759d50a171451b335cecc87d236'


def command(args, capture=False, env=None, check=True, cwd=None):
    return subprocess.run(args, text=True, capture_output=capture, env=env, check=check, cwd=cwd)


def docker(args, settings=None, capture=True):
    prefix = ['docker']
    if settings:
        prefix += ['--host', settings['docker_host']]
    # An explicit --host selects the daemon; do not inherit an overriding context.
    env = os.environ.copy()
    if settings:
        env.pop('DOCKER_CONTEXT', None)
        env.pop('DOCKER_TLS_VERIFY', None)
        env.pop('DOCKER_CERT_PATH', None)
    return command(prefix + args, capture=capture, env=env).stdout


def load_settings(root=ROOT):
    data = json.loads((root / '.local/settings.json').read_text())
    if data.get('root') != str(root.resolve()):
        raise ValueError('Copied .local settings: use a clean source copy, never copy state between workspaces.')
    return data


def path_is_within(path, directory):
    """Return whether a resolved path is inside directory (Python 3.8 compatible)."""
    try:
        path.relative_to(directory)
        return True
    except ValueError:
        return False


def assert_owned(obj, settings):
    if obj.get('Config', {}).get('Labels', {}).get('devops.lab_id') != settings['lab_id']:
        raise ValueError('Container ownership label does not match this lab.')


def check_port(port):
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', port))


def checked_settings():
    settings = load_settings()
    actual = docker(['info', '--format', '{{.ID}}'], settings).strip()
    if actual != settings['daemon_id']:
        raise ValueError('Docker daemon identity changed; restore the original target before continuing.')
    return settings


def tofu_path():
    binary = ROOT / '.tools/tofu'
    path = str(binary) if binary.exists() else shutil.which('tofu')
    if not path:
        raise ValueError('Run python3 scripts/install-tools.py first.')
    version = json.loads(command([path, 'version', '-json'], capture=True).stdout)['terraform_version']
    if version != '1.12.6':
        raise ValueError('Use the tested OpenTofu 1.12.6; run scripts/install-tools.py.')
    return path


TARGET_KEYS = ('lab_id', 'docker_host', 'api_image_id', 'gateway_image_id', 'host_port')


def target_args(settings):
    # CLI values have higher precedence than automatic tfvars files.
    return ['-var=' + key + '=' + str(settings[key]) for key in TARGET_KEYS]


def assert_resource_owned(kind, attrs, settings, origin):
    if not kind.startswith('docker_') or attrs is None:
        return
    labels = {item['label']: item['value'] for item in attrs.get('labels', [])}
    if labels.get('devops.lab_id') != settings['lab_id']:
        raise ValueError(origin + ' contains a resource with a foreign/missing ownership label.')
    if not attrs.get('name', '').startswith('devops09-' + settings['lab_id'] + '-'):
        raise ValueError(origin + ' contains a resource outside this lab name prefix.')


def assert_state_owned(state, settings):
    for resource in state.get('resources', []):
        for instance in resource.get('instances', []):
            assert_resource_owned(resource['type'], instance.get('attributes'), settings, 'State')


def assert_plan_owned(plan, settings):
    for key in TARGET_KEYS:
        if str(plan.get('variables', {}).get(key, {}).get('value')) != str(settings[key]):
            raise ValueError('Saved plan target differs from prepared lab: ' + key)
    for resource in plan.get('resource_changes', []):
        for side in ('before', 'after'):
            assert_resource_owned(resource['type'], resource['change'].get(side), settings, 'Saved plan')


def tofu(args, settings, capture=False, check=False):
    state = ROOT / '.local/terraform.tfstate'
    if state.exists():
        assert_state_owned(json.loads(state.read_text()), settings)
    args = list(args)
    if args and args[0] == 'plan':
        args += target_args(settings)
    if args and args[0] == 'apply':
        files = [arg for arg in args[1:] if not arg.startswith('-')]
        if len(files) != 1:
            raise ValueError('Apply requires one reviewed saved plan; first run plan -out=../.local/name.tfplan.')
        path = (ROOT / 'infra' / files[0]).resolve()
        if not path_is_within(path, ROOT / '.local') or not path.is_file():
            raise ValueError('Apply only accepts saved plans inside this workspace .local directory.')
        saved = tofu(['show', '-json', str(path)], settings, capture=True, check=True)
        assert_plan_owned(json.loads(saved.stdout), settings)
    env = os.environ.copy()
    for key in list(env):
        if key.startswith(('TF_VAR_', 'TF_CLI_ARGS')) or key == 'TF_WORKSPACE':
            env.pop(key)
    env['TF_DATA_DIR'] = str(ROOT / '.local/terraform')
    env['TF_WORKSPACE'] = 'default'
    env['TF_IN_AUTOMATION'] = '1'
    for key in ('lab_id', 'docker_host', 'api_image_id', 'gateway_image_id', 'host_port'):
        env['TF_VAR_' + key] = str(settings[key])
    env.pop('DOCKER_CONTEXT', None)
    return command([tofu_path(), '-chdir=' + str(ROOT / 'infra'), *args],
                   capture=capture, env=env, check=check)


def container(role, settings):
    name = f'devops09-{settings["lab_id"]}-{role}'
    obj = json.loads(docker(['inspect', name], settings))[0]
    assert_owned(obj, settings)
    return obj


def request(settings, path, method='GET'):
    url = f'http://127.0.0.1:{settings["host_port"]}{path}'
    req = urllib.request.Request(url, method=method, data=b'' if method == 'POST' else None)
    # Loopback request must not be routed through an inherited HTTP proxy.
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        with opener.open(req, timeout=5) as response:
            status, text = response.status, response.read().decode()
    except urllib.error.HTTPError as error:
        status, text = error.code, error.read().decode()
    try:
        body = json.loads(text)
    except ValueError:
        body = text
    return {'status': status, 'body': body}


def prepare(port):
    local = ROOT / '.local'
    if (local / 'settings.json').exists():
        settings = checked_settings()
        print('Existing lab reused: ' + settings['lab_id'])
        tofu(['init', '-input=false', '-lockfile=readonly'], settings, check=True)
        return
    if local.exists() and any(local.iterdir()):
        raise ValueError('Nonempty .local without settings; inspect it before creating a new lab.')
    if not 1024 <= port <= 65535:
        raise ValueError('Choose a TCP port between 1024 and 65535.')
    check_port(port)
    host = os.environ.get('DOCKER_HOST')
    if not host or os.environ.get('DOCKER_CONTEXT'):
        context = docker(['context', 'show']).strip()
        host = json.loads(docker(['context', 'inspect', context]))[0]['Endpoints']['docker']['Host']
    if not host.startswith('unix://'):
        raise ValueError('This local lab requires a Unix-socket Docker daemon (Linux/WSL2/macOS).')
    settings = {'root': str(ROOT), 'lab_id': secrets.token_hex(4), 'docker_host': host, 'host_port': port}
    settings['daemon_id'] = docker(['info', '--format', '{{.ID}}'], settings).strip()
    for key, image in [('api_image_id', API_IMAGE), ('gateway_image_id', GATEWAY_IMAGE)]:
        docker(['pull', image], settings, capture=False)
        settings[key] = json.loads(docker(['image', 'inspect', image], settings))[0]['Id']
    local.mkdir(exist_ok=True)
    local.chmod(0o700)
    (local / 'settings.json').write_text(json.dumps(settings, indent=2) + '\n')
    print(json.dumps(settings, indent=2))
    tofu(['init', '-input=false', '-lockfile=readonly'], settings, check=True)
    print('Prepared: images + provider + local target. No managed resources were applied.')


def probe(settings, expected_visits=None):
    desired = json.loads((ROOT / 'infra/demo.auto.tfvars.json').read_text())
    last = None
    for _ in range(15):
        try:
            ready = request(settings, '/ready')
            info = request(settings, '/api/info')
            visits = request(settings, '/api/visits')
            if ready['status'] != 200 or ready['body'] != {'gateway': 'ok'}:
                raise ValueError('Gateway /ready failed: ' + str(ready))
            if info['status'] != 200 or not isinstance(info['body'], dict):
                raise ValueError('Client /api/info failed: ' + str(info))
            if visits['status'] != 200:
                raise ValueError('Client /api/visits failed: ' + str(visits))
            api = container('api', settings)
            gateway = container('gateway', settings)
            if info['body'].get('message') != desired['message'] or info['body'].get('environment') != 'staging':
                raise ValueError('Wrong application message or environment: ' + str(info))
            if info['body'].get('instance') != api['Config']['Hostname']:
                raise ValueError('HTTP response came from an unexpected API instance.')
            if api['HostConfig'].get('PortBindings'):
                raise ValueError('API must not have host-published ports.')
            if gateway['HostConfig']['PortBindings'] != {'8080/tcp': [{'HostIp': '127.0.0.1', 'HostPort': str(settings['host_port'])}]}:
                raise ValueError('Unexpected gateway port binding.')
            net = json.loads(docker(['network', 'inspect', f'devops09-{settings["lab_id"]}-net'], settings))[0]
            if not net['Internal']:
                raise ValueError('The application network must be internal.')
            if expected_visits is not None and visits['body'].get('visits') != expected_visits:
                raise ValueError('Persistent visits differ: ' + str(visits))
            result = {'status': 'PASS', 'url': f'http://127.0.0.1:{settings["host_port"]}',
                      'info': info['body'], 'visits': visits['body'], 'api_id': api['Id'],
                      'gateway_id': gateway['Id'], 'network_internal': net['Internal'],
                      'api_published_ports': api['HostConfig'].get('PortBindings')}
            print(json.dumps(result, ensure_ascii=False, indent=2))
            return
        except (ValueError, OSError, subprocess.CalledProcessError) as error:
            last = error
            time.sleep(1)
    raise ValueError('Probe failed: ' + str(last))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest='action', required=True)
    p = commands.add_parser('prepare');p.add_argument('--port', type=int, default=18090)
    p = commands.add_parser('tofu');p.add_argument('arguments', nargs=argparse.REMAINDER)
    p = commands.add_parser('probe');p.add_argument('--visits', type=int)
    p = commands.add_parser('request');p.add_argument('path');p.add_argument('--post', action='store_true')
    commands.add_parser('inspect')
    commands.add_parser('diagnose')
    commands.add_parser('drift-remove-api')
    p = commands.add_parser('set');p.add_argument('--message');p.add_argument('--owner');p.add_argument('--upstream-port', type=int)
    args = parser.parse_args()
    if args.action == 'prepare':
        prepare(args.port);return
    if args.action == 'set':
        file = ROOT / 'infra/demo.auto.tfvars.json'
        data = json.loads(file.read_text())
        for key in ('message', 'owner', 'upstream_port'):
            value = getattr(args, key)
            if value is not None:data[key] = value
        file.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n')
        print(file.read_text());return
    settings = checked_settings()
    if args.action == 'tofu':
        if not args.arguments:
            raise ValueError('Provide a tofu command, e.g. plan -out=../.local/change.tfplan')
        if args.arguments[0] not in ('init', 'fmt', 'validate', 'providers', 'plan', 'show', 'apply', 'output', 'state', 'workspace', 'graph', 'version'):
            raise ValueError('Unsupported teaching command; destruction uses plan -destroy and a reviewed saved plan.')
        if args.arguments[0] == 'state' and args.arguments[1:2] not in (['list'], ['show']):
            raise ValueError('Only state list/show are part of this teaching wrapper.')
        if any(v.startswith(('-chdir', '-state', '-backup', '-backend-config', '-var')) for v in args.arguments):
            raise ValueError('Target overrides are not supported; edit the declared lab inputs instead.')
        if args.arguments[0] == 'workspace' and args.arguments[1:] not in (['show'], ['list']):
            raise ValueError('This lab uses one pinned local state and the default workspace.')
        sys.exit(tofu(args.arguments, settings).returncode)
    if args.action == 'probe':
        probe(settings, args.visits)
    elif args.action == 'request':
        result = request(settings, args.path, 'POST' if args.post else 'GET')
        print(json.dumps(result, ensure_ascii=False, indent=2))
        if result['status'] >= 400:sys.exit(1)
    elif args.action == 'inspect':
        print(json.dumps({'lab_id': settings['lab_id'], 'docker_host': settings['docker_host'],
                          'daemon_id': settings['daemon_id'], 'host_port': settings['host_port']}, indent=2))
        for role in ('api', 'gateway'):
            obj = container(role, settings)
            print(json.dumps({'role': role, 'id': obj['Id'], 'state': obj['State'],
                              'ports': obj['HostConfig'].get('PortBindings'), 'mounts': obj['Mounts']}, indent=2))
    elif args.action == 'diagnose':
        api = container('api', settings)
        gateway = container('gateway', settings)
        print('Gateway-only health:', json.dumps(request(settings, '/ready')))
        print('Client route:', json.dumps(request(settings, '/api/info')))
        print('API localhost health:')
        docker(['exec', api['Id'], 'python', '-c',
                "import urllib.request; print(urllib.request.urlopen('http://127.0.0.1:8080/health').read().decode())"], settings, capture=False)
        print('Actual gateway configuration:')
        docker(['exec', gateway['Id'], 'cat', '/etc/nginx/conf.d/default.conf'], settings, capture=False)
        print('Gateway log, last 10 lines:')
        docker(['logs', '--tail', '10', gateway['Id']], settings, capture=False)
    elif args.action == 'drift-remove-api':
        obj = container('api', settings)
        print('Removing this lab API container only: ' + obj['Id'])
        docker(['rm', '-f', obj['Id']], settings, capture=False)
        print('The volume and OpenTofu state were not removed. Observe the next plan.')


if __name__ == '__main__':
    try:
        main()
    except (ValueError, OSError, subprocess.CalledProcessError) as error:
        print('ERROR: ' + str(error), file=sys.stderr)
        sys.exit(1)
