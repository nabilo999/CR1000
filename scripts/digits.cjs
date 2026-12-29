/* Draw the ten counter glyphs on a common 256-unit baseline.
   Run with Node 22+. Each polygon after the outline cuts a counter. */
const {deflateSync,crc32}=require('node:zlib');
const fs=require('node:fs'),path=require('node:path');
const out=path.resolve(__dirname,'../digits');
fs.mkdirSync(out,{recursive:true});
const topHole=[156,48,206,48,191,86,141,86];
const shapes=[
 [[123,0,274,0,295,29,225,222,182,256,23,256,3,225,82,28],[156,48,206,48,154,194,104,194]],
 [[114,0,239,0,170,193,212,193,189,256,0,256,23,193,75,193,121,66,70,66]],
 [[117,0,242,0,277,35,256,102,142,180,262,180,242,256,0,256,30,158,188,73,198,47,149,47,140,75,64,75,81,26]],
 [[92,0,274,0,295,29,269,102,233,126,252,150,226,221,184,256,0,256,23,192,148,192,161,156,77,156,96,103,180,103,195,61,70,61]],
 [[92,0,170,0,125,125,171,125,216,0,294,0,249,125,270,125,247,187,227,187,202,256,124,256,149,187,23,187]],
 [[92,0,296,0,274,61,146,61,135,91,237,91,257,121,222,220,181,256,0,256,23,192,146,192,161,150,38,150]],
 [[123,0,297,0,275,61,151,61,138,98,239,98,258,127,224,222,183,256,22,256,2,225,82,28],[119,150,169,150,153,194,103,194]],
 [[92,0,296,0,276,56,99,256,0,256,179,63,69,63]],
 [[123,0,274,0,295,29,269,101,233,125,251,150,225,222,182,256,23,256,3,225,30,150,66,125,49,101,77,27],topHole,[119,150,169,150,153,194,103,194]],
 [[123,0,274,0,295,29,226,218,184,256,0,256,29,175,104,175,98,192,147,192,167,145,68,145,45,114,83,27],topHole]
];
function number(n){const b=Buffer.alloc(4);b.writeUInt32BE(n);return b}
function chunk(name,data){
 const body=Buffer.concat([Buffer.from(name),data]);
 return Buffer.concat([number(data.length),body,number(crc32(body))]);
}
const scale=3,w=300*scale,h=256*scale;
function render(polygons,digit){
 const pixels=Buffer.alloc(h*(4*w+1));
 for(let row=0;row<h;row++){
  const y=(row+.5)/scale,t=y/256;
  const edges=[];
  for(const poly of polygons){
   for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
    const a=poly[i+1],b=poly[j+1];
    if((a>y)!==(b>y))edges.push(scale*(poly[i]+(poly[j]-poly[i])*(y-a)/(b-a)));
   }
  }
  edges.sort((a,b)=>a-b);
  // Rotated halftone screen. Dot size and ink density increase towards the baseline.
  const level=Math.max(0,(t-.32)/.68);
  const radius=.04+.365*level;
  const green=234-29*Math.sin(t*Math.PI*.87),blue=115*Math.pow(1-t,2.75)+1;
  for(let k=0;k<edges.length;k+=2){
   const a=edges[k],b=edges[k+1];
   for(let col=Math.floor(a);col<b;col++){
    const x=(col+.5)/scale,u=(x+y)/4.55,v=(x-y)/4.55;
    const dist=Math.hypot(u-Math.round(u),v-Math.round(v));
    const ink=1-Math.min(1,level*2.25)*Math.max(0,Math.min(1,(radius-dist)*10+.5));
    const p=row*(w*4+1)+1+col*4;
    pixels[p]=Math.round(255*ink); pixels[p+1]=Math.round(green*ink); pixels[p+2]=Math.round(blue*ink);
    pixels[p+3]=Math.round(255*(Math.min(col+1,b)-Math.max(col,a)));
   }
  }
 }
 const header=Buffer.concat([number(w),number(h),Buffer.from([8,6,0,0,0])]);
 fs.writeFileSync(path.join(out,digit+'.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),
  chunk('IHDR',header),chunk('IDAT',deflateSync(pixels,{level:9})),chunk('IEND',Buffer.alloc(0))]));
}
shapes.forEach(render);
