import importlib.util
import json
from pathlib import Path
import socket
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]


class LabGuards(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = ROOT / 'lab.py'
        assert path.exists(), 'Missing implementation: lab.py'
        spec = importlib.util.spec_from_file_location('week09_lab', path)
        cls.lab = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.lab)

    def test_copied_settings_rejected(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            (root / '.local').mkdir()
            (root / '.local/settings.json').write_text(json.dumps({'root': '/different/workspace'}))
            with self.assertRaisesRegex(ValueError, 'copied|Copied'):
                self.lab.load_settings(root)

    def test_saved_plan_path_must_be_inside_local_directory(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td).resolve()
            local = root / '.local'
            local.mkdir()
            self.assertTrue(self.lab.path_is_within(local / 'initial.tfplan', local))
            self.assertFalse(self.lab.path_is_within(root / 'foreign.tfplan', local))

    def test_wrong_label_rejected(self):
        with self.assertRaisesRegex(ValueError, 'label'):
            self.lab.assert_owned({'Config': {'Labels': {'devops.lab_id': 'other'}}}, {'lab_id': 'abcd1234'})

    def test_correct_label_accepted(self):
        self.lab.assert_owned({'Config': {'Labels': {'devops.lab_id': 'abcd1234'}}}, {'lab_id': 'abcd1234'})

    def test_occupied_port_rejected(self):
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0));sock.listen()
            with self.assertRaises(OSError):
                self.lab.check_port(sock.getsockname()[1])

    def test_foreign_state_rejected(self):
        state = {'resources': [{'type': 'docker_container', 'instances': [
            {'attributes': {'labels': [{'label': 'devops.lab_id', 'value': 'other'}],
                            'name': 'devops09-other-api'}}]}]}
        self.assertTrue(hasattr(self.lab, 'assert_state_owned'), 'Missing state ownership guard')
        with self.assertRaisesRegex(ValueError, 'state|State'):
            self.lab.assert_state_owned(state, {'lab_id': 'abcd1234'})

    def test_cli_numeric_plan_input_can_be_serialized_as_text(self):
        settings = {'lab_id': 'abcd1234', 'docker_host': 'unix:///local',
                    'api_image_id': 'sha256:a', 'gateway_image_id': 'sha256:b', 'host_port': 18090}
        plan = {'variables': {k: {'value': str(v)} for k, v in settings.items()}}
        self.lab.assert_plan_owned(plan, settings)

    def test_foreign_saved_plan_rejected(self):
        settings = {'lab_id': 'abcd1234', 'docker_host': 'unix:///local',
                    'api_image_id': 'sha256:a', 'gateway_image_id': 'sha256:b', 'host_port': 18090}
        plan = {'variables': {k: {'value': v} for k, v in settings.items()}}
        plan['variables']['lab_id']['value'] = 'other'
        self.assertTrue(hasattr(self.lab, 'assert_plan_owned'), 'Missing plan ownership guard')
        with self.assertRaisesRegex(ValueError, 'plan|Plan'):
            self.lab.assert_plan_owned(plan, settings)

    def test_target_arguments_take_precedence(self):
        settings = {'lab_id': 'abcd1234', 'docker_host': 'unix:///local',
                    'api_image_id': 'sha256:a', 'gateway_image_id': 'sha256:b', 'host_port': 18090}
        self.assertTrue(hasattr(self.lab, 'target_args'), 'Missing pinned CLI target arguments')
        self.assertIn('-var=lab_id=abcd1234', self.lab.target_args(settings))
        self.assertIn('-var=docker_host=unix:///local', self.lab.target_args(settings))

    def test_empty_state_does_not_get_fake_probe_success(self):
        with self.assertRaises(ValueError):
            self.lab.assert_owned({'Config': {}}, {'lab_id': 'abcd1234'})


if __name__ == '__main__':
    unittest.main()
