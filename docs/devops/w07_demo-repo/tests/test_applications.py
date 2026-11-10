from pathlib import Path
import unittest
import yaml

ROOT = Path(__file__).resolve().parents[1]
class ApplicationContract(unittest.TestCase):
    def test_source_target_values_and_initial_manual_policy(self):
        path = ROOT / 'argocd/applications.yaml'
        self.assertTrue(path.is_file(), 'Create argocd/applications.yaml')
        docs = list(yaml.safe_load_all(path.read_text()))
        self.assertEqual(len(docs), 2)
        for d, env in zip(docs, ['staging', 'production-like']):
            self.assertEqual(d['kind'], 'Application')
            self.assertEqual(d['metadata'], {'name': 'api-' + env, 'namespace': 'argocd'})
            s = d['spec']; source = s['source']
            self.assertEqual(s['project'], 'week08')
            self.assertEqual(source['repoURL'], 'git://git.gitops-system.svc.cluster.local/course.git')
            self.assertEqual(source['targetRevision'], 'main')
            self.assertEqual(source['path'], 'chart')
            self.assertEqual(source['helm']['releaseName'], 'api')
            self.assertEqual(source['helm']['valueFiles'], [f'values-{env}.yaml'])
            self.assertEqual(s['destination'], {'server': 'https://kubernetes.default.svc', 'namespace': env})
            self.assertNotIn('automated', s.get('syncPolicy', {}), 'Observe first, enable automatic sync later')
