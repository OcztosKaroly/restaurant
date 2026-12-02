import unittest
from app.domain import validate_config, classify_route, metric_route

class DomainTests(unittest.TestCase):
    def test_valid_config(self):
        c={'release':'v1','api_timeout_ms':200,'catalog_delay_ms':80}
        self.assertEqual(validate_config(c),c)
    def test_missing_key_rejected(self):
        with self.assertRaises(ValueError): validate_config({'release':'v1'})
    def test_bad_timing_rejected(self):
        for v in [-1,0,True,'40',6000]:
            with self.subTest(v=v),self.assertRaises(ValueError):
                validate_config({'release':'v1','api_timeout_ms':v,'catalog_delay_ms':80})
    def test_release_is_bounded(self):
        with self.assertRaises(ValueError):
            validate_config({'release':'x'*65,'api_timeout_ms':200,'catalog_delay_ms':80})
    def test_only_business_routes_measured(self):
        for path in ['/healthz','/readyz','/metrics','/unknown','/orders/abc']:
            self.assertIsNone(metric_route(path))
        self.assertEqual(metric_route('/orders/123?token=secret'),'/orders/{id}')
    def test_ids_do_not_create_labels(self):
        self.assertEqual({metric_route('/orders/'+str(n)) for n in range(100)}, {'/orders/{id}'})
    def test_catalog_route_is_separate(self):
        self.assertEqual(classify_route('/catalog/25?x=y'),('catalog','25'))
        self.assertIsNone(metric_route('/catalog/25'))

if __name__=='__main__': unittest.main()
