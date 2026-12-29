"""Export goals 901–949. The second compilation omits the shot for 950."""
import concurrent.futures, json, shutil, struct, subprocess, sys
from pathlib import Path
sys.path.insert(0, '.tools')
import imageio_ffmpeg
import numpy as np
import cv2

source = Path('Cristiano Ronaldo - All 950 Career Goals with Commentary.mp4')
ff = imageio_ffmpeg.get_ffmpeg_exe()
stage = Path('work/extend950')
stage.mkdir(parents=True, exist_ok=True)
fps = 30
offset = 1740 * fps
# Exact video edit points relative to 29:00. Captions fade across most
# edits, but 919/920 and 949/950 change directly at the cut.
points = [526,742,862,1035,1182,1346,1491,1576,1745,1922,2102,2359,2504,2732,2847,2977,3120,3248,3482,3608,3740,3904,4050,4241,4418,4574,4767,4930,5102,5289,5470,5624,5763,6023,6171,6377,6557,6722,6876,6980,7130,7330,7478,7700,7855,8056,8211,8354,8509,8738,9346]
rows = [(901+i,offset+a,offset+b) for i,(a,b) in enumerate(zip(points,points[1:])) if 901+i<950]
assert len(rows)==49 and source.is_file()
manifest = Path('clips.json')
original = json.loads(manifest.read_text())
assert len(original)>=900 and all(g['number']==i+1 for i,g in enumerate(original))
def previews(p, seek=0):
    args = [ff,'-nostdin','-loglevel','error','-xerror']
    if seek:
        args += ['-ss',str(seek)]
    args += ['-i',str(p),'-map','0:v:0','-vf','extractplanes=y,scale=128:72:flags=fast_bilinear',
             '-fps_mode','passthrough','-f','rawvideo','-pix_fmt','gray','pipe:1',
             '-map','0:a:0','-f','null','-']
    return np.frombuffer(subprocess.check_output(args),np.uint8).reshape(-1,72,128)
def export(row):
    n,start,end = row
    name = f'{n:04d}.mp4'
    dest = Path('clips')/name
    temp = stage/name
    duration = (end-start)/fps
    if not dest.exists():
        subprocess.run([ff,'-nostdin','-loglevel','error','-xerror','-y','-ss',f'{start/fps:.9f}',
            '-threads','2','-i',str(source),'-t',f'{duration:.9f}','-map','0:v:0','-map','0:a:0',
            '-map_metadata','-1','-c:v','libx264','-threads','2','-preset','veryfast',
            '-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','144k',
            '-af',f'afade=in:d=0.012,afade=out:st={duration-.025:.7f}:d=0.025',
            '-movflags','+faststart',str(temp)], check=True)
    p = dest if dest.exists() else temp
    with p.open('rb') as f:
        head = f.read(65536).split(b'mdat',1)[0]
    assert all(k in head for k in (b'moov',b'avc1',b'mp4a',b'vide',b'soun')),n
    tracks = [struct.unpack_from('>II',md,12) for md in head.split(b'mdhd')[1:]]
    assert len(tracks)==2 and max(abs(b/a-duration) for a,b in tracks)<.06,(n,tracks)
    clip = previews(p)
    assert len(clip)==end-start,(n,len(clip),end-start)
    error = np.abs(clip.astype('i2')-reference[start-offset:end-offset]).mean((1,2))
    assert error.max()<7,(n,error.max(),error.argmax())
    cap = cv2.VideoCapture(str(p))
    assert [round(cap.get(k)) for k in [3,4,5]] == [854,480,fps]
    cap.set(1,(end-start)//2)
    ok,frame = cap.read()
    cap.release()
    assert ok,n
    label = cv2.resize(frame[400:480,:340],(235,55),interpolation=cv2.INTER_AREA)
    print(n, 'verified', len(clip), 'frames, max preview error', round(error.max(),2),flush=True)
    record = dict(number=n,file=dest.as_posix(),source=source.name,startFrame=start,
                  endFrameExclusive=end,durationSeconds=round(duration,3))
    return record,label

reference = previews(source,offset//fps)
with concurrent.futures.ThreadPoolExecutor(2) as pool:
    results = list(pool.map(export,rows))
labels = [label for _,label in results]
labels.append(np.zeros_like(labels[0]))
cv2.imwrite(str(stage/'labels.png'),np.vstack([np.hstack(labels[i:i+5]) for i in range(0,50,5)]))
if '--install' in sys.argv:
    for record,_ in results:
        dest=Path(record['file'])
        if not dest.exists():
            with (stage/dest.name).open('rb') as src,dest.open('xb') as dst:
                shutil.copyfileobj(src,dst)
        if len(original)<record['number']:
            assert len(original)==record['number']-1
            original.append(record)
        else:
            assert original[record['number']-1]==record
    manifest.write_text(json.dumps(original,indent=2))
    print('Installed through goal 949')
