import * as T from 'three';
import {ground} from './watershed.js';
import {capacity} from './station.js';

export function buildVillage(scene,shape,beam){
  const lampGroups=[],cube=new T.BoxGeometry(1,1,1);
  function lamp(x,y,z,w,h,d,circuit){
    const m=new T.Mesh(cube,new T.MeshBasicMaterial({color:'#ffda82'}));
    m.position.set(x,y,z);m.scale.set(w,h,d);m.userData.moving=true;m.userData.luminous=true;
    scene.add(m);lampGroups.push([m,circuit]);
  }
  function cottage(x,z,roof,wall,id){
    const b=ground(x,z),w=2.6,depth=2.35;
    shape(x,b+.13,z,w+.17,.40,depth+.15,'#92948a');
    shape(x,b+1.02,z,w,1.64,depth,wall);
    for(const a of [-1,1]){
      shape(x+a*1.24,b+1.06,z+1.18,.13,1.61,.14,'#71553b');
      for(let j=0;j<8;j++){
        const width=1.54/8,y=b+2.73-j*.128;
        shape(x+a*(j+.5)*width,y,z,width+.05,.18,2.74,roof);
        if(j>0)shape(x+a*j*.16,y-.26,z,.25,.49,2.33,wall);
      }
    }
    shape(x+.67,b+2.63,z-.48,.38,.93,.41,'#947c69');
    shape(x+.67,b+3.13,z-.48,.49,.12,.50,'#c2b49d');
    shape(x+.27,b+.77,z+1.19,.44,1.20,.09,'#6e4a32');
    for(const [wx,wz,side] of [[x-.7,z+1.21,0],[x+.88,z+1.21,0],[x+1.32,z+.42,1],[x+1.32,z-.53,1]]){
      shape(wx,b+1.15,wz,side?.08:.52,.65,side?.52:.08,'#40535a');
      lamp(wx+(side?.047:0),b+1.15,wz+(side?0:.047),side?.035:.41,.51,side?.41:.035,id);
      shape(wx+(side?.075:0),b+1.14,wz+(side?0:.075),side?.045:.45,.047,side?.45:.045,'#73563a');
    }
  }
  const houses=[[11.65,4.15,'#5f8590','#e7d2a2'],[10.7,11.1,'#ac6144','#e8c394'],[-3.3,12.0,'#66798e','#e1cd9d'],[-9.5,10.9,'#aa694a','#e9cfab']];
  houses.forEach((a,i)=>cottage(...a,i));
  function pole(x,z,id){
    const y=ground(x,z);shape(x,y+1.53,z,.13,3.06,.13,'#8a6645');
    shape(x,y+2.89,z,.74,.11,.13,'#646d68');
    shape(x,y+2.58,z+.18,.28,.08,.44,'#515c5d');lamp(x,y+2.48,z+.32,.18,.17,.18,id);
    for(const s of [-1,1])shape(x+s*.26,y+3.04,z,.10,.21,.10,'#cedcd2');
    return [x,y+3.11,z];
  }
  const poles=[[1.62,1.67,0],[6.9,3.05,0],[11.6,2.44,0],[10.8,8.99,1],[6.95,10.93,1],[-.35,10.12,2],[-5.6,10.2,2],[-9.6,8.94,3]].map(p=>pole(...p));
  for(let i=1;i<poles.length;i++){
    const [a,b]=poles.slice(i-1,i+1);
    for(const offset of [-.26,.26]){
      let last=[a[0]+offset,a[1],a[2]];
      for(let j=1;j<=5;j++){const t=j/5,next=[a[0]+(b[0]-a[0])*t+offset,a[1]+(b[1]-a[1])*t-.31*4*t*(1-t),a[2]+(b[2]-a[2])*t];
        beam(...last,...next,.037,.037,'#465456');last=next;}
    }
  }
  // Individual service drops join the distribution line to the cottage eaves.
  houses.forEach(([x,z],i)=>{
    const from=poles[[2,3,6,7][i]],to=[x+.85,ground(x,z)+2.04,z-1.05];
    const mid=from.map((v,k)=>(v+to[k])/2-(k===1?.23:0));
    beam(...from,...mid,.033,.033,'#465456');beam(...mid,...to,.033,.033,'#465456');
    for(let j=0;j<5;j++){
      const px=x+.27+.1*Math.sin(j),pz=z+1.31+j*.30;
      shape(px,ground(px,pz)+.055,pz,.53,.09,.25,'#b6ac91');
    }
  });
  for(const [x,z] of [[-10.7,13.1],[-5.6,7.0],[9,-11.4],[11.5,-10.8]]){
    const y=ground(x,z);shape(x,y+.05,z,3.35,.15,2.12,'#88684b');
    for(let j=0;j<6;j++)for(let i=0;i<15;i++){const px=x-1.51+i*.21,pz=z-.82+j*.32,h=.28+.11*Math.sin(i*13+j*8);
      shape(px,y+.16+h/2,pz,.067,h,.07,'#8b9b44');shape(px,y+.17+h,pz,.13,.16,.10,j%2?'#e7bd62':'#ceaa50');}
  }
  const basin=new T.Mesh(cube,new T.MeshStandardMaterial({color:'#3da8b2',roughness:.4}));
  basin.position.set(-12.45,6.8,-8.8);basin.scale.set(3.67,.13,3.4);basin.userData.moving=true;scene.add(basin);
  for(const x of [-14.36,-10.54])shape(x,6.74,-8.8,.26,1.77,3.72,'#8a9390');
  shape(-12.45,6.74,-10.57,4.03,1.77,.21,'#949c94');
  for(const [x,w] of [[-13.22,2.36],[-10.69,.34]])shape(x,6.74,-7.07,w,1.77,.24,'#8c9791');
  const gate=new T.Mesh(cube,new T.MeshStandardMaterial({color:'#6c5943'}));gate.position.set(-11.45,6.46,-7.08);gate.scale.set(1.18,1.14,.17);gate.userData.moving=true;scene.add(gate);
  for(const x of [-12.07,-10.84])shape(x,7.21,-7.08,.13,2.2,.19,'#616f73');
  shape(-11.45,8.31,-7.08,1.43,.13,.22,'#657679');
  // An open-sided generator bay on the mill's front wall shows the driven shaft.
  shape(-.63,1.03,2.39,1.77,.29,1.18,'#8f9290');
  shape(-.62,1.63,2.32,1.25,.98,.78,'#45736e');
  for(let i=0;i<8;i++)shape(-1.2+i*.16,1.65,2.75,.07,.82,.11,'#73908a');
  shape(.28,1.65,2.37,.47,.82,.63,'#46565b');
  // Two storage cabinets beside the mill, with vented doors and a shared plinth.
  const padY=ground(3.1,-1.85);
  shape(3.1,padY+.10,-1.85,1.65,.20,.97,'#989f97');
  for(const x of [2.73,3.47]){
    shape(x,padY+.82,-1.85,.70,1.23,.78,'#568078');
    shape(x,padY+1.46,-1.85,.74,.08,.82,'#586869');
    for(let j=0;j<4;j++) shape(x,padY+.52+j*.10,-1.445,.42,.035,.035,'#394e50');
    shape(x,padY+1.17,-1.445,.29,.11,.035,'#c6cd9f');
  }
  // Spring and sluice meet outside the reservoir wall.
  const spring=new T.Group();spring.position.set(-12.72,6.90,-5.53);
  spring.rotation.y=Math.atan2(1.40,1.24);spring.userData.moving=true;scene.add(spring);
  for(let i=0;i<11;i++){
    shape((i+.5)*.17,-i*.059,0,.18,.075,.56,i%4?'#56bdc3':'#8ddace',0,0,-.32,spring);
  }
  for(const [x,y,z,w,h,d] of [[-12.97,6.96,-5.52,.4,.7,.7],[-12.72,7.21,-5.48,.63,.23,.78],[-12.65,6.94,-5.23,.49,.52,.28]]){
    shape(x,y,z,w,h,d,'#85918c');
  }
  const outlet=new T.Mesh(cube,new T.MeshStandardMaterial({color:'#77d4d6'}));
  outlet.userData.moving=true;scene.add(outlet);
  return (s,opening)=>{
    const springFlow=Math.max(0,s.sourceFlow-s.release);
    spring.scale.z=Math.min(1.35,Math.sqrt(springFlow/3));
    const height=Math.max(.05,1.31*s.volume/capacity-.16);
    outlet.position.set(-11.46,6.27+height/2,-6.94);
    outlet.scale.set(Math.min(.92,s.release*.26),height,.17);outlet.visible=s.release>.005;
    basin.position.y=6.12+1.31*s.volume/capacity;
    gate.position.y=6.41+opening*.94;
    const online=s.poweredHomes;
    for(const [m,id] of lampGroups)m.visible=id<online;
    return online;
  };
}
