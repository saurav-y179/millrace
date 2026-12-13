import * as T from 'three';
import {count,cell,half,ground,reach,lakeRadius,canalDistance,inPaddy} from './watershed.js';
export function buildTerrain(scene,shape,rand){
  const heights=Array.from({length:count},(_,i)=>Array.from({length:count},(_,j)=>ground((i+.5)*cell-half,(j+.5)*cell-half)));
  const positions=[],colors=[],indices=[],c=new T.Color(),pick=a=>a[Math.floor(rand()*a.length)];
  function face(vertices,tint){
    const idx=positions.length/3;c.set(tint);positions.push(...vertices.flat());for(let i=0;i<4;i++)colors.push(c.r,c.g,c.b);
    indices.push(idx,idx+1,idx+2,idx,idx+2,idx+3);
  }
  const greens=['#8eb94e','#96bf51','#a2c653','#accb59','#a9c455','#9abd50'];
  const rock=['#80899a','#939aaa','#afb3b5','#949ba6','#a1a3ac','#737e92'];
  const high=['#dde7dd','#eef3e7','#d5e2de','#c7d5d6'];
  for(let i=0;i<count;i++)for(let j=0;j<count;j++){
    const x=i*cell-half,z=j*cell-half,X=x+cell,Z=z+cell,y=heights[i][j],mx=x+cell/2,mz=z+cell/2,r=reach(mx,mz);
    const sides=[
      [i>0?heights[i-1][j]:-1.28,[x,Z],[x,z]],
      [i<count-1?heights[i+1][j]:-1.28,[X,z],[X,Z]],
      [j>0?heights[i][j-1]:-1.28,[x,z],[X,z]],
      [j<count-1?heights[i][j+1]:-1.28,[X,Z],[x,Z]]
    ];
    const steep=sides.some(([v])=>v>-.8&&y-v>.70);
    const farm=inPaddy(mx,mz),shore=mx>8&&mz>12&&lakeRadius(mx,mz)<1.14;
    const canal=mx>15&&mz>4&&canalDistance(mx,mz)<.53;
    const gravel=r.dist<r.width+.22||shore||canal;
    const snow=y>8.3+.35*Math.sin(mx*.65+mz*1.3);
    const rocky=(steep&&y>3.2)||y>6.3+.6*Math.sin(mx*.71+mz);
    const patch=Math.sin(mx*.65+Math.cos(mz*.6))+Math.cos(mz*.8+mx*.2);
    const top=farm?pick(['#76503a','#815942','#8f6548']):shore?pick(['#b7aa78','#c6b783','#aca477']):snow?pick(high):gravel?pick(['#a6b099','#b8b99b','#9eaa99']):rocky?pick(rock):greens[Math.max(0,Math.min(5,Math.floor((patch+2)*1.12+rand())))];
    face([[x,y,z],[x,y,Z],[X,y,Z],[X,y,z]],top);
    for(const [bottom,a,b] of sides){
      if(bottom>=y)continue;
      const layer=(h,l,col)=>face([[a[0],h,a[1]],[b[0],h,b[1]],[b[0],l,b[1]],[a[0],l,a[1]]],col);
      const turf=Math.max(bottom,y-.16);
      layer(y,turf,snow?pick(high):rocky||gravel?pick(rock):pick(['#769c48','#809f49','#8ba24c']));
      if(turf>bottom){
        const mid=Math.max(bottom,turf-.28);layer(turf,mid,rocky||y>2.2?pick(rock):'#987e55');
        if(mid>bottom)layer(mid,bottom,y>2.2?pick(rock):pick(['#957553','#a78a63','#94775b','#a78961']));
      }
    }
    if(!farm&&!rocky&&!snow&&!gravel&&r.dist>r.width+.4&&rand()<(i>96||j>96?.065:.20)&&!(Math.abs(mx+.65)<2.6&&Math.abs(mz)<2.2)){
      for(let k=0;k<2;k++){const h=.08+rand()*.16;shape(mx+(rand()-.5)*.22,y+h/2,mz+(rand()-.5)*.22,.043,h,.048,pick(['#71a13e','#86af43','#b6c944']));}
      if(rand()<.17){const h=.18+rand()*.09;shape(mx,y+h/2,mz,.038,h,.043,'#628c40');shape(mx,y+h,mz,.11,.077,.096,pick(['#ffbd4b','#f08777','#fff4be','#a68dd5']));}
    }
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
  const land=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,flatShading:true}));land.castShadow=land.receiveShadow=true;scene.add(land);
  for(let i=0;i<count/2;i++)for(let j=0;j<count/2;j++){
    const x=(i+.5)*cell*2-half,z=(j+.5)*cell*2-half;
    const y=-2.38-.2*Math.sin(x*.9)-.12*Math.cos(z*.8)-rand()*.24;
    shape(x,(-1.25+y)/2,z,2*cell+.001,-1.25-y,2*cell+.001,pick(['#889194','#839197','#768689','#939a95']));
    const dx=i===0?-.013:i===count/2-1?.013:0,dz=j===0?-.013:j===count/2-1?.013:0;
    if(dx||dz){
      shape(x+dx,-1.33-.09*Math.sin(x+z),z+dz,.649,.23+rand()*.15,.649,pick(['#ac9980','#a49a88','#b0a28b']));
      if(rand()<.34)shape(x+dx,-1.98,z+dz,.648,.094,.648,'#adb4ad');
    }
  }
}
