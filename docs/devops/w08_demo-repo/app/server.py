#!/usr/bin/env python3
"""Tiny teaching API. Its visit counter belongs to the mounted data volume."""
import json
import os
from pathlib import Path
import socket
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit


def make_server(host, port, data_dir, message, environment):
    data_dir.mkdir(parents=True, exist_ok=True)
    file = data_dir / 'visits.json'
    visits = json.loads(file.read_text())['visits'] if file.exists() else 0
    if type(visits) is not int or visits < 0:
        raise ValueError('Persistent visit count must be a non-negative integer')
    lock = threading.Lock()

    class Handler(BaseHTTPRequestHandler):
        def send_json(self, status, body):
            data = json.dumps(body, ensure_ascii=False).encode()
            self.send_response(status)
            self.send_header('Content-Type', 'application/json; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.end_headers()
            self.wfile.write(data)

        def do_GET(self):
            path = urlsplit(self.path).path
            if path == '/health':
                self.send_json(200, {'status': 'ok'})
            elif path == '/api/info':
                self.send_json(200, {'message': message, 'environment': environment,
                                     'instance': socket.gethostname()})
            elif path == '/api/visits':
                with lock:
                    self.send_json(200, {'visits': visits})
            else:
                self.send_json(404, {'error': 'not_found'})

        def do_POST(self):
            nonlocal visits
            if urlsplit(self.path).path != '/api/visits':
                self.send_json(405, {'error': 'method_not_allowed'})
                return
            with lock:
                updated = visits + 1
                temporary = data_dir / 'visits.json.tmp'
                temporary.write_text(json.dumps({'visits': updated}) + '\n')
                temporary.replace(file)
                visits = updated
                self.send_json(200, {'visits': visits})

    return ThreadingHTTPServer((host, port), Handler)


if __name__ == '__main__':
    server = make_server('0.0.0.0', 8080, Path(os.environ.get('DATA_DIR', '/data')),
                         os.environ.get('APP_MESSAGE', 'IaC v1'),
                         os.environ.get('APP_ENV', 'staging'))
    server.serve_forever()
