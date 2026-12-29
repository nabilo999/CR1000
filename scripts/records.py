"""Build a pinned, local senior-goal index. Run from the archive directory."""
import datetime as dt
import json
import re
from pathlib import Path
from lxml import html

def load(name):
    return Path('work',name+'.html').read_text(encoding='utf-8')

# Materialize merged cells in the career table (one row per goal).
def career():
    carry = {}
    for tr in html.fromstring(load('wiki')).xpath('//table')[1].xpath('.//tr')[1:]:
        cells = {i:value for i,(_,value) in carry.items()}
        carry = {i:(n-1,value) for i,(n,value) in carry.items() if n>1}
        i = 0
        for cell in tr.xpath('./th|./td'):
            while i in cells:
                i+=1
            cells[i]=' '.join(cell.text_content().split())
            span=int(cell.get('rowspan',1))
            if span>1:
                carry[i]=(span-1,cells[i])
            i+=1
        yield [cells[i] for i in range(8)]

def competition(label):
    label = re.sub(r'\b20\d\d\b ?', '', label).strip()
    return {'UEFA Nations League Finals':'UEFA Nations League',
            'Football League Cup':'EFL Cup'}.get(label,label)

rows = list(career())[:992]
assert len(rows)==992
other = {int(row[0][1:]):row for tr in html.fromstring(load('goat')).xpath('//tbody/tr')
         if (row:=[c.text_content().strip() for c in tr.xpath('./td')])}
supplement = {r['num']:r for r in json.JSONDecoder().raw_decode(load('to1000').split('const GOALS_INLINE_DATA = ')[1])[0]}
portugal = [row for row in rows if row[3]=='Portugal']
details = ' '.join(t.text_content() for t in html.fromstring(load('uefa')).xpath('//p'))
intl = re.findall(r'(\d+)\.\s*(\d\d/\d\d/\d\d)\s*:(.*?)(?=\s*\d+\.\s*\d\d/\d\d/\d\d\s*:|$)', details)
methods = {}
for num,date,detail in intl:
    ref=portugal[int(num)-1]
    if dt.datetime.strptime(ref[1],'%d %B %Y').strftime('%d/%m/%y')!=date:
        continue
    for key,label in [('penalty','Penalty'),('free-kick','Direct free kick'),('header','Header'),
                      ('right foot','Right foot'),('left foot','Left foot')]:
        if key in detail.split('minute')[-1]:
            methods[int(ref[0])]=label
            break

fallback = {'right':'Right foot','left':'Left foot','tap-in':'Tap-in','long-range':'Long range',
            'deflection':'Deflection','penalty-rebound':'Penalty rebound','header':'Header','fk':'Direct free kick'}
teams = {'Sporting CP':'Sporting','Manchester United':'Man United','Real Madrid':'Real Madrid',
         'Juventus':'Juventus','Portugal':'Portugal','Al-Nassr':'Al Nassr'}
records=[]
for i,row in enumerate(rows,1):
    number,day,_,team,opponent,score,result,comp=row
    assert int(number)==i and teams[team] in other[i][2], (i,row)
    date=dt.datetime.strptime(day,'%d %B %Y').date()
    alternate=dt.datetime.strptime(other[i][1],'%B %d, %Y').date()
    if date!=alternate:
        assert i in (62,158,181,182,209,210,211,676,677,976)
        if i not in (62,976):
            date=alternate
    method=methods.get(i,other[i][-1])
    if method=='Other or unknown' and i<=820 and i in supplement:
        s=supplement[i]
        assert s['date']==date.isoformat()
        method=fallback.get(s['type'],method)
    # See the match and goal reports linked in README.md.
    method={827:'Right foot',913:'Right foot',924:'Right foot',954:'Bicycle kick',
            957:'Deflection',989:'Header'}.get(i,method)
    # UEFA confirms Ronaldo opened and closed the scoring against Cameroon.
    if i==410:
        assert team=='Portugal' and opponent=='Cameroon' and result=='5–1'
        score='5–1'
    a,b=map(int,score.split('–'))
    x,y=map(int,re.match(r'^(\d+)–(\d+)',result).groups())
    assert 0<a<=x and 0<=b<=y, (i,score,result)
    if records and records[-1]['date']==date.isoformat():
        prev=records[-1]
        u,v=map(int,prev['score'].split('–'))
        assert prev['team']==team and u<a and v<=b, (i,prev,score)
    records.append(dict(number=i,date=date.isoformat(),team=team,opponent=opponent.replace('Al Shabab','Al-Shabab'),
                        competition=competition(comp),type=method,score=score))
assert all(a['date']<=b['date'] for a,b in zip(records,records[1:]))
assert not any(r['type']=='Other or unknown' for r in records)
assert all(Path(f'clips/{n:04d}.mp4').is_file() for n in range(1,901))
Path('goals.json').write_text('[\n'+',\n'.join(json.dumps(r,ensure_ascii=False) for r in records)+'\n]\n',encoding='utf-8')
