#!/usr/bin/env python3
"""Local week08 infrastructure. All Kubernetes/Helm calls use a private kubeconfig."""
import hashlib
import json
import os
from pathlib import Path
import re
import shlex
import shutil
import socket
import subprocess
import sys
import time
import urllib.request

ROOT = Path(__file__).resolve().parent
LOCAL = ROOT / '.local'
STATE = LOCAL / 'state.json'
ARGO_VERSION = 'v3.5.3'
NODE_IMAGE = 'kindest/node:v1.34.11@sha256:44e222ee2132dab25ff87301682f89eb82c7880ea3a1bf543bfe9708fd08d67d'


def fail(message):
    print(message, file=sys.stderr)
    raise SystemExit(2)


def tool(name):
    path = os.environ.get(name.upper() + '_BIN')
    if not path:
        local = ROOT / '.tools' / name
        path = str(local) if local.is_file() else shutil.which(name)
    if not path:
        fail(f'Missing {name}; see README.md')
    return path


def name():
    stored = json.loads(STATE.read_text())['cluster'] if STATE.exists() else None
    chosen = os.environ.get('CLUSTER_NAME', stored or 'devops08')
    if not re.fullmatch(r'devops08(?:-audit-[a-z0-9]+)?', chosen):
        fail('Refusing cluster outside the week08 lab: ' + chosen)
    if stored and chosen != stored:
        fail('Cluster name differs from this working copy state')
    return chosen


def run(args, capture=False, timeout=180, check=True, **kwargs):
    print('+ ' + shlex.join(map(str, args)), flush=True, file=sys.stderr)
    result = subprocess.run(list(map(str, args)), cwd=ROOT, text=True,
                            stdout=subprocess.PIPE if capture else None,
                            timeout=timeout, check=check, **kwargs)
    return result.stdout if capture else result.returncode


def guarded(args):
    forbidden = {'--context', '--kubeconfig', '--kube-context', '--server', '--token',
                 '--certificate-authority', '--client-certificate', '--client-key', '--as', '--as-group',
                 '--kube-apiserver', '--kube-token', '--kube-as-user', '--kube-as-group',
                 '--insecure-skip-tls-verify'}
    if any(a.split('=', 1)[0] in forbidden for a in args):
        fail('Context/credentials override is not allowed in lab wrappers')
    if not (LOCAL / 'kubeconfig').exists():
        fail('Run bootstrap in this working copy first')


def kargs(args):
    guarded(args)
    return [tool('kubectl'), '--kubeconfig', LOCAL / 'kubeconfig', '--context', 'kind-' + name(), *args]


def k(*args, **kwargs):
    return run(kargs(list(args)), **kwargs)


def hargs(args):
    guarded(args)
    return [tool('helm'), '--kubeconfig', LOCAL / 'kubeconfig', '--kube-context', 'kind-' + name(), *args]


def apply(obj):
    k('apply', '-f', '-', input=json.dumps(obj))


def bootstrap():
    cluster = name()
    for binary in ('docker', 'git', 'kind', 'kubectl', 'helm'):
        tool(binary)
    existing = run([tool('kind'), 'get', 'clusters'], capture=True).splitlines()
    if cluster in existing or STATE.exists() or (ROOT / '.git').exists():
        fail('Use a fresh working copy and a free lab cluster name; existing state is not overwritten')
    LOCAL.mkdir(mode=0o700, exist_ok=True)
    (LOCAL / 'git').mkdir(exist_ok=True)
    bare = LOCAL / 'git/course.git'
    run(['git', 'init', '--bare', bare])
    run(['git', '-C', bare, 'symbolic-ref', 'HEAD', 'refs/heads/main'])
    run(['git', 'init', '.'])
    run(['git', 'symbolic-ref', 'HEAD', 'refs/heads/main'])
    run(['git', 'config', 'user.name', 'Week08 local lab'])
    run(['git', 'config', 'user.email', 'week08@example.invalid'])
    run(['git', 'add', '.'])
    run(['git', 'commit', '-m', 'Initial classroom working copy'])
    run(['git', 'remote', 'add', 'origin', bare])
    run(['git', 'push', '-u', 'origin', 'main'])
    STATE.write_text(json.dumps({'cluster': cluster, 'created_by': 'week08-lab'}, indent=2))
    config = {'kind': 'Cluster', 'apiVersion': 'kind.x-k8s.io/v1alpha4',
              'nodes': [{'role': 'control-plane', 'extraMounts': [
                  {'hostPath': str(LOCAL / 'git'), 'containerPath': '/week08-git', 'readOnly': True}]}]}
    (LOCAL / 'kind.json').write_text(json.dumps(config))
    run([tool('kind'), 'create', 'cluster', '--name', cluster, '--config', LOCAL / 'kind.json',
         '--kubeconfig', LOCAL / 'kubeconfig', '--image', NODE_IMAGE, '--wait', '180s'], timeout=600)
    (LOCAL / 'kubeconfig').chmod(0o600)
    run([tool('docker'), 'build', '-f', 'Dockerfile.git', '-t', 'week08-git:local', '.'], timeout=600)
    run([tool('kind'), 'load', 'docker-image', '--name', name(), 'week08-git:local'], timeout=180)
    for ns in ('helm-lab', 'staging', 'production-like', 'argocd', 'gitops-system'):
        apply({'apiVersion': 'v1', 'kind': 'Namespace', 'metadata': {'name': ns}})
    apply({'apiVersion': 'apps/v1', 'kind': 'Deployment',
           'metadata': {'name': 'git', 'namespace': 'gitops-system'},
           'spec': {'replicas': 1, 'selector': {'matchLabels': {'app': 'git'}},
                    'template': {'metadata': {'labels': {'app': 'git'}}, 'spec': {
                        'securityContext': {'runAsUser': 1000, 'runAsGroup': 1000},
                        'containers': [{'name': 'git', 'image': 'week08-git:local', 'imagePullPolicy': 'Never',
                                        'command': ['git'], 'args': ['-c', 'safe.directory=*', 'daemon',
                                            '--reuseaddr', '--base-path=/srv/git', '--export-all',
                                            '--verbose', '--listen=0.0.0.0', '/srv/git'],
                                        'ports': [{'containerPort': 9418}],
                                        'readinessProbe': {'tcpSocket': {'port': 9418}, 'periodSeconds': 2},
                                        'volumeMounts': [{'name': 'repos', 'mountPath': '/srv/git', 'readOnly': True}]}],
                        'volumes': [{'name': 'repos', 'hostPath': {'path': '/week08-git', 'type': 'Directory'}}]}}}})
    apply({'apiVersion': 'v1', 'kind': 'Service', 'metadata': {'name': 'git', 'namespace': 'gitops-system'},
           'spec': {'selector': {'app': 'git'}, 'ports': [{'port': 9418, 'targetPort': 9418}]}})
    k('-n', 'gitops-system', 'rollout', 'status', 'deployment/git', '--timeout=180s', timeout=200)
    images()
    install_argo()
    print('READY: private cluster, local Git remote, v1/v2 images and Argo CD. No Application deployed yet.')


def images():
    name()
    guarded([])
    for version in ('v1', 'v2'):
        run([tool('docker'), 'build', '--build-arg', 'APP_VERSION=' + version,
             '-t', 'week08-api:' + version, '.'], timeout=600)
        run([tool('kind'), 'load', 'docker-image', '--name', name(), 'week08-api:' + version], timeout=180)
    identities = run([tool('docker'), 'image', 'inspect', 'week08-api:v1', 'week08-api:v2',
                      '--format', '{{json .}}'], capture=True)
    (LOCAL / 'images.jsonl').write_text(identities)


def preload(image):
    run([tool('docker'), 'pull', image], timeout=600)
    run([tool('kind'), 'load', 'docker-image', '--name', name(), image], timeout=240)


def install_argo():
    target = LOCAL / 'argocd-install.yaml'
    url = f'https://raw.githubusercontent.com/argoproj/argo-cd/{ARGO_VERSION}/manifests/install.yaml'
    if not target.exists():
        with urllib.request.urlopen(url, timeout=60) as response:
            target.write_bytes(response.read())
    expected = (ROOT / 'argocd/install.sha256').read_text().strip()
    if hashlib.sha256(target.read_bytes()).hexdigest() != expected:
        fail('Argo CD install manifest checksum mismatch')
    for image in sorted(set(re.findall(r'^\s+image: (\S+)$', target.read_text(), re.M))):
        preload(image)
    # Local classroom override: use the images already loaded into the kind node.
    local_manifest = LOCAL / 'argocd-local.yaml'
    local_manifest.write_text(target.read_text().replace('imagePullPolicy: Always', 'imagePullPolicy: IfNotPresent'))
    k('apply', '--server-side', '-n', 'argocd', '-f', str(local_manifest), timeout=240)
    for resource in ('deployment/argocd-repo-server', 'deployment/argocd-server',
                     'deployment/argocd-redis', 'statefulset/argocd-application-controller'):
        k('-n', 'argocd', 'rollout', 'status', resource, '--timeout=300s', timeout=330)
    k('apply', '-f', 'argocd/project.yaml')


def publish(message):
    if not STATE.exists():
        fail('Bootstrap first')
    remote = run(['git', 'remote', 'get-url', 'origin'], capture=True).strip()
    if Path(remote).resolve() != (LOCAL / 'git/course.git').resolve():
        fail('Refusing push to a nonlocal remote')
    run(['git', 'add', '--', 'chart', 'argocd/applications.yaml'])
    run(['git', 'diff', '--cached', '--stat'])
    run(['git', 'commit', '-m', message])
    run(['git', 'push', 'origin', 'main'])
    print('Published local revision: ' + run(['git', 'rev-parse', 'HEAD'], capture=True).strip())


def app_name(env):
    if env not in ('staging', 'production-like'):
        fail('Choose staging or production-like')
    return 'api-' + env


def refresh(env):
    k('-n', 'argocd', 'annotate', 'application', app_name(env),
      'argocd.argoproj.io/refresh=hard', '--overwrite')


def sync(env):
    # A manual operation request, not an automated policy toggle.
    k('-n', 'argocd', 'patch', 'application', app_name(env), '--type=merge',
      '-p', json.dumps({'operation': {'sync': {'prune': False}}}))


def wait_app(env, revision):
    app = app_name(env)
    deadline = time.monotonic() + 180
    while time.monotonic() < deadline:
        data = json.loads(k('-n', 'argocd', 'get', 'application', app, '-o', 'json', capture=True))
        s = data.get('status', {})
        if (not data.get('metadata', {}).get('annotations', {}).get('argocd.argoproj.io/refresh') and
                s.get('operationState', {}).get('phase') != 'Running' and
                s.get('sync', {}).get('status') == 'Synced' and
                s.get('health', {}).get('status') == 'Healthy' and
                s.get('sync', {}).get('revision') == revision):
            k('-n', env, 'rollout', 'status', 'deployment/api', '--timeout=90s')
            print(json.dumps({'application': app, 'revision': revision, 'sync': 'Synced', 'health': 'Healthy'}))
            return
        time.sleep(2)
    fail('Timed out: inspect Application conditions, Deployment and Pod events; no success inferred')


def probe(env, version):
    if env not in ('helm-lab', 'staging', 'production-like') or version not in ('v1', 'v2'):
        fail('probe needs helm-lab|staging|production-like and v1|v2')
    # Service DNS is exercised from an existing Pod; this is not a port-forward to a chosen Pod.
    client = "import urllib.request; print(urllib.request.urlopen('http://api:8080/', timeout=5).read().decode())"
    data = json.loads(k('-n', env, 'exec', 'deployment/api', '--', 'python', '-c', client, capture=True))
    expected_message = 'staging' if env == 'helm-lab' else env
    if data.get('version') != version or data.get('message') != expected_message:
        fail('HTTP contract failed: ' + json.dumps(data))
    print(json.dumps(data))


def observe(label):
    if not re.fullmatch(r'[a-z0-9-]+', label):
        fail('Use a simple report label')
    folder = ROOT / 'reports' / label
    folder.mkdir(parents=True, exist_ok=True)
    (folder / 'time.txt').write_text(time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime()))
    for ns in ('helm-lab', 'staging', 'production-like'):
        (folder / (ns + '.json')).write_text(k('-n', ns, 'get', 'deployment,pods,service', '-o', 'json', capture=True))
        (folder / (ns + '-events.txt')).write_text(k('-n', ns, 'get', 'events', '--sort-by=.metadata.creationTimestamp', capture=True))
    (folder / 'applications.json').write_text(k('-n', 'argocd', 'get', 'applications', '-o', 'json', capture=True))
    (folder / 'source.txt').write_text(run(['git', 'rev-parse', 'HEAD'], capture=True))
    print(folder)


def main():
    os.chdir(ROOT)
    cmd, *args = sys.argv[1:] or ['help']
    name()  # Reject foreign targets before running any external command.
    if cmd == 'k':
        streaming = 'port-forward' in args or '--watch' in args or '-w' in args
        return run(kargs(args), check=False, timeout=None if streaming else 180)
    if cmd == 'helm':
        return run(hargs(args), check=False)
    if cmd == 'bootstrap' and not args:
        bootstrap()
    elif cmd == 'images' and not args:
        images()
    elif cmd == 'install-argo' and not args:
        install_argo()
    elif cmd == 'publish' and len(args) == 1:
        publish(args[0])
    elif cmd in ('refresh', 'sync') and len(args) == 1:
        {'refresh': refresh, 'sync': sync}[cmd](args[0])
    elif cmd == 'wait' and len(args) == 2:
        wait_app(*args)
    elif cmd == 'probe' and len(args) == 2:
        probe(*args)
    elif cmd == 'observe' and len(args) == 1:
        observe(args[0])
    elif cmd == 'cleanup':
        if args != ['--confirm', name()] or not STATE.exists():
            fail('cleanup requires owned state and --confirm ' + name())
        run([tool('kind'), 'delete', 'cluster', '--name', name(), '--kubeconfig', LOCAL / 'kubeconfig'])
        print('Removed only this lab cluster. Local sources, images and reports remain.')
    else:
        print('Usage: python3 lab.py bootstrap | images | install-argo | k ... | helm ...\n'
              '  publish "message" | refresh ENV | sync ENV | wait ENV COMMIT\n'
              '  probe ENV v1|v2 | observe LABEL | cleanup --confirm CLUSTER')
        return 0 if cmd == 'help' else 2
    return 0

if __name__ == '__main__':
    try:
        sys.exit(main())
    except (subprocess.CalledProcessError, subprocess.TimeoutExpired, OSError) as error:
        print(str(error), file=sys.stderr)
        sys.exit(1)
