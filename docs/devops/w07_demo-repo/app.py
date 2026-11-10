"""Small observable API: the image defines the version, Helm defines the message."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
import socket

class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        status = 200 if self.path in ('/', '/readyz', '/livez') else 404
        body = {'version': os.environ.get('APP_VERSION', 'v1'),
                'message': os.environ.get('MESSAGE', 'default'), 'pod': socket.gethostname()}
        if status == 404:
            body = {'error': 'not found'}
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)

if __name__ == '__main__':
    ThreadingHTTPServer(('0.0.0.0', int(os.environ.get('PORT', '8080'))), Handler).serve_forever()
