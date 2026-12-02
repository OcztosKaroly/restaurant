import unittest
from app.domain import validate_config,route_id,Capacity

class ContractTests(unittest.TestCase):
 def test_valid(self):
  self.assertEqual(validate_config({'release':'v1','work_ms':80})['work_ms'],80)
 def test_invalid(self):
  for value in [{},{'release':'bad space','work_ms':80},{'release':'v1','work_ms':True},{'release':'v1','work_ms':0},{'release':'v1','work_ms':2001}]:
   with self.subTest(value=value),self.assertRaises(ValueError):validate_config(value)
 def test_route(self):
  self.assertEqual(route_id('/quotes/42?x=1'),'42')
  for p in ['/healthz','/quotes/abc','/quotes/1234567890123','/quotes/42/']:self.assertIsNone(route_id(p))
 def test_capacity_bound(self):
  c=Capacity(2);self.assertTrue(c.acquire(.01));self.assertTrue(c.acquire(.01));self.assertFalse(c.acquire(.01));c.release();self.assertTrue(c.acquire(.01));c.release();c.release()
