import * as T from 'three';
import {canal,canalDistance,cell,count,ground,half,inPaddy,lake,lakeRadius} from './watershed.js';

export function buildLowlands(scene,shape,beam,rand){
  // A fixed lake stage and irrigation sill keep these waters independent of wheel speed.
  const points=[],colors=[],indices=[],color=new T.Color();
  const deep=new T.Color('#19869b'),shallows=new T.Color('#72d4b5');
  for(let i=0;i<count;i++)for(let j=0;j<count;j++){
    const x=-half+cell*(i+.5),z=-half+cell*(j+.5);
    if(x<8 || z<4 || ground(x,z)>.025)continue;
    const r=lakeRadius(x,z),field=inPaddy(x,z);
    if(r>1.13 && canalDistance(x,z)>.57 && !field)continue;
    const k=points.length/3,y=field?.019:.026;
    const tint=field?'#95ac79':null;
    for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      const px=x+a*cell/2,pz=z+b*cell/2;
      points.push(px,y,pz);
      color.copy(deep).lerp(shallows,Math.min(.96,.12+.65*r*r+.05*Math.sin(px*1.6+pz*2.8)));
      if(tint)color.set(tint);
      colors.push(color.r,color.g,color.b);
    }
    indices.push(k,k+1,k+2,k,k+2,k+3);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  const water=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.43}));water.receiveShadow=true;scene.add(water);

  // A cambered footbridge crosses the entire millrace, with stone landings on both banks.
  const bridgeZ=12.94,deck=x=>1.22+.32*Math.sin(Math.PI*(x-.92)/5.52);
  for(let i=0;i<24;i++){
    const x=.92+(i+.5)*.23;
    shape(x,deck(x),bridgeZ,.221,.14,1.18,i%3?'#bd8951':'#a97142');
  }
  for(const z of [bridgeZ-.54,bridgeZ+.54]){
    for(let i=0;i<=6;i++){
      const x=.92+i*.92,y=deck(x);
      shape(x,y+.30,z,.12,.85,.12,'#674933');
      if(i){
        const last=x-.92;
        beam(last,deck(last)+.69,z,x,y+.69,z,.085,.105,'#a97846');
        beam(last,deck(last)-.14,z,x,y-.14,z,.17,.15,'#644c38');
      }
      if(i===0||i===6)shape(x,.77,z,.37,.83,.34,'#84908c');
    }
  }
  for(const sign of [-1,1])for(let i=0;i<5;i++){
    const x=(sign<0?.92:6.44)+sign*(.28+i*.38),z=bridgeZ+.16*Math.sin(i*.6);
    shape(x,ground(x,z)+.045,z,.35,.09,1.06,'#bea882');
  }

  // Half flooded with ordered young rice, half freshly turned, ridged soil.
  for(let row=0;row<9;row++){
    const x=16.47+row*.36;
    for(let j=0;j<13;j++){
      const z=5.55+j*.4;
      shape(x,.27,z,.20,.17,.43,j%3?'#926849':'#9a7050',0,(rand()-.5)*.06);
    }
  }
  for(let row=0;row<9;row++)for(let j=0;j<14;j++){
    const x=19.86+row*.365,z=5.55+j*.39,h=.22+rand()*.14;
    shape(x,.02+h/2,z,.048,h,.05,'#57933f');
    shape(x-.052,.02+h*.43,z,.046,h*.84,.05,'#89b74d',0,0,.35);
    shape(x+.055,.02+h*.48,z,.04,h*.91,.044,'#a2c950',0,0,-.31);
  }
  for(const [x,z,w,d] of [[19.65,8.12,.17,5.65],[17.94,10.89,3.4,.18],[22.04,10.89,2.0,.18]]){
    shape(x,.20,z,w,.33,d,'#a98b5b');
  }
  for(let i=0;i<38;i++){
    const a=i*2.39996, r=.94+rand()*.10,k=1+.065*Math.sin(3*a)+.042*Math.cos(5*a);
    const x=lake.x+Math.cos(a)*lake.rx*r*k,z=lake.z+Math.sin(a)*lake.rz*r*k;
    if(canalDistance(x,z)<.7 || x<10.8 && z<19)continue;
    for(let j=0;j<3;j++){
      const h=.28+rand()*.45,px=x+rand()*.18,pz=z+rand()*.12;
      shape(px,Math.max(.02,ground(px,pz))+h/2,pz,.045,h,.05,j===1?'#a3b14e':'#708e43',0,0,(rand()-.5)*.22);
    }
  }
  // The grid service is buried. Its termination is visible in the island cut face.
  const edge=count*cell-half;
  const cabinetY=ground(4.14,-2.95);
  shape(4.14,cabinetY+.47,-2.95,.70,.91,.50,'#596e6b');
  shape(4.14,cabinetY+.61,-2.688,.43,.19,.038,'#e9bd64');
  beam(4.14,cabinetY,-2.95,4.14,-1.52,-2.95,.20,.20,'#394e50');
  beam(4.14,-1.52,-2.95,edge+.16,-1.52,-2.95,.23,.23,'#394e50');
  shape(edge+.04,-1.52,-2.95,.12,.65,.74,'#929a91');
  for(const dz of [-.12,.12])shape(edge+.15,-1.52,-2.95+dz,.17,.13,.13,'#b38850');

  const fish=[];
  for(let i=0;i<15;i++){
    const group=new T.Group();group.userData.moving=true;scene.add(group);
    const small=i>=10,sz=small?.52:.78+rand()*.30;
    group.scale.setScalar(sz);
    const tint=['#315e64','#c17b47','#506f66'][i%3];
    shape(0,0,0,.42,.083,.135,tint,0,0,0,group);
    shape(-.23,0,.032,.14,.054,.14,tint,0,-.38,0,group);
    shape(.06,.049,0,.10,.023,.058,'#9ab9a3',0,0,0,group);
    fish.push({group,phase:rand()*6.28,speed:.15+rand()*.14,r:.9+rand()*2.85,small});
  }
  const lengths=canal.slice(1).map(([x,z],i)=>Math.hypot(x-canal[i][0],z-canal[i][1]));
  const pathLength=lengths.reduce((a,b)=>a+b);
  // Short streaks track the gravity-fed irrigation current from the lake to the rice.
  const streaks=Array.from({length:10},()=>{
    const streak=new T.Group();
    streak.userData.moving=true;
    shape(0,0,0,.17,.008,.026,'#d3f3db',0,0,0,streak);
    scene.add(streak);
    return streak;
  });
  function canalPosition(group,distance,forward,offset,height){
    let k=0;
    while(k<lengths.length-1 && distance>lengths[k])distance-=lengths[k++];
    const [sx,sz]=canal[k],[ex,ez]=canal[k+1],t=distance/lengths[k];
    const dx=ex-sx,dz=ez-sz;
    group.position.set(sx+dx*t+offset*dz/lengths[k],height,sz+dz*t-offset*dx/lengths[k]);
    group.rotation.y=-Math.atan2(dz,dx)+(forward?0:Math.PI);
  }
  return time=>{
    streaks.forEach((streak,i)=>{
      canalPosition(streak,(i*pathLength/streaks.length+time*.31)%pathLength,true,.14*Math.sin(i*4),.037);
    });
    for(const [i,f] of fish.entries()){
      const a=time*f.speed+f.phase;let x,z,dx,dz;
      if(f.small){
        const distance=pathLength*(.5+.47*Math.sin(a*.64));
        canalPosition(f.group,distance,Math.cos(a*.64)>=0,.10*Math.sin(i*4),.043);
        continue;
      }else{
        x=lake.x+f.r*Math.cos(a);z=lake.z+.67*f.r*Math.sin(a)+.25*Math.sin(2*a+i);
        dx=-f.r*Math.sin(a);dz=.67*f.r*Math.cos(a)+.5*Math.cos(2*a+i);
      }
      f.group.position.set(x,.043+.009*Math.sin(3*a),z);
      f.group.rotation.y=-Math.atan2(dz,dx)+.08*Math.sin(4*time+i);
    }
  };
}
