"""Check both streams and rerun high-detail thumbnail comparisons with identical resampling."""
from pathlib import Path
import sys,subprocess,json,struct
sys.path.insert(0,'.tools')
import numpy as np,imageio_ffmpeg
rows=json.loads(Path('work/bounds.json').read_text())
checks=json.loads(Path('work/checks.json').read_text())
tiny=np.memmap('work/tiny.bin',mode='r',dtype='u1',shape=(192688,45,80))
out=[];diffs=[]
for check in checks:
 n=check['goal']
 _,s,e=rows[n-1]
 p=Path(f'clips/{n:04d}.mp4')
 if 'error' in check:
  assert 'frame mismatch' in check['error'],check
  cmd=[imageio_ffmpeg.get_ffmpeg_exe(),'-loglevel','error','-i',str(p),'-an','-vf','extractplanes=y,scale=80:45:flags=fast_bilinear','-frames:v','1','-f','rawvideo','-pix_fmt','gray','pipe:1']
  thumb=np.frombuffer(subprocess.check_output(cmd),np.uint8).reshape(45,80)
  delta=np.abs(thumb.astype('f')-tiny[s]).mean()
  print('resampled',n,round(float(delta),1),flush=True)
  assert delta<8,(n,delta)
 with p.open('rb') as f:
  moov=f.read(65536).split(b'mdat',1)[0]
 lengths=[]
 for x in moov.split(b'mdhd')[1:]:
  rate,duration=struct.unpack_from('>II',x,12)
  lengths.append(duration/rate)
 assert len(lengths)==2 and abs(lengths[1]-lengths[0])<0.1,(n,lengths)
 diffs.append(abs(lengths[1]-lengths[0]))
 out.append(dict(number=n,file=p.as_posix(),startFrame=s,endFrameExclusive=e,durationSeconds=round((e-s)/30,3)))
print('verified',len(out),'max A/V duration difference',max(diffs))
if len(out)==900:
 assert [r['number'] for r in out]==list(range(1,901))
 manifest=Path('clips.json')
 extra=json.loads(manifest.read_text())[900:] if manifest.exists() else []
 manifest.write_text(json.dumps(out+extra,indent=2))
