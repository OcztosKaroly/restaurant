#!/usr/bin/env python3
"""Scoped classroom operations. Host dependency: Python 3.10+ and Docker Compose."""
import argparse,hashlib,json,math,os,re,subprocess,sys,time
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.parse import urlencode
from urllib.error import HTTPError,URLError

ROOT=Path(__file__).resolve().parent
PROJECT='week11-'+hashlib.sha256(str(ROOT).encode()).hexdigest()[:12]
PORTS={k:int(os.environ.get('W11_'+k.upper()+'_PORT',v)) for k,v in [('api','18111'),('prom','19111'),('grafana','13111'),('tempo','13211')]}
URLS={k:f'http://127.0.0.1:{v}' for k,v in PORTS.items()}
Q={
 'up':'up{job="api"}',
 'rate':'sum(rate(demo_http_requests_total{job="api"}[30s]))',
 'errors':'sum(rate(demo_http_requests_total{job="api",status="503"}[30s])) / sum(rate(demo_http_requests_total{job="api"}[30s]))',
 'p95':'histogram_quantile(0.95, sum by (le) (rate(demo_http_request_duration_seconds_bucket{job="api"}[30s])))',
}

def compose(*args,capture=False):
    env=dict(os.environ,COMPOSE_PROJECT_NAME=PROJECT)
    # CLI -p and explicit file prevent unrelated shell Compose settings taking over.
    cmd=['docker','compose','-p',PROJECT,'-f',str(ROOT/'compose.yaml'),*args]
    return subprocess.run(cmd,cwd=ROOT,env=env,text=True,capture_output=capture,check=True).stdout

def http(url,method='GET',data=None):
    req=Request(url,data=data,method=method,headers={'Accept':'application/json'})
    try:
        with urlopen(req,timeout=5) as r:return r.status,r.read()
    except HTTPError as r:return r.code,r.read()

def getjson(url):
    code,raw=http(url)
    if code!=200:raise RuntimeError(f'{url}: HTTP {code}: {raw[:200]!r}')
    return json.loads(raw)

def dump(value):print(json.dumps(value,ensure_ascii=False,indent=2))
def save(path,value):
    path.parent.mkdir(parents=True,exist_ok=True);tmp=path.with_suffix('.tmp');tmp.write_text(json.dumps(value,ensure_ascii=False,indent=2)+'\n');tmp.replace(path)

def query(expr,at=None,via_grafana=False):
    params={'query':expr}
    if at is not None:params['time']=at
    base=URLS['grafana']+'/api/datasources/proxy/uid/prometheus' if via_grafana else URLS['prom']
    data=getjson(base+'/api/v1/query?'+urlencode(params))
    if data.get('status')!='success':raise RuntimeError(str(data))
    return data['data']['result']

def scalar(name,at=None):
    result=query(Q[name],at)
    if len(result)!=1:raise RuntimeError(f'{name}: egyetlen friss sor kell; eredmény={result}')
    value=float(result[0]['value'][1])
    if not math.isfinite(value):raise RuntimeError(f'{name}: nem értelmezhető érték: {value}')
    return value

def probe(expected=None):
    code,raw=http(URLS['api']+'/orders/42');body=json.loads(raw)
    data={'status':code,'body':body};save(ROOT/'.lab/last-request.json',data)
    if expected is not None and code!=expected:raise RuntimeError(f'Várt HTTP {expected}, kapott: {data}')
    return data

def trace_data(tid,wait=30):
    if not re.fullmatch('[0-9a-f]{32}',tid):raise ValueError('32 karakteres hex trace ID szükséges')
    deadline=time.monotonic()+wait
    while True:
        code,raw=http(URLS['tempo']+'/api/traces/'+tid)
        if code==200:
            data=json.loads(raw);summary=trace_summary(data)
            if {'week11-api','week11-catalog'}<=set(summary['services']) and len(summary['spans'])>=3:return data,summary
        if time.monotonic()>deadline:raise RuntimeError(f'Trace még nem teljes vagy nem érkezett meg: {tid}; HTTP {code}')
        time.sleep(1)

def trace_summary(data):
    services=set();spans=[]
    def visit(x):
        if isinstance(x,dict):
            if x.get('key')=='service.name':services.add(x.get('value',{}).get('stringValue',''))
            if 'spanId' in x and 'name' in x:
                start=int(x.get('startTimeUnixNano',0));end=int(x.get('endTimeUnixNano',0))
                spans.append(dict(name=x['name'],span_id=x['spanId'],parent_span_id=x.get('parentSpanId',''),duration_ms=round((end-start)/1e6,3),status=x.get('status',{}),attributes=x.get('attributes',[])))
            for v in x.values():visit(v)
        elif isinstance(x,list):
            for v in x:visit(v)
    visit(data);return {'services':sorted(services),'spans':spans}

def load(seconds,rps):
    if not 1<=seconds<=600 or not 1<=rps<=20:raise ValueError('seconds: 1..600; rps: 1..20')
    end=time.monotonic()+seconds;counts={};last=None;n=0
    while time.monotonic()<end:
        start=time.monotonic();code,raw=http(URLS['api']+f'/orders/{n%20+1}')
        if code not in (200,503):raise RuntimeError(f'Váratlan HTTP {code}: {raw!r}')
        counts[str(code)]=counts.get(str(code),0)+1;n+=1;last={'status':code,'body':json.loads(raw)}
        time.sleep(max(0,1/rps-(time.monotonic()-start)))
    save(ROOT/'.lab/last-request.json',last)
    dump({'duration_seconds':seconds,'requested_rps':rps,'counts':counts,'last_trace_id':last['body']['trace_id']})

def wait_services():
    for key,path in [('api','/readyz'),('prom','/-/ready'),('grafana','/api/health'),('tempo','/ready')]:
        deadline=time.monotonic()+60
        while True:
            try:
                if http(URLS[key]+path)[0]==200:break
            except (URLError,TimeoutError):pass
            if time.monotonic()>deadline:raise RuntimeError(f'{key} nem készült el: {URLS[key]}')
            time.sleep(1)

def change_config(timeout,release):
    p=ROOT/'config/runtime.json';c=json.loads(p.read_text());c.update(api_timeout_ms=timeout,release=release)
    from app.domain import validate_config
    validate_config(c);save(p,c);dump(c)

def reload_config():
    compose('exec','-T','prometheus','promtool','check','config','/etc/prometheus/prometheus.yml')
    code,body=http(URLS['prom']+'/-/reload','POST',b'')
    if code!=200:raise RuntimeError(f'Reload failed: {code}: {body}')
    print('Prometheus konfiguráció újratöltve; Grafana a forrás JSON-t legfeljebb néhány másodperc múlva veszi át.')

def scrape_fault(broken):
    p=ROOT/'observability/prometheus.yml';s=p.read_text();old,new=('api:8080','api:8089') if broken else ('api:8089','api:8080')
    if s.count(old)!=1:raise RuntimeError(f'Pontosan egy {old} target szükséges; nincs automatikus más konfigurációmódosítás.')
    p.write_text(s.replace(old,new));reload_config()
    # A removed target can remain visible briefly until Prometheus marks it stale.
    deadline=time.monotonic()+30
    while True:
        values=query(Q['up'])
        if len(values)==1 and float(values[0]['value'][1])==(0 if broken else 1):break
        if time.monotonic()>deadline:raise RuntimeError('A scrape-váltás nem állt be 30 s alatt; ellenőrizd a Targets oldalt.')
        time.sleep(1)

def verify(phase):
    wait_services();result={'phase':phase,'project':PROJECT};result['request']=probe(503 if phase=='incident' else 200)
    up=query(Q['up']);result['up']=up
    if phase=='start':
        if up:raise RuntimeError('A tiszta startban az API scrape még hiányzik.')
    elif phase=='scrape-down':
        if scalar('up')!=0:raise RuntimeError('Az API scrape legyen DOWN, miközben a kérés sikeres.')
    else:
        if scalar('up')!=1:raise RuntimeError('Az API scrape nem sikeres.')
        at=time.time()
        for name in ['rate','errors','p95']:result[name]=scalar(name,at)
        if result['rate']<=0:raise RuntimeError('Előbb generálj forgalmat: python3 lab.py load --seconds 40')
        if phase=='incident' and result['errors']<.5:raise RuntimeError('Várj teljes mérési ablakot hibás forgalommal.')
        if phase=='ready' and result['errors']>.2:raise RuntimeError('A korábbi hibák még az ablakban vannak, vagy továbbra is hiba van.')
        dash=getjson(URLS['grafana']+'/api/dashboards/uid/week11-red')['dashboard']
        if len(dash.get('panels',[]))!=4 or any(not p.get('targets') or not p['targets'][0].get('expr') for p in dash['panels']):raise RuntimeError('A négy panel lekérdezése még nincs kész.')
        expected={1:('rate','reqps',1),2:('errors','percent',100),3:('p95','s',1),4:('up','short',1)}
        if {p['id'] for p in dash['panels']}!=set(expected):raise RuntimeError('A négy panel azonosítója legyen 1..4.')
        result['dashboard_values']={}
        for panel in dash['panels']:
            name,unit,factor=expected[panel['id']]
            if panel.get('datasource',{}).get('uid')!='prometheus' or panel.get('fieldConfig',{}).get('defaults',{}).get('unit')!=unit:raise RuntimeError(f'{name}: hibás adatforrás vagy mértékegység.')
            actual=query(panel['targets'][0]['expr'],at,via_grafana=True)
            target=scalar(name,at)*factor
            if len(actual)!=1 or not math.isclose(float(actual[0]['value'][1]),target,rel_tol=1e-6,abs_tol=1e-9):raise RuntimeError(f'{name}: a provisionált panel értéke nem megfelelő: {actual}; várt={target}')
            result['dashboard_values'][name]=float(actual[0]['value'][1])
        rules=getjson(URLS['prom']+'/api/v1/rules')['data']['groups']
        alerts=[r for g in rules for r in g['rules'] if r.get('name')=='HighErrorRatio']
        if len(alerts)!=1:raise RuntimeError('Hiányzik a HighErrorRatio szabály.')
        result['alert_state']=alerts[0]['state']
        if phase=='incident' and result['alert_state']!='firing':raise RuntimeError('A szabály még nem firing; tarts fenn hibás forgalmat.')
        if phase=='ready' and result['alert_state']!='inactive':raise RuntimeError('A riasztás még nem állt helyre.')
    _,result['trace']=trace_data(result['request']['body']['trace_id'])
    result['status']='PASS';save(ROOT/'.lab'/('verify-'+phase+'.json'),result);dump(result)

def evidence(label):
    if not re.fullmatch('[A-Za-z0-9_-]{1,40}',label):raise ValueError('Rövid, betű/szám/kötőjel címke szükséges')
    folder=ROOT/'.lab/evidence'/label;folder.mkdir(parents=True,exist_ok=True)
    data={'captured_at_utc':time.strftime('%Y-%m-%dT%H:%M:%SZ',time.gmtime()),'runtime':json.loads((ROOT/'config/runtime.json').read_text()),'queries':{k:query(v) for k,v in Q.items()},'alerts':getjson(URLS['prom']+'/api/v1/alerts')}
    save(folder/'snapshot.json',data);(folder/'logs.txt').write_text(compose('logs','--no-color','--tail','400','api','catalog',capture=True))
    last=ROOT/'.lab/last-request.json'
    if last.exists():
        request=json.loads(last.read_text());save(folder/'request.json',request)
        raw,summary=trace_data(request['body']['trace_id']);save(folder/'trace.json',raw);save(folder/'trace-summary.json',summary)
    print(folder)

def main():
    parser=argparse.ArgumentParser(description=__doc__);subs=parser.add_subparsers(dest='cmd',required=True)
    for c in ['up','down','urls','reload','incident','recover','scrape-break','scrape-fix','metrics','logs','rules','test']:subs.add_parser(c)
    p=subs.add_parser('probe');p.add_argument('--expect',type=int,choices=[200,503],default=200)
    p=subs.add_parser('load');p.add_argument('--seconds',type=int,default=40);p.add_argument('--rps',type=int,default=5)
    p=subs.add_parser('query');p.add_argument('expression')
    p=subs.add_parser('trace');p.add_argument('trace_id',nargs='?')
    p=subs.add_parser('verify');p.add_argument('--phase',choices=['start','ready','incident','scrape-down'],default='ready')
    p=subs.add_parser('evidence');p.add_argument('label')
    a=parser.parse_args()
    if a.cmd=='up':compose('up','-d','--build','--wait','--wait-timeout','120');wait_services();dump({'project':PROJECT,**URLS})
    elif a.cmd=='down':compose('down','--volumes','--remove-orphans')
    elif a.cmd=='urls':dump({'project':PROJECT,**URLS})
    elif a.cmd=='reload':reload_config()
    elif a.cmd=='incident':change_config(40,'v2-timeout')
    elif a.cmd=='recover':change_config(200,'v3-fixed')
    elif a.cmd=='scrape-break':scrape_fault(True)
    elif a.cmd=='scrape-fix':scrape_fault(False)
    elif a.cmd=='probe':dump(probe(a.expect))
    elif a.cmd=='load':load(a.seconds,a.rps)
    elif a.cmd=='query':dump(query(Q.get(a.expression,a.expression)))
    elif a.cmd=='metrics':
        code,raw=http(URLS['api']+'/metrics');print(raw.decode());
        if code!=200:raise RuntimeError(f'HTTP {code}')
    elif a.cmd=='logs':print(compose('logs','--no-color','--tail','100','api','catalog',capture=True))
    elif a.cmd=='rules':dump(getjson(URLS['prom']+'/api/v1/rules'))
    elif a.cmd=='trace':
        tid=a.trace_id or json.loads((ROOT/'.lab/last-request.json').read_text())['body']['trace_id'];_,summary=trace_data(tid);dump({'trace_id':tid,**summary})
    elif a.cmd=='verify':verify(a.phase)
    elif a.cmd=='evidence':evidence(a.label)
    elif a.cmd=='test':compose('run','--rm','--no-deps','api','python','-m','unittest','discover','-s','tests','-v')

if __name__=='__main__':
    try:main()
    except (RuntimeError,ValueError,OSError,subprocess.CalledProcessError) as exc:
        print('HIBA: '+str(exc),file=sys.stderr);sys.exit(1)
