"""Teaching service: disk configuration and active configuration are distinct."""
import argparse
import json
import os
from pathlib import Path
import signal
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


def validate(data):
    if not isinstance(data, dict) or set(data) != {'message', 'environment', 'log_level'}:
        raise ValueError('Expected exactly message, environment, log_level')
    if not isinstance(data['message'], str) or not 1 <= len(data['message']) <= 120:
        raise ValueError('message must contain 1..120 characters')
    if data['environment'] != 'staging':
        raise ValueError('This teaching service requires environment=staging')
    if data['log_level'] not in ('INFO', 'DEBUG'):
        raise ValueError('log_level must be INFO or DEBUG')
    return dict(data)


def make_server(host, port, config_path):
    state = {'config': None, 'reloads': 0}
    lock = threading.Lock()
    instance = os.environ.get('HOSTNAME', str(os.getpid()))

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            with lock:
                if self.path == '/ready':
                    status, body = 200, {'process': 'ready'}
                elif self.path == '/api/info':
                    status = 200 if state['config'] is not None else 503
                    body = ({**state['config'], 'instance': instance, 'reloads': state['reloads']}
                            if state['config'] else {'error': 'configuration not loaded'})
                else:
                    status, body = 404, {'error': 'not found'}
            encoded = json.dumps(body, ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(encoded)))
            self.end_headers()
            self.wfile.write(encoded)

    httpd = ThreadingHTTPServer((host, port), Handler)

    def reload_config():
        try:
            config = validate(json.loads(Path(config_path).read_text()))
        except (OSError, ValueError) as exc:
            print(f'RELOAD REJECTED: {exc}', file=sys.stderr, flush=True)
            return False
        with lock:
            state['config'] = config
            state['reloads'] += 1
        print('CONFIG LOADED: ' + json.dumps(config, ensure_ascii=False), flush=True)
        return True

    httpd.reload_config = reload_config
    if Path(config_path).exists():
        reload_config()
    return httpd


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--validate', type=Path)
    args = parser.parse_args()
    if args.validate:
        try:
            validate(json.loads(args.validate.read_text()))
        except (OSError, ValueError) as exc:
            parser.exit(1, str(exc) + '\n')
        print('Configuration valid')
    else:
        Path('/runtime/config').mkdir(parents=True, exist_ok=True)
        app = make_server('0.0.0.0', 8080, '/runtime/config/service.json')
        # Run reload in a separate thread: signals may interrupt a locked handler.
        signal.signal(signal.SIGHUP, lambda *_: threading.Thread(target=app.reload_config, daemon=True).start())
        print('Service listening on :8080; SIGHUP reloads configuration', flush=True)
        app.serve_forever()
