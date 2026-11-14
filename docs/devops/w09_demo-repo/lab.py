#!/usr/bin/env python3
"""Week10 lab helper. Docker provides the boundary; Ansible manages only /runtime."""
import argparse
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parent
SETTINGS = ROOT / '.local/settings.json'


def owned(labels, lab_id):
    if (labels or {}).get('devops.lab_id') != lab_id:
        raise ValueError('Ownership label mismatch: refusing operation')


def check_root(settings, root):
    if settings['root'] != str(root.resolve()):
        raise ValueError('Copied/moved .local settings: use a fresh work copy without .local')


def validate_message(message):
    if not 1 <= len(message) <= 120:
        raise ValueError('message must contain 1..120 characters')
    return message


def docker(settings, *args, capture=False, check=True):
    env = dict(os.environ)
    for key in ('DOCKER_CONTEXT', 'DOCKER_HOST', 'DOCKER_TLS_VERIFY', 'DOCKER_CERT_PATH'):
        env.pop(key, None)
    return subprocess.run(['docker', '--host', settings['docker_host'], *args],
                          env=env, text=True, capture_output=capture, check=check)


def load():
    if not SETTINGS.exists():
        raise ValueError('Run python3 lab.py prepare first')
    settings = json.loads(SETTINGS.read_text())
    check_root(settings, ROOT)
    daemon = docker(settings, 'info', '--format', '{{.ID}}', capture=True).stdout.strip()
    if daemon != settings['daemon_id']:
        raise ValueError('Docker daemon changed: refusing operation')
    return settings


def inspect(settings, kind, name):
    result = docker(settings, kind, 'inspect', name, capture=True, check=False)
    if result.returncode:
        # Inspect failure must not be mistaken for absence after a daemon error.
        listing = docker(settings, kind, 'ls', '--format', '{{.Name}}' if kind == 'volume' else '{{.Names}}', capture=True)
        if name in listing.stdout.splitlines():
            raise ValueError('Existing object cannot be inspected')
        return None
    obj = json.loads(result.stdout)[0]
    owned(obj.get('Labels') if kind == 'volume' else obj['Config'].get('Labels'), settings['lab_id'])
    return obj


def target(settings):
    obj = inspect(settings, 'container', settings['container'])
    if obj is None or not obj['State']['Running']:
        raise ValueError('Lab container is not running; run prepare')
    return obj


def inside(settings, *args, capture=False, check=True):
    obj = target(settings)
    return docker(settings, 'exec', '--workdir', '/workspace', obj['Id'], *args, capture=capture, check=check)


def request(settings, path):
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    try:
        response = opener.open(f'http://127.0.0.1:{settings["port"]}{path}', timeout=3)
    except urllib.error.HTTPError as exc:
        response = exc
    with response:
        return {'status': response.status, 'body': json.load(response)}


def prepare(port):
    if SETTINGS.exists():
        s = load()
    else:
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', port))
        if SETTINGS.parent.exists() and any(SETTINGS.parent.iterdir()):
            raise ValueError('Nonempty .local without settings; inspect before reusing')
        host = os.environ.get('DOCKER_HOST')
        if not host:
            info = subprocess.run(['docker', 'context', 'inspect'], text=True, capture_output=True, check=True)
            host = json.loads(info.stdout)[0]['Endpoints']['docker']['Host']
        if not host.startswith('unix://'):
            raise ValueError('Use a local Unix-socket Docker daemon (Linux, WSL2, macOS)')
        lab_id = secrets.token_hex(4)
        prefix = 'devops10-' + lab_id
        s = dict(root=str(ROOT), lab_id=lab_id, docker_host=host, port=port,
                 container=prefix+'-service', volume=prefix+'-runtime', image=prefix+':tools')
        s['daemon_id'] = docker(s, 'info', '--format', '{{.ID}}', capture=True).stdout.strip()
        SETTINGS.parent.mkdir(mode=0o700, exist_ok=True)
        SETTINGS.write_text(json.dumps(s, indent=2)+'\n')
    obj = inspect(s, 'container', s['container'])
    if obj:
        if not obj['State']['Running']:
            docker(s, 'start', obj['Id'])
    else:
        docker(s, 'build', '--label', 'devops.lab_id='+s['lab_id'], '-t', s['image'], str(ROOT))
        volume = inspect(s, 'volume', s['volume'])
        if volume is None:
            docker(s, 'volume', 'create', '--label', 'devops.lab_id='+s['lab_id'], s['volume'])
        docker(s, 'run', '-d', '--name', s['container'], '--label', 'devops.lab_id='+s['lab_id'],
               '--publish', f'127.0.0.1:{s["port"]}:8080', '--memory', '512m',
               '--mount', f'type=bind,src={ROOT},dst=/workspace,readonly',
               '--mount', f'type=volume,src={s["volume"]},dst=/runtime', s['image'])
    for _ in range(30):
        try:
            if request(s, '/ready')['status'] == 200:
                print(json.dumps({'prepared': True, 'url': f'http://127.0.0.1:{s["port"]}',
                                  'note': 'No Ansible configuration applied'}, indent=2));return
        except (OSError, ValueError):
            pass
        time.sleep(1)
    raise ValueError('Process did not become ready; inspect container logs')


def desired():
    return json.loads((ROOT/'vars/desired.json').read_text())


def probe(settings):
    target(settings)
    expected = desired()
    result = request(settings, '/api/info')
    assert result['status'] == 200, result
    for key in ('message', 'environment', 'log_level'):
        assert result['body'].get(key) == expected['service_'+key], result
    print(json.dumps({'result': 'PASS', **result}, ensure_ascii=False, indent=2))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    sub = parser.add_subparsers(dest='cmd', required=True)
    p = sub.add_parser('prepare');p.add_argument('--port', type=int, default=18010)
    p = sub.add_parser('ansible');p.add_argument('args', nargs=argparse.REMAINDER)
    sub.add_parser('inventory')
    p = sub.add_parser('request');p.add_argument('path', choices=['/ready', '/api/info'])
    for cmd in ('probe', 'inspect', 'diagnose', 'reload', 'cleanup', 'append-demo', 'mode-drift', 'inject-missing-notify', 'restore-notify'):
        sub.add_parser(cmd)
    p = sub.add_parser('set');p.add_argument('--message');p.add_argument('--log-level')
    p = sub.add_parser('drift');p.add_argument('--message', default='Kezi elteres')
    args = parser.parse_args()
    if args.cmd == 'prepare':
        if not 1024 <= args.port <= 65535:raise ValueError('port must be 1024..65535')
        prepare(args.port);return
    if args.cmd == 'set':
        data = desired()
        if args.message is not None:data['service_message'] = validate_message(args.message)
        if args.log_level is not None:data['service_log_level'] = args.log_level
        (ROOT/'vars/desired.json').write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n')
        print('Source variables updated; runtime unchanged');return
    if args.cmd in ('inject-missing-notify', 'restore-notify'):
        path = ROOT/'tasks/configure.yml';backup = ROOT/'.local/configure.before-break.yml'
        load()
        if args.cmd == 'inject-missing-notify':
            text = path.read_text();line = '  notify: Reload service\n'
            if text.count(line) != 1 or backup.exists():raise ValueError('Expected one exact notify line and no pending backup')
            backup.write_text(text);path.write_text(text.replace(line, ''))
        else:
            if not backup.exists():raise ValueError('No pending exercise backup')
            expected = backup.read_text().replace('  notify: Reload service\n', '')
            if path.read_text() != expected:raise ValueError('Task edited since injection; restore notify manually and inspect diff')
            path.write_text(backup.read_text());backup.unlink()
        print('Only source changed; no apply/reload');return
    s = load()
    if args.cmd == 'ansible':
        if not args.args or args.args[0] not in ('site.yml', 'verify.yml'):
            raise ValueError('Usage: ansible site.yml|verify.yml [Ansible options]')
        result = inside(s, 'ansible-playbook', '-i', 'inventory.ini', *args.args, check=False)
        raise SystemExit(result.returncode)
    if args.cmd == 'inventory':inside(s, 'ansible-inventory', '-i', 'inventory.ini', '--graph')
    elif args.cmd == 'request':
        result=request(s,args.path);print(json.dumps(result,ensure_ascii=False,indent=2))
        if result['status'] != 200:raise SystemExit(1)
    elif args.cmd == 'probe':probe(s)
    elif args.cmd in ('inspect', 'diagnose'):
        obj=target(s)
        print(json.dumps({'container':obj['Name'],'id':obj['Id'],'ports':obj['NetworkSettings']['Ports'],'desired':desired()},ensure_ascii=False,indent=2),flush=True)
        inside(s, 'python', '-c', 'from pathlib import Path; p=Path("/runtime/config/service.json"); print("DISK:",p.read_text() if p.exists() else "MISSING"); print("MODE:",oct(p.stat().st_mode & 0o777) if p.exists() else "MISSING")')
        print('ACTIVE:',json.dumps(request(s,'/api/info'),ensure_ascii=False),flush=True)
        if args.cmd == 'diagnose':docker(s,'logs','--tail','15',obj['Id'])
    elif args.cmd == 'reload':
        inside(s,'python','-c','import os,signal; os.kill(1,signal.SIGHUP)')
        print('Explicit recovery reload requested; verify the result')
    elif args.cmd == 'drift':
        inside(s,'python','-c','import json,sys; from pathlib import Path; p=Path("/runtime/config/service.json"); d=json.loads(p.read_text()); d["message"]=sys.argv[1]; p.write_text(json.dumps(d)+chr(10))',validate_message(args.message))
        print('Disk changed externally; active configuration unchanged until reload')
    elif args.cmd == 'append-demo':
        text='''- name: Observe a hidden append\n  hosts: service\n  gather_facts: false\n  tasks:\n    - name: Append despite reporting no change\n      ansible.builtin.shell: echo configured >> /runtime/append.log\n      changed_when: false\n'''
        inside(s,'python','-c','import sys; from pathlib import Path; Path("/runtime/append.yml").write_text(sys.argv[1])',text)
        inside(s,'ansible-playbook','-i','/workspace/inventory.ini','/runtime/append.yml')
        inside(s,'python','-c','from pathlib import Path; print("ACTUAL LINES:",len(Path("/runtime/append.log").read_text().splitlines()))')
    elif args.cmd == 'mode-drift':
        inside(s,'python','-c','from pathlib import Path; Path("/runtime/config/service.json").chmod(0o600)')
        print('File mode changed externally to 0600; content and active configuration unchanged')
    elif args.cmd == 'cleanup':
        obj=inspect(s,'container',s['container']);volume=inspect(s,'volume',s['volume'])
        if obj:docker(s,'rm','-f',obj['Id'])
        if volume:docker(s,'volume','rm',s['volume'])
        print('Own container and runtime volume removed. Source and settings retained.')


if __name__ == '__main__':
    try:main()
    except (ValueError, OSError, AssertionError, subprocess.CalledProcessError) as exc:
        print('ERROR:',exc,file=sys.stderr);sys.exit(1)
