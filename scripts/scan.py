from pathlib import Path
import sys,subprocess,time
sys.path.insert(0,'.tools')
import numpy as np, imageio_ffmpeg
src=next(Path('.').glob('*900 Goals*.mp4'))
work=Path('work')
work.mkdir(exist_ok=True)
ff=imageio_ffmpeg.get_ffmpeg_exe()
# Read one frame at a time. Keep only the two caption strips and small scene previews.
args=[ff,'-loglevel','error','-i',str(src),'-filter_complex','[0:v:0]extractplanes=y,split=3[im][a][b];[im]scale=80:45:flags=fast_bilinear,tile=1x1,pad=320:45[small];[a]crop=320:16:267:397[top];[b]crop=320:16:267:425[bot];[top][bot][small]vstack=inputs=3[out]','-map','[out]','-fps_mode','passthrough','-f','rawvideo','-pix_fmt','gray','pipe:1']
p=subprocess.Popen(args,stdout=subprocess.PIPE)
n=0;t=time.time()
with (work/'labels.bin').open('wb') as a,(work/'tiny.bin').open('wb') as b:
 while True:
  data=p.stdout.read(320*77*300)
  if not data: break
  im=np.frombuffer(data,np.uint8).reshape(-1,77,320)
  a.write(im[:,:32].copy());b.write(im[:,32:,:80].copy());n+=len(im)
  if n%6000==0: print(n,round(time.time()-t,1),flush=True)
print(n,p.wait(),time.time()-t)
