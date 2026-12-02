"""API/catalog teaching service: real HTTP hop, traces, bounded metrics and JSON logs."""
import json,os,socket,time,uuid
from datetime import datetime,timezone
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError,URLError
from urllib.request import Request,urlopen
from prometheus_client import Counter,Histogram,generate_latest,CONTENT_TYPE_LATEST
from opentelemetry import trace
from opentelemetry.propagate import extract,inject
from opentelemetry.sdk.resources import Resource
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.trace import SpanKind,Status,StatusCode
from app.domain import validate_config,classify_route

ROLE=os.environ.get('ROLE','api')
CONFIG=Path(os.environ.get('CONFIG_PATH','config/runtime.json'))
PROVIDER=TracerProvider(resource=Resource.create({'service.name':'week11-'+ROLE}))
if os.environ.get('TRACE_EXPORT','on')!='off':
    endpoint=os.environ.get('OTEL_EXPORTER_OTLP_ENDPOINT','http://tempo:4318').rstrip('/')+'/v1/traces'
    PROVIDER.add_span_processor(BatchSpanProcessor(OTLPSpanExporter(endpoint=endpoint,timeout=3),schedule_delay_millis=500))
trace.set_tracer_provider(PROVIDER)
TRACER=trace.get_tracer('week11-demo')
REQUESTS=Counter('demo_http_requests_total','Eligible API requests',['method','route','status'])
DURATION=Histogram('demo_http_request_duration_seconds','Eligible API duration',['route'],buckets=(.025,.05,.1,.2,.3,.5,1,2,5))
if ROLE=='api':
    for status in ['200','503']:REQUESTS.labels('GET','/orders/{id}',status)
    DURATION.labels('/orders/{id}')

def config():return validate_config(json.loads(CONFIG.read_text()))
def event(**fields):
    print(json.dumps(dict(timestamp=datetime.now(timezone.utc).isoformat(),service='week11-'+ROLE,**fields),ensure_ascii=False),flush=True)

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args):pass
    def send(self,status,body,headers=None):
        raw=json.dumps(body,ensure_ascii=False).encode();self.send_bytes(status,raw,'application/json',headers)
    def send_bytes(self,status,raw,kind,headers=None):
        self.send_response(status);self.send_header('Content-Type',kind);self.send_header('Content-Length',str(len(raw)))
        for k,v in (headers or {}).items():self.send_header(k,v)
        self.end_headers()
        try:self.wfile.write(raw)
        except (BrokenPipeError,ConnectionResetError):pass # upstream timeout: catalog may complete later
    def do_GET(self):
        path=self.path.split('?',1)[0]
        if path=='/healthz':self.send(200,{'status':'alive','service':ROLE});return
        if path=='/readyz':
            try:config();self.send(200,{'status':'ready'})
            except (ValueError,OSError):self.send(503,{'status':'invalid_config'})
            return
        if path=='/metrics':self.send_bytes(200,generate_latest(),CONTENT_TYPE_LATEST);return
        route=classify_route(self.path)
        expected='orders' if ROLE=='api' else 'catalog'
        if not route or route[0]!=expected:self.send(404,{'error':'not_found'});return
        normalized='/'+expected+'/{id}';start=time.perf_counter()
        # Never put a raw URL, request ID or trace ID into metric labels.
        request_id=uuid.uuid4().hex
        with TRACER.start_as_current_span('GET '+normalized,context=extract({k.lower():v for k,v in self.headers.items()}),kind=SpanKind.SERVER) as span:
            tid=f'{span.get_span_context().trace_id:032x}'
            span.set_attribute('http.route',normalized);span.set_attribute('http.request.method','GET')
            status=200;reason='ok';cfg=None
            try:
                cfg=config();span.set_attribute('demo.release',cfg['release'])
                if ROLE=='catalog':
                    span.set_attribute('demo.delay_ms',cfg['catalog_delay_ms']);time.sleep(cfg['catalog_delay_ms']/1000)
                    body={'order_id':route[1],'available':True}
                else:
                    span.set_attribute('demo.timeout_ms',cfg['api_timeout_ms'])
                    with TRACER.start_as_current_span('catalog GET',kind=SpanKind.CLIENT) as child:
                        child.set_attribute('server.address','catalog');child.set_attribute('demo.timeout_ms',cfg['api_timeout_ms'])
                        headers={};inject(headers)
                        req=Request(os.environ.get('CATALOG_URL','http://catalog:8080')+'/catalog/'+route[1],headers=headers)
                        try:
                            with urlopen(req,timeout=cfg['api_timeout_ms']/1000) as r:body=json.load(r)
                        except (TimeoutError,socket.timeout) as exc:
                            child.set_status(Status(StatusCode.ERROR,'catalog_timeout'));raise TimeoutError('catalog_timeout') from exc
                        except URLError as exc:
                            if isinstance(exc.reason,(TimeoutError,socket.timeout)):
                                child.set_status(Status(StatusCode.ERROR,'catalog_timeout'));raise TimeoutError('catalog_timeout') from exc
                            raise
            except TimeoutError:status=503;reason='catalog_timeout';body={'error':reason}
            except (HTTPError,URLError,OSError):status=503;reason='catalog_unavailable';body={'error':reason}
            except ValueError:status=503;reason='invalid_config';body={'error':reason}
            elapsed=time.perf_counter()-start
            span.set_attribute('http.response.status_code',status)
            if status>=500:span.set_status(Status(StatusCode.ERROR,reason))
            if ROLE=='api':
                REQUESTS.labels('GET',normalized,str(status)).inc();DURATION.labels(normalized).observe(elapsed)
            event(event='http_request_completed',route=normalized,status=status,duration_ms=round(elapsed*1000,2),reason=reason,release=cfg['release'] if cfg else 'invalid',request_id=request_id,trace_id=tid,span_id=f'{span.get_span_context().span_id:016x}')
            self.send(status,{**body,'trace_id':tid,'request_id':request_id}, {'X-Trace-ID':tid})

if __name__=='__main__':
    port=int(os.environ.get('PORT','8080'));server=ThreadingHTTPServer(('0.0.0.0',port),Handler)
    event(event='service_started',port=port)
    try:server.serve_forever()
    finally:server.server_close();PROVIDER.shutdown()
