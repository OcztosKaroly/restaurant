"""Small, explicit business and measurement contract; no external dependencies."""
import re
from urllib.parse import urlsplit

def validate_config(value):
    if not isinstance(value,dict) or set(value)!={'release','api_timeout_ms','catalog_delay_ms'}:
        raise ValueError('Expected release, api_timeout_ms, catalog_delay_ms')
    if not isinstance(value['release'],str) or not re.fullmatch(r'[A-Za-z0-9._-]{1,64}',value['release']):
        raise ValueError('Invalid release')
    for key in ['api_timeout_ms','catalog_delay_ms']:
        if type(value[key]) is not int or not 1<=value[key]<=5000:raise ValueError('Invalid '+key)
    return value

def classify_route(path):
    m=re.fullmatch(r'/(orders|catalog)/(\d{1,12})',urlsplit(path).path)
    return (m[1],m[2]) if m else None

def metric_route(path):
    route=classify_route(path)
    return '/orders/{id}' if route and route[0]=='orders' else None
