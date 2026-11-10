import os
from pathlib import Path
import subprocess
import sys
import unittest
ROOT = Path(__file__).resolve().parents[1]
class TargetGuardrails(unittest.TestCase):
    def invoke(self, *args, **env):
        return subprocess.run([sys.executable, 'lab.py', *args], cwd=ROOT,
                              env=dict(os.environ, **env), capture_output=True, text=True)
    def test_unrelated_cluster_name_rejected_before_tools(self):
        result = self.invoke('bootstrap', CLUSTER_NAME='production')
        self.assertEqual(result.returncode, 2)
        self.assertIn('Refusing cluster', result.stderr)
    def test_context_override_is_rejected_before_cluster_access(self):
        for flag in ['--context=production', '--kubeconfig=/tmp/other', '--kube-context=production']:
            r = self.invoke('k', flag, 'get', 'pods')
            self.assertEqual(r.returncode, 2)
            self.assertIn('override', r.stderr)
    def test_server_side_apply_is_not_a_target_override(self):
        r = self.invoke("k", "apply", "--server-side", "--dry-run=server", "-f", "missing.yaml")
        self.assertNotIn("override", r.stderr)

    def test_cleanup_needs_exact_confirmation(self):
        r = self.invoke('cleanup')
        self.assertEqual(r.returncode, 2)
        self.assertIn('--confirm', r.stderr)
