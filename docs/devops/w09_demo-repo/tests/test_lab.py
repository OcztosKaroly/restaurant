import importlib.util
import ast
from pathlib import Path
import tempfile
import unittest
spec=importlib.util.spec_from_file_location('lab',Path(__file__).parents[1]/'lab.py');lab=importlib.util.module_from_spec(spec);spec.loader.exec_module(lab)
class GuardTests(unittest.TestCase):
 def test_foreign_owner_rejected(self):
  with self.assertRaises(ValueError):lab.owned({'devops.lab_id':'other'},'abcd')
 def test_missing_owner_rejected(self):
  with self.assertRaises(ValueError):lab.owned({},'abcd')
 def test_correct_owner(self):lab.owned({'devops.lab_id':'abcd'},'abcd')
 def test_moved_workspace_rejected(self):
  with self.assertRaises(ValueError):lab.check_root({'root':'/somewhere/else'},Path('/tmp/new'))
 def test_bad_inputs_rejected(self):
  for text in ['', 'x'*121]:
   with self.assertRaises(ValueError):lab.validate_message(text)
 def test_embedded_python_commands_compile(self):
  tree=ast.parse((Path(__file__).parents[1]/'lab.py').read_text())
  for node in ast.walk(tree):
   if isinstance(node,ast.Call) and isinstance(node.func,ast.Name) and node.func.id=='inside' and len(node.args)>3:
    if isinstance(node.args[2],ast.Constant) and node.args[2].value=='-c' and isinstance(node.args[3],ast.Constant):
     compile(node.args[3].value,'embedded-command','exec')
 def test_quotes_are_data(self):self.assertEqual(lab.validate_message('A "quoted" message'),'A "quoted" message')
if __name__=='__main__':unittest.main()
