import importlib.util
import json
from pathlib import Path
import tempfile
import threading
import unittest
import urllib.request
import urllib.error
spec=importlib.util.spec_from_file_location('server',Path(__file__).parents[1]/'app/server.py');server=importlib.util.module_from_spec(spec);spec.loader.exec_module(server)
class ServiceTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.path=Path(self.tmp.name)/'service.json';self.app=server.make_server('127.0.0.1',0,self.path);self.thread=threading.Thread(target=self.app.serve_forever,daemon=True);self.thread.start()
 def tearDown(self):self.app.shutdown();self.app.server_close();self.thread.join();self.tmp.cleanup()
 def get(self,path):
  try:r=urllib.request.urlopen(f'http://127.0.0.1:{self.app.server_port}'+path)
  except urllib.error.HTTPError as e:r=e
  with r:return r.status,json.load(r)
 def write(self,message):self.path.write_text(json.dumps({'message':message,'environment':'staging','log_level':'INFO'}))
 def test_ready_is_not_user_readiness(self):self.assertEqual(self.get('/ready')[0],200);self.assertEqual(self.get('/api/info')[0],503)
 def test_disk_change_requires_reload(self):
  self.write('v1');self.app.reload_config();first=self.get('/api/info')[1];self.write('v2');self.assertEqual(self.get('/api/info')[1]['message'],'v1');self.app.reload_config();second=self.get('/api/info')[1];self.assertEqual(second['message'],'v2');self.assertEqual(first['instance'],second['instance'])
 def test_invalid_reload_keeps_last_good(self):
  self.write('v1');self.app.reload_config();self.path.write_text('{bad');self.assertFalse(self.app.reload_config());self.assertEqual(self.get('/api/info')[1]['message'],'v1')
 def test_schema_rejects_unknown_or_missing_values(self):
  for obj in [{},{'message':'','environment':'staging','log_level':'INFO'},{'message':'v1','environment':'production','log_level':'INFO'},{'message':'v1','environment':'staging','log_level':'NO'}]:
   with self.assertRaises(ValueError):server.validate(obj)
 def test_unknown_route(self):self.assertEqual(self.get('/absent')[0],404)
if __name__=='__main__':unittest.main()
