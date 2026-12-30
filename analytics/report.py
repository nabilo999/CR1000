"""Aggregate on the VM. The SSH report and Datadog see totals only."""
import json
import os
import statistics
import sys
import time
import urllib.request
from collector import connect, purge, TABS, DAY


def summary(db, today, days):
    span = (today-days+1, today)
    visitors, new, returning, visits = db.execute("""
        SELECT count(DISTINCT visitor),coalesce(sum(fresh),0),
          count(DISTINCT CASE WHEN revisit THEN visitor END),coalesce(sum(sessions),0)
        FROM activity WHERE day BETWEEN ? AND ?""",span).fetchone()
    result = dict(visitors=visitors,new=new,returning=returning,visits=visits,plays=0,failures=0,
                  seconds=0,tabs={},health={})
    rows = db.execute("""SELECT tab,count(DISTINCT visitor),
        count(DISTINCT CASE WHEN engaged THEN visitor END),sum(ms),sum(plays),sum(failures)
        FROM tabs WHERE day BETWEEN ? AND ? GROUP BY tab""",span)
    by_tab = {t:values for t,*values in rows}
    for tab in TABS:
        reach, used, ms, plays, failures = by_tab.get(tab,(0,0,0,0,0))
        result['tabs'][tab] = dict(visitors=reach, engaged=used, seconds=ms/1000,
                                    average=round(ms/1000/reach,1) if reach else 0)
        result['plays'] += plays
        result['failures'] += failures
        result['seconds'] += ms/1000
    attempts = result['plays']+result['failures']
    result['failure_pct'] = round(100*result['failures']/attempts,2) if attempts else None
    result['goals'] = db.execute("""SELECT goal,sum(plays) AS total FROM goals
        WHERE day BETWEEN ? AND ? GROUP BY goal ORDER BY total DESC,goal LIMIT 10""",span).fetchall()
    for target in ('site','video'):
        checks = db.execute("""SELECT ts,ok,ms FROM checks WHERE target=? AND ts>=? AND ts<? ORDER BY ts""",
                            (target,span[0]*DAY,(today+1)*DAY)).fetchall()
        if not checks:
            continue
        times = [ms for _,ok,ms in checks if ok]
        failed = len(checks)-len(times)
        incidents = sum(not ok and (not i or checks[i-1][1] or ts-checks[i-1][0]>450)
                        for i,(ts,ok,_) in enumerate(checks))
        result['health'][target] = dict(samples=len(checks),uptime=round(100*len(times)/len(checks),3),
            incidents=incidents,minutes=5*failed,ms=round(statistics.mean(times)) if times else None,
            latest=checks[-1][0],ok=checks[-1][1],first=checks[0][0])
    return result


def probe(target):
    site = 'https://cr1000.me'
    req = urllib.request.Request(site+'/' if target == 'site' else 'https://media.cr1000.me/clips/0001.mp4',
        headers={'Origin':site,'Range':'bytes=0-31'} if target == 'video' else {})
    start = time.monotonic()
    req.add_header('User-Agent','CR1000/1.0 (uptime check)')
    try:
        with urllib.request.urlopen(req,timeout=8) as res:
            if target == 'site':
                ok = res.status == 200 and b'/archive.js' in res.read(16384)
            else:
                ok = (res.status == 206 and res.headers.get('Access-Control-Allow-Origin') == site
                      and res.headers.get_content_type() == 'video/mp4' and b'ftyp' in res.read(32))
    except Exception:
        ok = False
    return bool(ok), round(1000*(time.monotonic()-start))


def metrics(data, now):
    series = []
    def add(name,value,tags=None):
        if value is not None:
            series.append(dict(metric='cr1000.'+name, type=3, tags=['env:prod']+(tags or []),
                               points=[dict(timestamp=now,value=value)]))
    for days in (1,7,30):
        add('visitors.d'+str(days),data[days]['visitors'])
    month = data[30]
    for k in ('new','returning','visits','plays','failures','seconds','failure_pct'):
        add(k+'.d30',month[k])
    for tab, row in month['tabs'].items():
        for k,v in row.items():
            add('tab.'+k+'.d30',v,['tab:'+('archive' if tab=='all' else tab)])
    for target,row in month['health'].items():
        for k in ('uptime','incidents','minutes','ms'):
            add('probe.'+k+'.d30',row[k],['target:'+target])
    return {'series':series}


def submit(key, payload):
    req = urllib.request.Request('https://api.us5.datadoghq.com/api/v2/series',
        json.dumps(payload).encode(),headers={'Content-Type':'application/json','DD-API-KEY':key})
    opener = urllib.request.build_opener(NoRedirect)
    with opener.open(req,timeout=10) as response:
        if response.status != 202 or json.load(response).get('errors'):
            raise RuntimeError("Datadog rejected metrics")


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None


def run(db, now):
    today = now//DAY
    for target in ('site','video'):
        ok,ms = probe(target)
        with db:
            db.execute("INSERT OR REPLACE INTO checks VALUES(?,?,?,?)",(now,target,ok,ms))
    purge(db,today)
    if (not db.execute("SELECT 1 FROM history WHERE day=?",(today-1,)).fetchone()
        and (db.execute("SELECT 1 FROM activity WHERE day=? LIMIT 1",(today-1,)).fetchone()
             or db.execute("SELECT 1 FROM checks WHERE ts>=? AND ts<? LIMIT 1",((today-1)*DAY,today*DAY)).fetchone())):
        with db:
            db.execute("INSERT OR IGNORE INTO history VALUES(?,?)",
                       (today-1,json.dumps(summary(db,today-1,1))))
    key = os.environ.get('DD_API_KEY')
    if key:
        payload = metrics({n:summary(db,today,n) for n in (1,7,30)},int(time.time()))
        submit(key,payload)
        print(f"Datadog US5 accepted {len(payload['series'])} aggregate series", flush=True)
    else:
        print("Datadog export disabled. Local checks saved.", flush=True)


def report(db, now):
    today = now//DAY
    return dict(generated=now,periods={n:summary(db,today,n) for n in (1,7,30,90)},
                history={day:row for day,s in db.execute("SELECT day,summary FROM history")
                         if (row := json.loads(s))['health'] or row['visitors']})


if __name__ == '__main__':
    db = connect()
    if sys.argv[1:] == ['--collect']:
        run(db,int(time.time()))
    else:
        print(json.dumps(report(db,int(time.time()))))
