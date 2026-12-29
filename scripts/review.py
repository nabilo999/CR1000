import sys
sys.path.insert(0,'.tools')
import numpy as np,cv2,os
def read(p,h,w):
 p='work/'+p+'.bin'
 return np.memmap(p,mode='r',dtype='u1',shape=(os.stat(p).st_size//(w*h),h,w))
a=read('labels',32,320);b=read('tiny',45,80)
import json
rows=json.load(open("work/bounds.json"))
for offset in [0,300,600]:
 montage=[];labels=[]
 for n,s,e in rows[offset:offset+300]:
  img=b[e-23].copy()
  cv2.putText(img,str(n),(0,10),0,.3,255)
  montage.append(img)
  frames=a[s+16:e-6:max(1,(e-s-23)//10),:16,:]
  text=np.median(frames,axis=0).astype('uint8')
  tophat=cv2.morphologyEx(text,cv2.MORPH_TOPHAT,np.ones((5,5),np.uint8))
  x=np.flatnonzero((tophat>37).sum(axis=0)>3)
  pos=max(0,x[0]-2) if len(x) else 0
  labels.append(text[:,pos:pos+44] if pos<276 else text[:,:44])
 def grid(m,cols):return np.vstack([np.hstack(m[i:i+cols]) for i in range(0,len(m),cols)])
 cv2.imwrite('work/m%d.png'%offset,grid(montage,15))
 cv2.imwrite('work/l%d.png'%offset,cv2.resize(grid(labels,10),None,fx=1.6,fy=1.6))
