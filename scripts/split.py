"""Export the supplied compilation to independent H.264/AAC files."""
from pathlib import Path
import subprocess,sys,time,json,os,concurrent.futures
sys.path.insert(0,'.tools')
import numpy as np,imageio_ffmpeg
from collections import Counter
ff=imageio_ffmpeg.get_ffmpeg_exe()
src=next(Path('.').glob('*900 Goals*.mp4'))
out=Path('clips')
out.mkdir(exist_ok=True)
p=Path('work/tiny.bin')
frames=p.stat().st_size//3600
thumb=np.memmap(p,dtype='u1',mode='r',shape=(frames,45,80))
bright=thumb[:,::5,::5].mean((1,2))
white=np.flatnonzero(bright>230)
first=white[np.diff(white,prepend=-100)>20]
last=white[np.diff(white,append=frames+100)>20]
starts=np.r_[12,last+1]
# Leave the previous play before the editor's flash starts.
ends=first-7
print('frames',frames,'goals',len(starts),'last',starts[-4:],flush=True)
if frames==192688:
 print('tail',np.round(bright[-250::10]),flush=True)
 if len(starts)==900:
  ends=np.r_[ends,frames-1]
bounds=[(i+1,int(s),int(e)) for i,(s,e) in enumerate(zip(starts,ends))]
Path('work/bounds.json').write_text(json.dumps(bounds))
def make(row):
 n,start,end=row
 dest=out/f'{n:04d}.mp4'
 if dest.exists(): return
 tmp=Path('work')/dest.name
 dur=(end-start)/30
 assert 1<dur<40,row
 cmd=[ff,'-hide_banner','-nostdin','-loglevel','error','-y','-ss',f'{start/30:.8f}','-threads','2','-i',str(src),'-t',f'{dur:.8f}','-map','0:v:0','-map','0:a:0','-map_metadata','-1','-c:v','libx264','-threads','2','-preset','superfast','-crf','17','-pix_fmt','yuv420p','-c:a','aac','-b:a','144k','-af',f'afade=in:d=0.012,afade=out:st={dur-.025:.6f}:d=0.025','-movflags','+faststart',str(tmp)]
 subprocess.run(cmd,check=True)
 tmp.replace(dest)
if __name__=='__main__':
 t=time.time()
 limit=int(sys.argv[1]) if len(sys.argv)>1 else 900
 if limit==900:assert len(bounds)==900
 jobs=[x for x in bounds[:limit] if not (out/f'{x[0]:04d}.mp4').exists()]
 print('jobs',len(jobs),flush=True)
 with concurrent.futures.ThreadPoolExecutor(2) as pool:
  for i,_ in enumerate(pool.map(make,jobs)):
   if i%20==0:print('exported',i+1,'elapsed',round(time.time()-t,1),flush=True)
 print('done',time.time()-t,flush=True)
