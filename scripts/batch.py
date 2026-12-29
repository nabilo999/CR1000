"""Batch export contiguous goals with per-frame flash removal and matching audio edits."""
from pathlib import Path
import sys,subprocess,json,time,os
sys.path.insert(0,'.tools')
import imageio_ffmpeg,cv2
ff=imageio_ffmpeg.get_ffmpeg_exe()
src=next(Path('.').glob('*900 Goals*.mp4'))
rows=json.loads(Path('work/bounds.json').read_text())
def test(n,start,end):
 p=Path(f'work/batch/{n:04d}.mp4')
 v=cv2.VideoCapture(str(p))
 length=round(v.get(7));ok,img=v.read();v.release()
 if not ok or length!=end-start:raise ValueError((p,length,end-start))
def export(rows):
 n,s,_=rows[0];e=rows[-1][2]
 # Align the audio stream to one video-frame's worth of samples before selection.
 def expr(rs):
  if len(rs)==1:return 'lt(n,%d)'%(rs[0][2]-s)
  m=len(rs)//2
  return 'if(lt(n,%d),%s,%s)'%(rs[m][1]-s,expr(rs[:m]),expr(rs[m:]))
 keep=expr(rows)
 total=0;frames=[]
 for _,a,b in rows:
  if total:frames.append(total)
  total+=b-a
 filters=Path('work/batch/filter.txt')
 filters.write_text(f"[0:v:0]select='{keep}',setpts=N/(30*TB)[v];[0:a:0]asetnsamples=n=1470:p=1,aselect='{keep}',asetpts=N/SR/TB[a]")
 times=','.join('%.8f'%(i/30) for i in frames)
 cmd=[ff,'-loglevel','warning','-nostdin','-y','-ss',f'{s/30:.8f}','-t',f'{(e-s)/30:.8f}','-threads','3','-i',str(src),'-/filter_complex',str(filters),'-map','[v]','-map','[a]','-map_metadata','-1','-c:v','h264_qsv','-preset','veryfast','-global_quality','19','-bf','0','-forced_idr','1','-force_key_frames',times,'-c:a','aac','-b:a','144k','-f','segment','-segment_frames',','.join(map(str,frames)),'-segment_start_number',str(n),'-segment_format_options','movflags=+faststart','-reset_timestamps','1','work/batch/%04d.mp4']
 t=time.time();subprocess.run(cmd,check=True)
 for row in rows:test(*row)
 for i,_,_ in rows:
  Path(f'work/batch/{i:04d}.mp4').replace(Path(f'clips/{i:04d}.mp4'))
 print(n,rows[-1][0],round(time.time()-t,2),flush=True)
if __name__=='__main__':
 Path('work/batch').mkdir(exist_ok=True)
 a,b=map(int,sys.argv[1:3])
 for i in range(a-1,b,30):export(rows[i:min(b,i+30)])
