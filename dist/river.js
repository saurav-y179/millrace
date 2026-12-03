import * as T from 'three';
import {wettedWidthScale} from './physics.js';
import {sampleStream,streamLength} from './watershed.js';

export function buildRiver(scene,rand){
  // Parameterize the tracers by travel time: a vertical drop accelerates the foam.
  const travel=[0],course=[0];
  for(let d=.04;course.at(-1)<streamLength;d+=.04){
    const end=Math.min(d,streamLength),p=sampleStream(end);
    const factor=p.fall?Math.sqrt(1+2*9.81*Math.max(0,.07-p.y)/1.6**2):Math.sqrt(1+Math.min(4,-p.slope));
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
      const tip=Math.max(0,1-(streamLength-d)/1.3);
      center.push(c.x,c.y+tip*.62*(.5+.5*Math.sin(j*7.9)),c.z);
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
  let lastWidth=-1;
  return s=>{
    const width=Math.round(100*wettedWidthScale(s.current))/100;
    water.visible=foam.visible=s.current>.002;
    if(!water.visible)return;
    if(width!==lastWidth){
      for(let i=0;i<coords.length;i+=3){
        coords[i]=center[i]+edge[i]*width;coords[i+1]=center[i+1]+edge[i+1];coords[i+2]=center[i+2]+edge[i+2]*width;
      }
      positions.needsUpdate=true;g.computeVertexNormals();lastWidth=width;
    }
    for(let i=0;i<particles.length;i++){
      const f=particles[i],d=positionAlongRiver((f.start+s.distance)%travelLength),p=sampleStream(d,f.side*width),n=sampleStream(Math.min(streamLength,d+.035),f.side*width);
      dir.set(n.x-p.x,n.y-p.y,n.z-p.z).normalize();
      dummy.position.set(p.x,p.y+.031,p.z+(p.fall?.025:0));dummy.quaternion.setFromUnitVectors(axis,dir);
      dummy.scale.set(f.length*(p.fall?1.8:1),.018,f.width);dummy.updateMatrix();foam.setMatrixAt(i,dummy.matrix);
    }
    foam.instanceMatrix.needsUpdate=true;
  };
}
