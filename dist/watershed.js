// Cross-sections from the spring to the lip. Each row gives x, z, water elevation
// and half-width in metres. Short, steep reaches define the two rock ledges.
export const sections=[
  [-11.6,-7.1,6.29,.48],[-10.8,-6.8,6.24,.48],[-9.9,-6.2,6.21,.48],[-9.1,-5.5,6.19,.48],[-8.6,-4.8,6.15,.46],[-8.35,-4.05,6.1,.62],[-8.02,-3.40,6.02,.70],
  [-7.82,-3.02,5.84,.66],[-7.60,-2.62,3.86,.70],[-7.33,-2.11,3.68,1.0],
  [-7.14,-1.33,3.58,.88],[-7.03,-.77,3.52,.75],[-6.91,-.28,1.68,.75],
  [-6.76,.35,1.48,.99],[-6.52,1.08,1.18,1.12],[-6.04,1.91,.79,1.26],
  [-5.40,2.8,.58,1.36],[-4.39,3.46,.48,1.45],[-3.15,3.86,.41,1.28],
  [-1.88,3.96,.39,1.10],[-.63,3.96,.38,1.08],[.65,3.96,.37,1.10],
  [1.91,4.13,.34,1.20],[3.07,4.63,.31,1.37],[3.97,5.42,.27,1.47],
  [4.45,6.42,.23,1.41],[4.60,7.51,.19,1.29],[4.44,8.48,.16,1.21],
  [4.09,9.54,.13,1.12],[3.88,10.55,.10,1.06],[3.86,11.49,.09,1.03],[3.55,13.1,.08,1.0],[3.44,15.30,.07,1.03]
];
export const half=15.264, count=96, cell=half*2/count;
const points=[...sections];
// The falling nappe leaves the lip horizontally; gravity curves it downward.
for(let i=1;i<=22;i++){
  const t=i/22;
  points.push([3.44,15.30+1.20*t,.07-5.4*t*t,1.03*(1-.36*t)]);
}
const segments=[],distance=[0];
for(let i=0;i<points.length-1;i++){
  const [x,z,y,w]=points[i],[X,Z,Y,W]=points[i+1],dx=X-x,dz=Z-z,dy=Y-y;
  const run=Math.hypot(dx,dz),length=Math.hypot(run,dy);
  segments.push({x,z,y,w,dx,dz,dy,dw:W-w,run,length});
  distance.push(distance[i]+length);
}
export const streamLength=distance.at(-1);
export function sampleStream(d,side=0){
  d=Math.max(0,Math.min(d,streamLength));let lo=0,hi=segments.length;
  while(hi-lo>1){const k=(lo+hi)>>1;if(distance[k]<=d)lo=k;else hi=k;}
  const s=segments[lo],t=(d-distance[lo])/s.length,offset=(s.w+s.dw*t)*side;
  // Interpolate cross-section normals to keep both banks joined through bends.
  const normal=(i)=>{
    const a=segments[Math.max(0,i-1)],b=segments[Math.min(i,segments.length-1)];
    const vx=a.dx/a.run+b.dx/b.run,vz=a.dz/a.run+b.dz/b.run,l=Math.hypot(vx,vz);
    return [-vz/l,vx/l];
  };
  const a=normal(lo),b=normal(lo+1);
  return {x:s.x+s.dx*t+offset*(a[0]+(b[0]-a[0])*t),z:s.z+s.dz*t+offset*(a[1]+(b[1]-a[1])*t),
    y:s.y+s.dy*t,slope:s.dy/s.run,fall:lo>=sections.length-1};
}
export function reach(x,z){
  let best=Infinity,res;
  for(let i=0;i<sections.length-1;i++){
    const s=segments[i],t=Math.max(0,Math.min(1,((x-s.x)*s.dx+(z-s.z)*s.dz)/(s.run*s.run)));
    const dist=Math.hypot(x-s.x-s.dx*t,z-s.z-s.dz*t);
    if(dist<best){best=dist;res={dist,width:s.w+s.dw*t,y:s.y+s.dy*t};}
  }
  return res;
}
export function ground(x,z){
  const r=reach(x,z);
  const ridge=(cx,cz,wx,wz,h)=>h*Math.max(0,1-Math.hypot((x-cx)/wx,(z-cz)/wz));
  const mountain=Math.max(ridge(-8.55,-6.35,6.4,8.65,10.4),ridge(-6.15,-7.55,4.65,6.55,8.35),ridge(-9.28,-1.70,4.0,6.25,5.8),ridge(-3.8,-7.9,4,4.7,4.8));
  const detail=.26*Math.sin(x*1.66+z*.56)+.18*Math.sin(z*2.04-x*.91)+.25*Math.cos(x*.61+z*.93);
  const meadow=1.03+.12*Math.sin(x*.76+z*.39)+.09*Math.cos(z*1.25-x*.24);
  const natural=meadow+Math.max(0,mountain+detail*Math.min(1,mountain));
  const bank=Math.max(0,Math.min(1,(r.dist-r.width*.91)/1.11));
  const bed=r.y-.58+.12*Math.min(1,r.dist/r.width);
  const shoulder=Math.max(0,1-Math.max(0,r.dist-r.width-.8)/1.6);
  const bankTop=natural+Math.max(0,r.y+.37-natural)*shoulder;
  const land=bed+(bankTop-bed)*bank;
  const basin=Math.max(Math.abs((x+12.45)/1.83),Math.abs((z+8.80)/1.7));
  if(basin<1)return 5.94;
  if(basin<1.35 && !(r.dist<r.width+.12))return Math.round((7.75+(land-7.75)*((basin-1)/.35))/.2)*.2;
  return Math.round(land/.20)*.20;
}
