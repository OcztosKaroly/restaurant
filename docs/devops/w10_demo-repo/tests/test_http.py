import json,os,socket,subprocess,sys,tempfile,time,unittest
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError,URLError

def freeport():
    with socket.socket() as s:s.bind(('127.0.0.1',0));return s.getsockname()[1]
def fetch(url,headers=None):
    try:
        with urlopen(Request(url,headers=headers or {}),timeout=3) as r:return r.status,r.read(),r.headers
    except HTTPError as r:return r.code,r.read(),r.headers

class HTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.work=tempfile.TemporaryDirectory();cls.cfg=Path(cls.work.name)/'runtime.json'
        cls.write_config(200);cls.api_port=freeport();cls.cat_port=freeport();cls.procs=[]
        for role,port in [('catalog',cls.cat_port),('api',cls.api_port)]:
            env=dict(os.environ,ROLE=role,PORT=str(port),CONFIG_PATH=str(cls.cfg),CATALOG_URL=f'http://127.0.0.1:{cls.cat_port}',TRACE_EXPORT='off')
            p=subprocess.Popen([sys.executable,'-m','app.server'],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.PIPE);cls.procs.append(p)
            for _ in range(60):
                if p.poll() is not None:raise RuntimeError(p.stderr.read().decode())
                try:
                    if fetch(f'http://127.0.0.1:{port}/healthz')[0]==200:break
                except URLError:pass
                time.sleep(.1)
            else:raise RuntimeError('server not ready')
        cls.base=f'http://127.0.0.1:{cls.api_port}'
    @classmethod
    def write_config(cls,timeout):
        cls.cfg.write_text(json.dumps(dict(release='test',api_timeout_ms=timeout,catalog_delay_ms=80)))
    def setUp(self):self.write_config(200)
    @classmethod
    def tearDownClass(cls):
        for p in cls.procs:p.terminate();p.communicate(timeout=5)
        cls.work.cleanup()
    def test_a_excludes_technical_and_invalid_routes(self):
        for path in ['/healthz','/readyz','/unknown','/orders/abc']:fetch(self.base+path)
        raw=fetch(self.base+'/metrics')[1].decode()
        self.assertNotIn('route="/metrics"',raw)
        self.assertNotIn('route="/unknown"',raw)
        self.assertIn('status="200"} 0.0',raw)
        self.assertIn('status="503"} 0.0',raw)
    def test_b_business_and_traceparent(self):
        tid='1234567890abcdef1234567890abcdef'
        code,body,headers=fetch(self.base+'/orders/42',{'traceparent':f'00-{tid}-1234567890abcdef-01'})
        data=json.loads(body);self.assertEqual(code,200);self.assertEqual(data['order_id'],'42')
        self.assertEqual(data['trace_id'],tid);self.assertEqual(headers['X-Trace-ID'],tid)
        raw=fetch(self.base+'/metrics')[1].decode();self.assertIn('route="/orders/{id}"',raw);self.assertNotIn('route="/orders/42"',raw)
    def test_c_timeout_is_visible_not_hidden(self):
        self.write_config(20)
        code,body,_=fetch(self.base+'/orders/43');self.assertEqual(code,503)
        self.assertEqual(json.loads(body)['error'],'catalog_timeout')
        self.assertEqual(fetch(self.base+'/healthz')[0],200)
        self.assertIn('status="503"} 1.0',fetch(self.base+'/metrics')[1].decode())
    def test_d_config_validation(self):
        self.cfg.write_text('{}');self.assertEqual(fetch(self.base+'/readyz')[0],503)
