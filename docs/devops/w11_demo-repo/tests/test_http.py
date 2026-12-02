import concurrent.futures,json,os,socket,subprocess,sys,tempfile,time,unittest
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError,URLError

def request(url,headers=None):
 try:
  with urlopen(Request(url,headers=headers or {}),timeout=4) as r:return r.status,r.read(),dict(r.headers)
 except HTTPError as r:return r.code,r.read(),dict(r.headers)

class HTTPTests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):
  cls.tmp=tempfile.TemporaryDirectory();cls.cfg=Path(cls.tmp.name)/'runtime.json';cls.config(80)
  with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
  cls.base=f'http://127.0.0.1:{port}';cls.p=subprocess.Popen([sys.executable,'-m','app.server'],env=dict(os.environ,PORT=str(port),CONFIG_PATH=str(cls.cfg)),stdout=subprocess.DEVNULL,stderr=subprocess.PIPE)
  for _ in range(100):
   if cls.p.poll() is not None:raise RuntimeError(cls.p.stderr.read().decode())
   try:
    if request(cls.base+'/healthz')[0]==200:return
   except URLError:pass
   time.sleep(.05)
  raise RuntimeError('server startup timeout')
 @classmethod
 def config(cls,delay):
  p=cls.cfg.with_suffix('.tmp');p.write_text(json.dumps({'release':'test','work_ms':delay}));p.replace(cls.cfg)
 @classmethod
 def tearDownClass(cls):cls.p.terminate();cls.p.communicate(timeout=5);cls.tmp.cleanup()
 def setUp(self):self.config(80)
 def test_a_business(self):
  code,raw,headers=request(self.base+'/quotes/42',{'X-Request-ID':'client.request-42'});b=json.loads(raw);self.assertEqual(code,200);self.assertEqual(b['quote_id'],'42');self.assertEqual(headers.get('X-Request-ID'),b['request_id']);self.assertEqual(b['request_id'],'client.request-42');self.assertEqual(b['quote_id'],'42');self.assertEqual(b['amount_cents'],4200);self.assertEqual(b['currency'],'EUR')
 def test_b_missing_request_id_is_generated(self):
  code,raw,headers=request(self.base+'/quotes/42')
  body=json.loads(raw)
  self.assertEqual(code,200)
  self.assertRegex(body['request_id'],r'^[0-9a-f]{32}$')
  self.assertEqual(headers.get('X-Request-ID'),body['request_id'])
 def test_c_invalid_request_id_is_replaced(self):
  for value in ('bad value','x' * 65):
   with self.subTest(value=value):
    code,raw,headers=request(self.base+'/quotes/42',{'X-Request-ID':value})
    body=json.loads(raw)
    self.assertEqual(code,200)
    self.assertRegex(body['request_id'],r'^[0-9a-f]{32}$')
    self.assertEqual(headers.get('X-Request-ID'),body['request_id'])
 def test_d_technical_excluded(self):
  def counters():return [x for x in request(self.base+'/metrics')[1].decode().splitlines() if x.startswith('reliability_requests_total{')]
  before=counters()
  for p in ['/healthz','/readyz','/missing','/quotes/abc']:request(self.base+p)
  self.assertEqual(before,counters());self.assertNotIn('/quotes/42',request(self.base+'/metrics')[1].decode())
 def test_e_overload_visible_and_recovers(self):
  self.config(800)
  def overloaded_request(index):
   return request(self.base+'/quotes/42',{'X-Request-ID':f'overload-{index}'})
  with concurrent.futures.ThreadPoolExecutor(max_workers=12) as pool:responses=list(pool.map(overloaded_request,range(12)))
  codes=[response[0] for response in responses]
  self.assertIn(200,codes);self.assertIn(503,codes);self.assertEqual(request(self.base+'/healthz')[0],200)
  for code,raw,headers in responses:
   if code == 503:
    body=json.loads(raw)
    self.assertEqual(body['error'],'capacity_wait_timeout')
    self.assertEqual(headers.get('X-Request-ID'),body['request_id'])
    self.assertTrue(body['request_id'].startswith('overload-'))
  self.config(80);self.assertEqual(request(self.base+'/quotes/42')[0],200)
 def test_f_invalid_readiness(self):
  self.cfg.write_text('{}');self.assertEqual(request(self.base+'/readyz')[0],503)
