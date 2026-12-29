"""Verify local MP4 tracks, timing and decoded opening frames against source previews."""
import sys,json,os,time
from pathlib import Path
sys.path.insert(0,'.tools')
import numpy as np,cv2
rows=json.loads(Path('work/bounds.json').read_text())
src=np.memmap('work/tiny.bin',dtype='u1',mode='r',shape=(192688,45,80))
def check(n,s,e):
 p=Path(f'clips/{n:04d}.mp4')
 with p.open('rb') as f:head=f.read(65536)
 assert all(x in head for x in (b'avc1',b'mp4a',b'vide',b'soun',b'moov',b'mdat')),('tracks',n)
 assert head.index(b'moov')<head.index(b'mdat')
 v=cv2.VideoCapture(str(p),cv2.CAP_FFMPEG,[cv2.CAP_PROP_N_THREADS,1])
 assert (round(v.get(3)),round(v.get(4)),round(v.get(5)),round(v.get(7)))==(854,480,30,e-s),('size/frames',n,v.get(7),e-s)
 ok,im=v.read()
 v.release()
 assert ok,('decode',n)
 thumb=cv2.resize(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),(80,45),interpolation=cv2.INTER_AREA).astype('f')*219/255+16
 delta=np.abs(src[s].astype('f')-thumb).mean()
 assert delta<22,('frame mismatch',n,round(float(delta),2))
 return dict(goal=n,frames=e-s,duration=round((e-s)/30,3),bytes=p.stat().st_size,sourceError=round(float(delta),2))
results={}
t=time.time()
while len(results)<len(rows):
 count=len(results)
 for n,s,e in rows:
  if n in results or not Path(f'clips/{n:04d}.mp4').is_file():continue
  try:results[n]=check(n,s,e)
  except Exception as ex:
   results[n]=dict(goal=n,error=str(ex))
   print(n,ex,flush=True)
  if len(results)%100==0:print(len(results),'checked',round(time.time()-t,1),flush=True)
 if count!=len(results):
  Path('work/checks.json').write_text(json.dumps([results[n] for n in sorted(results)]))
 elif '--wait' not in sys.argv:break
 else:time.sleep(4)
print(len(results),'checked',sum('error' in x for x in results.values()),'errors')
