import * as T from 'three';
import {flowAt} from './station.js';
import {wettedWidthScale,speedFromDischarge} from './physics.js';
import {sampleStream,streamLength} from './watershed.js';

export function buildRiver(scene,rand){
  // Parameterize the tracers by travel time: a vertical drop accelerates the foam.
  const travel=[0],course=[0];
  for(let d=.04;course.at(-1)<streamLength;d+=.04){
    const end=Math.min(d,streamLength),p=sampleStream(end);
    const factor=Math.sqrt(1+Math.min(4,-p.slope));
    travel.push(travel.at(-1)+(end-course.at(-1))/factor);course.push(end);
  }
  const travelLength=travel.at(-1);
  function positionAlongRiver(phase){
    let lo=0,hi=travel.length-1;
    while(hi-lo>1){const mid=(hi+lo)>>1;if(travel[mid]>phase)hi=mid;else lo=mid;}
    return course[lo]+(course[hi]-course[lo])*(phase-travel[lo])/(travel[hi]-travel[lo]);
  }
  const rows=Math.ceil(streamLength/.14),lanes=12,colors=[],indices=[];
  const coords=new Float32Array((rows+1)*(lanes+1)*3);
  const center=[],edge=[],color=new T.Color(),core=new T.Color('#1695af'),shallows=new T.Color('#83dfc2'),white=new T.Color('#c2f6f0');
  for(let i=0;i<=rows;i++){
    const d=i/rows*streamLength,c=sampleStream(d);
    for(let j=0;j<=lanes;j++){
      const off=j/lanes*2-1,p=sampleStream(d,off);
      
      center.push(c.x,c.y,c.z);
      edge.push(p.x-c.x,.016*Math.sin(d*3.1+off*4)+.009*Math.cos(j*4+d),p.z-c.z);
      const streak=.09*Math.sin(j*16.8+d*.42)+.035*Math.sin(d*3+j);
      color.copy(core).lerp(shallows,Math.min(.95,.16+Math.abs(off)**1.7*.71+streak));
      if(p.slope<-.8)color.lerp(white,.32+.23*Math.cos(j*4.2+d*.53));
      colors.push(color.r,color.g,color.b);
      if(i<rows&&j<lanes){const k=i*(lanes+1)+j;indices.push(k,k+1,k+lanes+1,k+1,k+lanes+2,k+lanes+1);}
    }
  }
  const g=new T.BufferGeometry(),positions=new T.BufferAttribute(coords,3);g.setAttribute('position',positions);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);
  const water=new T.Mesh(g,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.48}));
  water.userData.moving=true;water.frustumCulled=false;water.receiveShadow=true;scene.add(water);
  const particles=Array.from({length:200},()=>({start:rand()*travelLength,side:(rand()-.5)*1.9,length:.09+rand()*.36,width:.023+rand()*.047}));
  const foam=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({roughness:.6}),particles.length);
  for(let i=0;i<particles.length;i++)foam.setColorAt(i,color.set(i%3===0?'#e1fbeb':'#a2e5dc'));
  foam.frustumCulled=false;foam.userData.moving=true;scene.add(foam);
  const dummy=new T.Object3D(),axis=new T.Vector3(1,0,0),dir=new T.Vector3();
  const lips=[{x:-7.82,z:-3.02,y:5.82,drop:1.96},{x:-7.03,z:-.77,y:3.51,drop:1.78}];
  for(const site of lips){
    let min=Infinity;
    for(let d=0;d<streamLength;d+=.08){
      const p=sampleStream(d),delta=Math.hypot(p.x-site.x,p.z-site.z,p.y-site.y);
      if(delta<min){min=delta;site.fraction=d/streamLength;}
    }
  }
  const droplet=new T.BoxGeometry(.055,.10,.055),glint=new T.MeshBasicMaterial({color:'#c2f8ec'});
  const drops=Array.from({length:16},()=>{
    const m=new T.Mesh(droplet,glint);m.userData.moving=true;scene.add(m);return m;
  });
  const widths=new Float64Array(rows+1).fill(-1), levels=new Float64Array(rows+1);
  let previousTime=0;
  return s=>{
    const elapsed=Math.max(0,s.time-previousTime);previousTime=s.time;
    let changed=false;
    for(let row=0;row<=rows;row++){
      const t=row/rows,q=flowAt(s,t),k=row*(lanes+1)*3;
      // Retain pockets in plunge pools and the flat reach beside the lake.
      const z=center[k+2];
      const backwater=Math.min(1,Math.max(0,(z-10)/3));
      const plunge=Math.max(0,1-Math.abs(z+1.95)/.65);
      const pool=Math.max(.68*backwater,.45*plunge);
      const wet=Math.min(1,q/.8);
      const width=Math.round(100*Math.min(1.48,Math.max(pool,wettedWidthScale(speedFromDischarge(q)))))/100;
      const dryDrop=.5-.28*plunge;
      const bedDrop=dryDrop+(center[k+1]-.026-dryDrop)*backwater;
      const level=Math.round(1000*(1-wet)*bedDrop)/1000;
      if(width===widths[row]&&level===levels[row])continue;
      changed=true;widths[row]=width;levels[row]=level;
      for(let j=0;j<=lanes;j++){
        const i=k+3*j;
        coords[i]=center[i]+edge[i]*width;
        coords[i+1]=center[i+1]-level+edge[i+1]*wet;
        coords[i+2]=center[i+2]+edge[i+2]*width;
      }
    }
    if(changed){positions.needsUpdate=true;g.computeVertexNormals();}
    for(let i=0;i<particles.length;i++){
      const f=particles[i];
      if(s.time===0 || f.phase===undefined)f.phase=f.start;
      let d=positionAlongRiver(f.phase),q=flowAt(s,d/streamLength);
      f.phase=(f.phase+speedFromDischarge(q)*elapsed)%travelLength;
      d=positionAlongRiver(f.phase);
      const row=Math.min(rows,Math.round(d/streamLength*rows)),offset=f.side*widths[row];
      const p=sampleStream(d,offset),n=sampleStream(Math.min(streamLength,d+.035),offset);
      const size=Math.min(1,q/.45);
      dir.set(n.x-p.x,n.y-p.y,n.z-p.z).normalize();
      dummy.position.set(p.x,p.y+.03-levels[row],p.z);dummy.quaternion.setFromUnitVectors(axis,dir);
      dummy.scale.set(f.length*size,.018*size,f.width*size);dummy.updateMatrix();foam.setMatrixAt(i,dummy.matrix);
    }
    foam.instanceMatrix.needsUpdate=true;
    // Sparse droplets detach at the two lips while their local reach empties.
    for(let i=0;i<drops.length;i++){
      const site=lips[i%2],q=flowAt(s,site.fraction),drop=drops[i];
      const phase=(s.time*.94+i*.381)%1;
      drop.visible=q>.00003 && q<.85 && phase<.82;
      if(drop.visible){
        const t=phase/.82;
        drop.position.set(site.x+Math.sin(i*8)*.17,site.y-site.drop*t*t,site.z+.24*t);
      }
    }
  };
}
