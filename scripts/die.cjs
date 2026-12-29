// Render one looping roll as a transparent pixel-art strip. Run with Node 22+.
const {crc32,deflateSync}=require('node:zlib');
const fs=require('node:fs'),path=require('node:path');
const size=72, frames=54, scale=16.5, radius=.235;
const {sin,cos,PI,abs,max,min,hypot}=Math;
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>a.map(v=>v/hypot(...a));
const rotate=(v,a,t)=>{
 const [x,y,z]=v,[i,j,k]=a,c=cos(t),s=sin(t),d=dot(a,v)*(1-c);
 return [c*x+s*(j*z-k*y)+i*d,c*y+s*(k*x-i*z)+j*d,c*z+s*(i*y-j*x)+k*d];
};
const corner=.54,diag=[[-corner,-corner],[corner,corner]],four=[...diag,[-corner,corner],[corner,-corner]];
const pips=[[],[[0,0]],diag,[...diag,[0,0]],four,[...four,[0,0]],[...four,[-corner,0],[corner,0]]];
const white=['606060','858585','a1a1a1','b5b5b5','cacaca','dedede','e9e9e9','f4f4f4','fafafa','ffffff'];
const color=i=>parseInt(white[min(9,max(0,Math.floor(i)))],16);
const light=unit([-.38,.8,.45]),rim=unit([.9,.3,-.2]);
function pixel(x,y,axes){
 const [right,up,eye]=axes;
 // March an orthographic ray against a cube with rounded edges.
 let z=1.76,p,n;
 for(let step=0;step<42;step++){
  p=right.map((r,i)=>r*x+up[i]*y+eye[i]*z);
  const q=p.map(v=>max(0,abs(v)-1+radius)),dist=hypot(...q)-radius;
  if(dist<.001){
   const normal=unit(q.map((d,i)=>d*Math.sign(p[i])));
   n=axes.map(axis=>dot(axis,normal));
   break;
  }
  z-=dist;
  if(z<-1.74)return;
 }
 if(!n)return;
 const axis=p.map(abs).indexOf(max(...p.map(abs)));
 const face=[3,1,5][axis],u=p[(axis+1)%3],v=p[(axis+2)%3];
 for(const [a,b] of pips[p[axis]>0?face:7-face]){
  const du=u-a,dv=v-b,d=hypot(du,dv);
  const edge=du*up[(axis+1)%3]+dv*up[(axis+2)%3];
  if(d<(face===1?.208:.182)){
   if(edge<-.092)return 0x303030;
   return edge>.08?0x060606:0x121212;
  }
  if(d<(face===1?.25:.225))return edge<0?0xffffff:0x707070;
 }
 const diffuse=dot(n,light), spec=max(0,dot(n,[0,.71,.704]))**14;
 const edge=max(0,dot(n,rim));
 const strength=3.65+4.25*diffuse+.56*y+spec*2.4+edge**4*5;
 if(n[2]<.18)return color(1.6+max(0,n[1])*6);
 return color(strength);
}
function frame(i){
 // A high tumbling arc followed by a short bounce and a pause at rest.
 const t=min(1,i/40),arc=t<.74?t/.74:(t-.74)/.26;
 const height=4*arc*(1-arc)*(t<.74?8.5:2.4);
 const turn=2*PI*(1-(1-t)**1.55)+.22*sin(PI*arc)*(t<.74?0:1);
 const axes=[[1,0,0],[0,1,0],[0,0,1]].map(v=>{
  v=rotate(v,[0,0,1],.13);
  v=rotate(v,[1,0,0],-.56);
  v=rotate(v,[0,1,0],.74);
  v=rotate(v,unit([.8,-.7,.48]),turn);
  return rotate(v,[0,1,0],.8*sin(PI*t));
 });
 const out=[];
 for(let y=0;y<size;y++){
  for(let x=0;x<size;x++){
   const cx=x+.5-size/2,cy=36-y-.5-height;
   const value=pixel(cx/scale,cy/scale,axes);
   if(value!==undefined)out.push(((value<<8)|255)>>>0);
   else{
    const r=hypot(cx/(18-height*.42),(y-65)/2.25);
    const alpha=max(0,Math.round((1-r)*(128-height*7)));
    out.push(alpha>8&&((x+y)%2===0||r<.36)?(0xbcbcbc00+alpha):0);
   }
  }
 }
 return out;
}
function word(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(tag,data){
 const body=Buffer.concat([Buffer.from(tag),data]);
 return Buffer.concat([word(data.length),body,word(crc32(body))]);
}
function png(w,h,read){
 const pixels=Buffer.alloc((4*w+1)*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)pixels.writeUInt32BE(read(x,y),y*(4*w+1)+1+x*4);
 const header=Buffer.concat([word(w),word(h),Buffer.from([8,6,0,0,0])]);
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',header),
  chunk('IDAT',deflateSync(pixels,{level:9})),chunk('IEND',Buffer.alloc(0))]);
}
const strip=Array.from({length:frames},(_,i)=>frame(i));
fs.writeFileSync(path.join(__dirname,'../assets/die.png'),
 png(size*frames,size,(x,y)=>strip[Math.floor(x/size)][y*size+x%size]));
