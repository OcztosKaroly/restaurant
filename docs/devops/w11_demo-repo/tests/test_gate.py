import json,tempfile,unittest
from pathlib import Path
from app.gate import gate
class GateTests(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.path=Path(self.tmp.name)/'runtime.json';self.previous={'release':'v1','work_ms':80};self.path.write_text(json.dumps(self.previous));self.candidate={'release':'v2','work_ms':350}
 def current(self):return json.loads(self.path.read_text())
 def test_accept(self):
  self.assertTrue(gate(self.path,self.candidate,lambda:True));self.assertEqual(self.current(),self.candidate)
 def test_reject_restores(self):
  self.assertFalse(gate(self.path,self.candidate,lambda:False));self.assertEqual(self.current(),self.previous)
 def test_exception_restores(self):
  def fail():raise RuntimeError('generator failed')
  with self.assertRaises(RuntimeError):gate(self.path,self.candidate,fail)
  self.assertEqual(self.current(),self.previous)
 def test_interrupt_restores(self):
  def fail():raise KeyboardInterrupt()
  with self.assertRaises(KeyboardInterrupt):gate(self.path,self.candidate,fail)
  self.assertEqual(self.current(),self.previous)
