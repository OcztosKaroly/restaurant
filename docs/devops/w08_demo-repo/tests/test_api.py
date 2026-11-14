import importlib.util
import json
from pathlib import Path
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


class ApiContract(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        path = ROOT / 'app/server.py'
        assert path.exists(), 'Missing implementation: app/server.py'
        spec = importlib.util.spec_from_file_location('week09_api', path)
        cls.module = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(cls.module)

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.start()

    def start(self):
        self.server = self.module.make_server('127.0.0.1', 0, Path(self.tmp.name), 'hello', 'test')
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.url = f'http://127.0.0.1:{self.server.server_port}'

    def stop(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()

    def tearDown(self):
        self.stop()
        self.tmp.cleanup()

    def request(self, path, method='GET'):
        req = urllib.request.Request(self.url + path, data=b'' if method == 'POST' else None, method=method)
        try:
            with urllib.request.urlopen(req, timeout=3) as response:
                return response.status, json.load(response)
        except urllib.error.HTTPError as error:
            return error.code, json.load(error)

    def test_health_and_identity(self):
        self.assertEqual(self.request('/health'), (200, {'status': 'ok'}))
        status, body = self.request('/api/info')
        self.assertEqual(status, 200)
        self.assertEqual((body['message'], body['environment']), ('hello', 'test'))
        self.assertTrue(body['instance'])

    def test_get_does_not_increment(self):
        self.assertEqual(self.request('/api/visits'), (200, {'visits': 0}))
        self.assertEqual(self.request('/api/visits'), (200, {'visits': 0}))

    def test_post_increments_and_survives_restart(self):
        self.assertEqual(self.request('/api/visits', 'POST'), (200, {'visits': 1}))
        self.stop()
        self.start()
        self.assertEqual(self.request('/api/visits'), (200, {'visits': 1}))
        self.assertEqual(self.request('/api/visits', 'POST'), (200, {'visits': 2}))

    def test_unknown_route_and_wrong_method(self):
        self.assertEqual(self.request('/missing')[0], 404)
        self.assertEqual(self.request('/api/info', 'POST')[0], 405)

    def test_bad_persistent_data_is_not_silently_reset(self):
        (Path(self.tmp.name) / 'visits.json').write_text('not-json')
        with self.assertRaises(ValueError):
            self.module.make_server('127.0.0.1', 0, Path(self.tmp.name), 'hello', 'test')


if __name__ == '__main__':
    unittest.main()
