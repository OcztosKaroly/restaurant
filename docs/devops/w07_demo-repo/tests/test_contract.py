"""Behavioral contracts for the chart and teaching API. Run from the lab root."""
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import time
import unittest
import urllib.error
import urllib.request
import yaml

ROOT = Path(__file__).resolve().parents[1]
HELM = os.environ.get('HELM_BIN', 'helm')

class ChartContract(unittest.TestCase):
    def render(self, environment):
        result = subprocess.run([HELM, 'template', 'api', 'chart', '-n', environment,
                                 '-f', f'chart/values-{environment}.yaml'],
                                cwd=ROOT, text=True, capture_output=True)
        self.assertEqual(result.returncode, 0, result.stderr)
        return {d['kind']: d for d in yaml.safe_load_all(result.stdout) if d}

    def test_both_environments_have_working_service_route_and_distinct_config(self):
        for env, count in [('staging', 2), ('production-like', 3)]:
            with self.subTest(environment=env):
                docs = self.render(env)
                self.assertIn('Deployment', docs, 'Create chart/templates/workload.yaml')
                self.assertIn('Service', docs)
                dep, svc = docs['Deployment'], docs['Service']
                self.assertEqual(dep['metadata']['name'], 'api')
                self.assertEqual(svc['metadata']['name'], 'api')
                self.assertEqual(dep['spec']['replicas'], count)
                pod = dep['spec']['template']
                self.assertEqual(svc['spec']['selector'], dep['spec']['selector']['matchLabels'])
                self.assertTrue(all(pod['metadata']['labels'][k] == v
                                    for k, v in svc['spec']['selector'].items()))
                c = pod['spec']['containers'][0]
                values = yaml.safe_load((ROOT / f'chart/values-{env}.yaml').read_text())
                self.assertEqual(c['image'], 'week08-api:' + values['image']['tag'])
                self.assertEqual(c['imagePullPolicy'], 'Never')
                port = c['ports'][0]
                self.assertEqual(port['containerPort'], 8080)
                self.assertEqual(svc['spec']['ports'][0]['targetPort'], port['name'])
                self.assertEqual(c['readinessProbe']['httpGet'], {'path': '/readyz', 'port': port['name']})
                self.assertIn({'name': 'MESSAGE', 'value': env}, c['env'])
                self.assertEqual(dep['spec']['strategy']['rollingUpdate']['maxUnavailable'], 0)

    def test_helm_value_override_changes_actual_workload_image(self):
        r = subprocess.run([HELM, 'template', 'api', 'chart', '--set', 'image.tag=missing'],
                           cwd=ROOT, text=True, capture_output=True, check=True)
        deployments = [d for d in yaml.safe_load_all(r.stdout) if d and d['kind'] == 'Deployment']
        self.assertEqual(len(deployments), 1, 'Chart must create exactly one Deployment')
        self.assertEqual(deployments[0]['spec']['template']['spec']['containers'][0]['image'], 'week08-api:missing')

class ApiContract(unittest.TestCase):
    def test_http_response_identifies_build_and_environment_and_rejects_unknown_path(self):
        self.assertTrue((ROOT / 'app.py').is_file(), 'Create teaching API')
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0)); port = sock.getsockname()[1]
        p = subprocess.Popen([sys.executable, 'app.py'], cwd=ROOT,
                             env=dict(os.environ, PORT=str(port), APP_VERSION='v2', MESSAGE='test'),
                             stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            for attempt in range(50):
                try:
                    with urllib.request.urlopen(f'http://127.0.0.1:{port}/', timeout=1) as r:
                        data = json.load(r)
                    break
                except OSError:
                    time.sleep(.05)
            else:
                self.fail('API did not start')
            self.assertEqual(data['version'], 'v2'); self.assertEqual(data['message'], 'test')
            self.assertTrue(data['pod'])
            with urllib.request.urlopen(f'http://127.0.0.1:{port}/readyz') as r:
                self.assertEqual(r.status, 200)
            with self.assertRaises(urllib.error.HTTPError) as error:
                urllib.request.urlopen(f'http://127.0.0.1:{port}/unknown')
            self.assertEqual(error.exception.code, 404)
        finally:
            p.terminate(); p.wait(timeout=5)

if __name__ == '__main__':
    unittest.main()
