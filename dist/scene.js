import {buildLowlands} from './lowlands.js';
import {buildVillage} from './village.js';
import * as T from 'three';
import {ground,sampleStream,streamLength} from './watershed.js';
import {buildTerrain} from './terrain.js';
import {buildRiver} from './river.js';
import {radius, hubY, blades} from './physics.js';

export function buildMill(scene) {
  let seed = 18431;
  const rand = () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const pick = a => a[Math.floor(rand()*a.length)];
  const box = new T.BoxGeometry(1,1,1), cylinder = new T.CylinderGeometry(.5,.5,1,12);
  const steelColors=new Set(['#697e87','#c6d1cc','#647984','#526875','#98a9aa','#d3d9d2','#62767d','#5b7079']);
  const steel=new T.MeshStandardMaterial({roughness:.43,metalness:.42,flatShading:true});
  const buckets = new Map(), dummy = new T.Object3D(), color = new T.Color();
  const material = new T.MeshStandardMaterial({roughness:.92,flatShading:true});
  const wheel = new T.Group(); wheel.position.set(-.63,hubY,3.96); wheel.userData.moving=true;scene.add(wheel);
  function shape(x,y,z,w,h,d,c,rx=0,ry=0,rz=0,parent=scene,geo=box) {
    if(!buckets.has(parent)) buckets.set(parent,new Map());
    const map=buckets.get(parent); if(!map.has(geo)) map.set(geo,[]);
    dummy.position.set(x,y,z);dummy.rotation.set(rx,ry,rz);dummy.scale.set(w,h,d);dummy.updateMatrix();
    map.get(geo).push([dummy.matrix.clone(),c]);
  }
  function beam(x1,y1,z1,x2,y2,z2,w,d,col,parent=scene) {
    const v=new T.Vector3(x2-x1,y2-y1,z2-z1),len=v.length();
    const rot=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
    shape((x1+x2)/2,(y1+y2)/2,(z1+z2)/2,w,len,d,col,rot.x,rot.y,rot.z,parent);
  }
  // Palette for stone and timber.
  const stone=['#758084','#859093','#8a9290','#64747a','#939995','#7e8789'];
  const logs=['#835435','#986a42','#ab7847','#94623a','#ae804e'];
  const dark='#503d30', timber='#674933', cream='#ead6ad';
  buildTerrain(scene,shape,rand);
  const updateRiver=buildRiver(scene,rand);
  // Mill foundation, plaster walls, exposed framing and a shingled gable roof.
  const cx=-.65, front=1.78, back=-2.08, width=4.15, eave=3.83, peak=5.44;
  for(let j=0;j<3;j++)for(let i=0;i<8;i++)shape(cx-width/2+(i+.5)*width/8,.71+j*.23,front+.06,width/8-.025,.21,.32,pick(stone));
  shape(cx,1.06,-.15,width+.12,.65,3.95,'#93958a');
  shape(cx,2.53,-.15,width,2.60,3.86,cream);
  for(const z of [front+.035,back-.035]){
    for(const x of [cx-width/2,cx-1.04,cx,cx+1.04,cx+width/2])shape(x,2.54,z,.15,2.66,.15,timber);
    for(const y of [1.35,2.29,3.78])shape(cx,y,z,width+.22,.15,.17,dark);
    for(let k=-10;k<=10;k++){
      const h=1.6*(1-Math.abs(k)/10.8);shape(cx+k*.19,eave+h/2,z,.195,h,.13,'#e5cda6');
    }
    shape(cx,4.51,z+.045,.15,1.46,.14,timber);
    for(const s of [-1,1])beam(cx+s*.97,eave,z+.06,cx,4.8,z+.06,.10,.13,timber);
  }
  for(const s of [-1,1]){
    const x=cx+s*(width/2+.02);
    for(const z of [-2.04,-.77,.55,1.73])shape(x,2.55,z,.15,2.65,.15,timber);
    for(const y of [1.35,2.30,3.78])shape(x,y,-.15,.16,.14,3.96,dark);
    beam(x,1.46,-.67,x,2.26,.44,.115,.12,timber);
    beam(x,2.36,.62,x,3.70,1.65,.12,.12,timber);
  }
  function windowAt(x,y,z,side=false,sz=.72){
    const pane=(u,v,w,h,d,c,depth)=>shape(x+(side?depth:u),y+v,z+(side?u:depth),side?d:w,h,side?w:d,c);
    pane(0,0,sz+.19,sz+.20,.10,dark,0);pane(0,0,sz,sz,.07,'#e8ad59',.069);
    pane(0,0,.058,sz,.074,timber,.108);pane(0,0,sz,.055,.074,timber,.108);
    pane(0,-sz/2-.12,sz+.3,.085,.25,'#8b674a',.06);
  }
  windowAt(cx-1.53,2.98,front+.09,false,.65);windowAt(cx+1.5,2.98,front+.09,false,.65);
  windowAt(cx,4.3,front+.15,false,.47);
  windowAt(cx+width/2+.09,2.94,-1.42,true,.61);windowAt(cx+width/2+.09,2.94,-.10,true,.61);
  shape(cx+width/2+.09,1.91,1.09,.12,1.36,.76,dark);
  for(let i=0;i<5;i++)shape(cx+width/2+.16,1.88,.80+i*.145,.07,1.17,.134,pick(logs));
  shape(cx+width/2+.22,1.86,1.29,.10,.082,.082,'#d6ad62');
  const roofColors=['#a34e38','#bf6544','#b3573f','#ca7750','#ab513c','#c26c47','#aa583f'];
  for(const s of [-1,1]){
    const run=2.42,rise=1.80,slope=Math.atan2(rise,run),length=Math.hypot(run,rise);
    shape(cx+s*run/2,peak+.09-rise/2,-.15,length,.16,4.5,'#504b43',0,0,-s*slope);
    for(let row=0;row<10;row++)for(let k=0;k<15;k++){
      const t=(row+.5)/10;
      shape(cx+s*run*t,peak+.18-rise*t,-2.40+(k+.5)*.3,.342,.095,.294,pick(roofColors),0,0,-s*slope);
    }
    for(const z of [2.13,-2.43])beam(cx,peak+.10,z,cx+s*run,peak+.10-rise,z,.125,.14,'#7d6146');
  }
  for(let i=0;i<15;i++)shape(cx,peak+.22,-2.39+(i+.5)*.30,.23,.15,.294,'#9a513b');
  // Chimney with offset brick joints.
  const chimney=[cx+.93,-1.27];
  for(let j=0;j<9;j++){
    shape(chimney[0],4.43+j*.22,chimney[1],.61,.212,.53,pick(['#967961','#9a806b','#92745c']));
    shape(chimney[0]+(j%2?.13:-.14),4.43+j*.22,chimney[1]+.27,.024,.208,.022,'#c1a286');
  }
  shape(chimney[0],6.31,chimney[1],.78,.18,.68,'#a89883');shape(chimney[0],6.41,chimney[1],.50,.03,.43,'#4d514d');
  // A mill deck and short footbridge span the eastern channel.
  for(let i=0;i<23;i++)shape(1.75+i*.236,1.22,1.04,.225,.16,1.12,pick(logs),0,(rand()-.5)*.025);
  for(const z of [.56,1.52]){
    shape(4.48,1.06,z,5.62,.18,.15,dark);
    for(const x of [2.05,3.52,5.02,6.92])shape(x,.95,z,.13,1.74,.13,timber);
    shape(4.48,1.77,z,5.02,.105,.105,'#956e48');
  }
  // Twin faceted timber rims, struts, individual paddles and a continuous axle.
  for(let i=0;i<blades;i++){
    const a=i*2*Math.PI/blades,b=(i+1)*2*Math.PI/blades;
    for(const z of [-.45,.45]){
      const rim=radius-.18;
      beam(rim*Math.cos(a),rim*Math.sin(a),z,rim*Math.cos(b),rim*Math.sin(b),z,.19,.17,pick(logs),wheel);
      if(i%2===0)beam(.18*Math.cos(a),.18*Math.sin(a),z,(rim-.06)*Math.cos(a),(rim-.06)*Math.sin(a),z,.16,.15,'#9c6b3f',wheel);
      const outer=z+Math.sign(z)*.106;
      // Riveted fishplates tie adjacent rim segments together at each paddle.
      shape(rim*Math.cos(a),rim*Math.sin(a),outer,.205,.33,.053,'#697e87',0,0,a,wheel);
      for(const d of [-.10,.10]){
        shape(rim*Math.cos(a)-d*Math.sin(a),rim*Math.sin(a)+d*Math.cos(a),outer+Math.sign(z)*.035,
          .066,.066,.036,'#c6d1cc',0,0,a,wheel);
      }
      if(i%2===0){
        beam(.23*Math.cos(a),.23*Math.sin(a),outer,.67*Math.cos(a),.67*Math.sin(a),outer,.124,.060,'#647984',wheel);
      }
    }
    shape((radius-.175)*Math.cos(a),(radius-.175)*Math.sin(a),0,.35,.112,1.02,pick(['#af7c48','#c0915b','#ae7a48']),0,0,a,wheel);
  }
  shape(0,0,0,.62,1.22,.62,'#92653e',Math.PI/2,0,0,wheel,cylinder);
  for(const z of [-.61,.61]){
    shape(0,0,z,.81,.12,.81,'#526875',Math.PI/2,0,0,wheel,cylinder);
    shape(0,0,z*1.11,.48,.08,.48,'#98a9aa',Math.PI/2,0,0,wheel,cylinder);
    for(let j=0;j<6;j++){const a=j*Math.PI/3;
      shape(.305*Math.cos(a),.305*Math.sin(a),z*1.13,.072,.072,.046,'#d3d9d2',0,0,0,wheel);
    }
  }
  shape(-.63,hubY,4.99,.49,.34,.49,'#62767d',Math.PI/2,0,0,scene,cylinder);
  shape(-.63,1.77,4.96,.79,.10,.39,'#5b7079');
  shape(wheel.position.x,hubY,3.43,.29,3.48,.29,'#5d4734',Math.PI/2,0,0,scene,cylinder);
  for(const x of [-1.21,-.05]){
    shape(x,.02,4.96,.46,.48,.48,'#89908b');
    beam(x,.21,4.96,-.63,1.93,4.96,.17,.22,'#735437');
  }
  shape(-.63,1.83,4.96,1.08,.19,.29,'#8a6542');shape(-.63,hubY,5.14,.37,.11,.37,'#53574e',Math.PI/2,0,0,scene,cylinder);
  const shadeCanvas=document.createElement('canvas');shadeCanvas.width=shadeCanvas.height=96;
  const ctx=shadeCanvas.getContext('2d'),gradient=ctx.createRadialGradient(48,48,2,48,48,48);
  gradient.addColorStop(0,'rgba(24,43,33,.56)');gradient.addColorStop(.48,'rgba(25,48,39,.30)');gradient.addColorStop(1,'rgba(25,48,39,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,96,96);
  const shadeMap=new T.CanvasTexture(shadeCanvas);
  function shadow(x,y,z,w,d,opacity) {
    const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:shadeMap,transparent:true,opacity,depthWrite:false}));
    m.rotation.x=-Math.PI/2;m.position.set(x,y,z);scene.add(m);
  }
  function pine(x,z,h,pal){
    const y=ground(x,z);shape(x,y+h*.46,z,.19*h/4,h*.92,.21*h/4,'#71563b');
    shadow(x,y+.036,z,h*.72,h*.74,.65);
    const colors=pal===1?['#396b55','#497d5b','#55875e','#679462']:pal===2?['#55784b','#69894d','#7b9857','#88a15d']:['#2e604f','#3a7056','#487e5e','#579069'];
    for(let j=0;j<5;j++){
      const w=h*(.49-j*.080),base=y+h*(.22+j*.15),thick=h*(.155-j*.011);
      shape(x,base+thick*.38,z,w*.75,thick,w*.76,colors[Math.min(3,Math.floor(j*.8))]);
      shape(x,base+thick*.47,z,w*1.05,thick*.79,w*.43,colors[Math.min(3,Math.floor(j*.8))]);
      shape(x,base+thick*.50,z,w*.42,thick*.80,w*1.03,colors[Math.min(3,Math.floor(j*.8))]);
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4+rand()*.12,r=w*(.32+rand()*.06);
        shape(x+Math.cos(a)*r,base+rand()*.09,z+Math.sin(a)*r,w*.21,thick*.63,w*.21,colors[Math.min(3,Math.floor(j*.65+rand()*1.5))]);
      }
    }
    shape(x,y+h*.96,z,h*.063,h*.17,h*.063,colors[3]);
  }
  [[-10,-6.8,2.85,0],[-10.3,-3.6,2.30,1],[-10.2,.4,2.85,0],[-9.34,2.41,2.3,2],
    [-5.0,-5.4,2.55,0],[-4,-5.73,2.3,1],[-3.2,-6.8,2.65,2],[-2.35,-7.48,3.45,0],
    [.2,-8.4,4.35,1],[1.63,-8.85,3.15,0],[3.34,-8.2,3.7,1],[8.7,-8.1,4.0,0],
    [9.85,-7.0,3.3,1],[9.55,-5.7,2.6,2],[-9.26,5.31,3.0,1],[-8.1,6.39,2.4,0],
    [-9.1,7.42,1.9,2],[8.75,8.76,2.65,1],[9.73,7.64,2.03,0],[-3.82,9.11,1.8,1]].forEach(v=>pine(...v));
  function birch(x,z,h){
    const y=ground(x,z);
    shape(x,y+h*.38,z,.17,h*.76,.18,'#d5c7a5');
    for(let i=0;i<4;i++)shape(x+.008,y+h*(.1+i*.113),z+.005,.18,.062,.188,'#776e56');
    for(let i=0;i<18;i++){
      const a=rand()*Math.PI*2,r=rand()*.25*h,s=h*(.14+rand()*.16);
      shape(x+Math.cos(a)*r,y+h*(.62+rand()*.29)-r*.18,z+Math.sin(a)*r,s,s*(.65+rand()*.5),s,pick(['#b7ad56','#9da44c','#c5b452','#a7a848','#b2b054']));
    }
  }
  for(const [x,z,h] of [[-10.5,19,3.1],[-8.6,20.4,2.35],[-11.9,20,2.5],[-7.8,18,1.9],[7.1,21.1,2.2],[22.2,19.5,2.3],[16.4,-7.5,2.8],[18,-8.8,3.1]])birch(x,z,h);
  birch(5.3,-7.2,3.35);birch(-5.27,8.28,2.8);birch(10,4.8,2.65);
  // Rounded stones and reed clumps accent the wetter meadow banks.
  for(let i=0;i<99;i++){
    const d=rand()*(streamLength-6),p=sampleStream(d,(rand()<.5?-1:1)*(1.06+.35*rand()));
    if((Math.abs(p.x+.63)<2.35&&Math.abs(p.z-3.96)<1.2)||Math.abs(p.z)>11.1)continue;
    const y=ground(p.x,p.z),size=.14+rand()*.53;
    shape(p.x,y+size*.16,p.z,size,size*.52,size*.82,pick(stone),0,rand());
    if(d>8&&rand()<.65)for(let j=0;j<3;j++){const h=.22+rand()*.35;shape(p.x+rand()*.19,y+h/2,p.z+rand()*.18,.047,h,.045,pick(['#719141','#9caf45','#7e9c49']),0,0,(rand()-.5)*.21);}
  }
  const walkers=[];
  function cow(x,z,yaw,scale,hide,patch){
    const herd=new T.Group();herd.position.set(x,ground(x,z)+.018,z);herd.rotation.y=yaw;herd.scale.setScalar(scale);scene.add(herd);
    herd.userData.moving=true;
    const legs=[];walkers.push({herd,legs,x,z,yaw});
    const part=(x,y,z,w,h,d,c,tilt=0)=>shape(x,y,z,w,h,d,c,0,0,tilt,herd);
    part(0,.81,0,1.37,.67,.57,hide);part(-.39,.81,0,.43,.68,.59,patch);
    for(const side of [-1,1]){
      part(.24,.91,.288*side,.37,.37,.035,patch);part(.42,1.02,.29*side,.20,.16,.035,patch);
      for(const lx of [-.48,.46]){
        const leg=new T.Group();leg.position.set(lx,.59,side*.207);leg.userData.moving=true;herd.add(leg);
        legs.push({leg,sign:Math.sign(lx)*side});
        shape(0,-.28,0,.14,.57,.15,hide,0,0,0,leg);
        shape(0,-.517,0,.17,.145,.17,'#484942',0,0,0,leg);
      }
    }
    part(.69,.91,0,.40,.50,.40,hide,-.2);part(.92,.95,0,.42,.42,.38,patch);
    part(1.11,.84,0,.21,.21,.39,'#e0ac90');
    for(const side of [-1,1]){
      part(.80,1.09,.238*side,.23,.12,.22,hide);part(1.037,1.02,.198*side,.061,.065,.031,'#342e2a');
      part(.85,1.20,side*.15,.075,.13,.075,'#dac6a0');part(1.22,.85,.114*side,.023,.043,.044,'#8f6856');
    }
    part(-.74,.67,0,.072,.56,.074,patch,-.14);part(-.78,.38,0,.112,.17,.126,'#483a2d');
  }
  cow(6.72,-2.55,-.73,1.12,'#f2e5c9','#5b4941');
  cow(8.80,.06,2.85,1.04,'#b56e45','#f2dbb3');
  cow(6.58,.16,-.39,.75,'#dcb384','#965c3e');
  // Low, open-front pasture fence keeps the cattle visible from the mill.
  for(const line of [[[4.96,-4.1],[9.88,-4.1]],[[9.88,-4.1],[9.88,1.6]]]){
    const [[x,z],[X,Z]]=line;
    for(let k=0;k<=4;k++){
      const px=x+(X-x)*k/4,pz=z+(Z-z)*k/4,y=ground(px,pz);
      if(k!==0||x!==9.88)shape(px,y+.44,pz,.145,.88,.145,'#92653d');
      if(k){const qx=x+(X-x)*(k-1)/4,qz=z+(Z-z)*(k-1)/4;
        for(const off of [.31,.65])beam(qx,ground(qx,qz)+off,qz,px,y+off,pz,.095,.106,'#b08b56');}
    }
  }
  for(let i=0;i<11;i++){const x=6.7+.35*Math.sin(i*.4),z=1.55+i*.34;
    shape(x,ground(x,z)+.03,z,.43+rand()*.15,.09,.27,pick(['#bcb69a','#aba891','#c2b99a']),0,rand()*.35);
  }
  for(const [x,z] of [[2.19,-1.56],[2.3,-.86]]){
    shape(x,1.43,z,.48,.68,.48,'#a4774d',0,0,0,scene,cylinder);
    for(const y of [1.22,1.64])shape(x,y,z,.50,.06,.50,'#5f6357',0,0,0,scene,cylinder);
  }
  const updateLowlands=buildLowlands(scene,shape,beam,rand);
  const updateVillage=buildVillage(scene,shape,beam);
  for(const [parent,map] of buckets)for(const [geo,all] of map){
    for(const metallic of [false,true]){
    const items=all.filter(([,c])=>steelColors.has(c)===metallic);
    if(!items.length)continue;
    const m=new T.InstancedMesh(geo,metallic?steel:material,items.length);
    items.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color.set(c));});
    m.castShadow=true;m.receiveShadow=true;parent.add(m);
    }
  }
  shadow(4.4,-5.72,4.4,43,43,.48);
  const smoke=new T.InstancedMesh(box,new T.MeshBasicMaterial({color:'#edf1e8',transparent:true,opacity:.46,depthWrite:false}),7);
  smoke.frustumCulled=false;smoke.userData.moving=true;scene.add(smoke);
  return function renderState(s,gate=.42) {
    updateVillage(s,gate);
    updateLowlands(s.time);
    walkers.forEach(({herd,legs,x,z,yaw},i)=>{
      const speed=.16+i*.028,t=s.time*speed+yaw;
      const px=x+.64*Math.cos(t),pz=z+.48*Math.sin(t);
      herd.position.set(px,ground(px,pz)+.025,pz);
      herd.rotation.y=-Math.atan2(.48*Math.cos(t),-.64*Math.sin(t));
      for(const {leg,sign} of legs)leg.rotation.z=sign*.15*Math.sin(s.time*2.4+yaw);
    });
    wheel.rotation.z=s.angle;
    updateRiver(s);
    for(let i=0;i<smoke.count;i++){
      const t=(s.time*.17+i/smoke.count)%1,size=.21*Math.sin(t*Math.PI)**.6;
      dummy.position.set(chimney[0]+t*t*.87,6.46+t*1.9,chimney[1]-.27*t);
      dummy.rotation.set(t*.7,t*2,0);dummy.scale.set(size*1.5,size,size);dummy.updateMatrix();smoke.setMatrixAt(i,dummy.matrix);
    }
    smoke.instanceMatrix.needsUpdate=true;
  };
}
