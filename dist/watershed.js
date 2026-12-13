// Cross-sections from the headwaters to the lake. Each row gives x, z, water elevation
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
  [4.09,9.54,.13,1.12],[3.88,10.55,.10,1.06],[3.86,11.49,.09,1.03],[3.62,12.9,.08,1.03],
  [3.72,14.3,.07,1.06],[4.22,15.5,.06,1.12],[5.25,16.65,.045,1.18],
  [6.62,17.44,.035,1.24],[8.22,17.93,.025,1.34],[10.1,18.21,.016,1.45],[12.25,18.32,.01,1.54]
];
export const half=15.264, cell=2*half/96, count=124;
export const lake={x:15.2,z:18.4,rx:5.65,rz:4.15,y:0};
export function lakeRadius(x,z){
  const dx=(x-lake.x)/lake.rx,dz=(z-lake.z)/lake.rz,a=Math.atan2(dz,dx);
  return Math.hypot(dx,dz)/(1+.065*Math.sin(3*a)+.042*Math.cos(5*a));
}
export const canal=[[18.1,16.35],[19.45,14.75],[19.45,13.4],[20.6,12.25],[20.6,10.6]];
export function canalDistance(x,z){
  let best=Infinity;
  for(let i=1;i<canal.length;i++){
    const [a,b]=canal[i-1],[c,d]=canal[i],dx=c-a,dz=d-b;
    const t=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)));
    best=Math.min(best,Math.hypot(x-a-t*dx,z-b-t*dz));
  }
  return best;
}
export function inPaddy(x,z){return x>=16.25&&x<=23.05&&z>=5.3&&z<=10.9;}
const points=sections;
const segments=[],distance=[0];
for(let i=0;i<points.length-1;i++){
  const [x,z,y,w]=points[i],[X,Z,Y,W]=points[i+1],dx=X-x,dz=Z-z,dy=Y-y;
  const run=Math.hypot(dx,dz),length=Math.hypot(run,dy);
  segments.push({x,z,y,w,dx,dz,dy,dw:W-w,run,length});
  distance.push(distance[i]+length);
}
export const streamLength=distance.at(-1);
export const wheelFraction=distance[20]/streamLength;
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
    y:s.y+s.dy*t,slope:s.dy/s.run};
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
  // Cut a separate spring run diagonally from a rock opening to the millrace.
  const sx=-12.72,sz=-5.53,dx=1.24,dz=-1.40;
  const t=Math.max(0,Math.min(1,((x-sx)*dx+(z-sz)*dz)/(dx*dx+dz*dz)));
  const springDistance=Math.hypot(x-sx-t*dx,z-sz-t*dz);
  if(springDistance<.49)return 6.04+.72*(1-t);
  const basin=Math.max(Math.abs((x+12.45)/1.83),Math.abs((z+8.80)/1.7));
  if(basin<1)return 5.94;
  if(basin<1.35 && !(r.dist<r.width+.12))return Math.round((7.75+(land-7.75)*((basin-1)/.35))/.2)*.2;
  let carved=land;
  if(x>8 && z>12){
    const shore=lakeRadius(x,z);
    carved=Math.min(carved,-.78+Math.max(0,shore-.78)*4.15);
  }
  if(x>15 && z>4){
    const channel=canalDistance(x,z);
    // A low earthen berm leaves the narrow irrigation run visible from the mill.
    carved=Math.min(carved,-.36+Math.max(0,channel-.27)*3.1,.2+Math.max(0,channel-.6)*.62);
    const border=Math.max(16.25-x,x-23.05,5.3-z,z-10.9);
    if(border>=0)carved=Math.min(carved,.38+border*.65);
    if(inPaddy(x,z)) carved=Math.min(carved,x>=19.65?-.14:.14);
  }
  return Math.round(carved/.20)*.20;
}
