// Orthographic triangle rasterizer for devices without WebGL. Cache the fixed
// landscape and its depth. Moving parts can pass behind the scenery correctly.
import * as T from 'three';
export class SoftwareRenderer {
  constructor(){
    this.domElement=document.createElement('canvas');this.ctx=this.domElement.getContext('2d');
    this.shadowMap={};this.cached=false;this.lastFrame=0;
    this.matrix=new T.Matrix4();this.world=new T.Matrix4();this.view=new T.Matrix4();
    this.tmpColor=new T.Color();this.key='';
  }
  setPixelRatio(){} setClearColor(){}
  setSize(w,h){
    const scale=Math.min(1.4,1400/w,1100/h);
    this.w=this.domElement.width=Math.round(w*scale);this.h=this.domElement.height=Math.round(h*scale);
    this.pixels=this.ctx.createImageData(this.w,this.h);this.data=new Uint32Array(this.pixels.data.buffer);
    this.depth=new Float32Array(this.w*this.h);this.baseData=new Uint32Array(this.depth.length);
    this.baseDepth=new Float32Array(this.depth.length);this.key='';
  }
  collect(scene){
    this.fixed=[];this.moving=[];
    scene.traverse(o=>{
      if(!o.isMesh||o.material.map)return;
      const dynamic=o.userData.moving||o.parent.userData.moving;
      const list=dynamic?this.moving:this.fixed;
      const geom=o.geometry,positions=geom.attributes.position,idx=geom.index.array;
      const vertex=new T.Vector3(),coords=new Float32Array(positions.count*3),colors=geom.attributes.color;
      for(let i=0;i<(o.isInstancedMesh?o.count:1);i++){
        if(o.isInstancedMesh){o.getMatrixAt(i,this.matrix);this.world.multiplyMatrices(o.matrixWorld,this.matrix);
          if(o.instanceColor)o.getColorAt(i,this.tmpColor);else this.tmpColor.copy(o.material.color);}
        else{this.world.copy(o.matrixWorld);this.tmpColor.copy(o.material.color);}
        for(let v=0;v<positions.count;v++){
          vertex.fromBufferAttribute(positions,v).applyMatrix4(this.world);coords[v*3]=vertex.x;coords[v*3+1]=vertex.y;coords[v*3+2]=vertex.z;
        }
        const target=dynamic?{o,i,geom,idx,coords:coords.slice(),source:positions,base:this.tmpColor.clone(),colors}:{
          idx,coords:coords.slice(),base:this.tmpColor.clone(),colors};
        list.push(target);
      }
    });
  }
  updateItem(item){
    const {o,i,coords,source}=item;
    if(o.isInstancedMesh){o.getMatrixAt(i,this.matrix);this.world.multiplyMatrices(o.matrixWorld,this.matrix);}
    else this.world.copy(o.matrixWorld);
    const e=this.world.elements,p=source.array;
    for(let j=0;j<p.length;j+=3){const x=p[j],y=p[j+1],z=p[j+2];
      coords[j]=e[0]*x+e[4]*y+e[8]*z+e[12];coords[j+1]=e[1]*x+e[5]*y+e[9]*z+e[13];coords[j+2]=e[2]*x+e[6]*y+e[10]*z+e[14];}
  }
  raster(item,lightPass=false){
    const {coords:p,idx,base,colors}=item,view=lightPass?this.sunView:this.view,m=view.elements;
    const W=lightPass?640:this.w,H=lightPass?640:this.h,dep=lightPass?this.sunDepth:this.depth;
    const len=p.length;
    if(!this.projected||this.projected.length<len)this.projected=new Float32Array(len);
    const q=this.projected;
    for(let j=0;j<len;j+=3){const x=p[j],y=p[j+1],z=p[j+2];
      q[j]=(m[0]*x+m[4]*y+m[8]*z+m[12]+1)*W*.5;
      q[j+1]=(1-m[1]*x-m[5]*y-m[9]*z-m[13])*H*.5;
      q[j+2]=m[2]*x+m[6]*y+m[10]*z+m[14];}
    for(let k=0;k<idx.length;k+=3){
      const a=idx[k]*3,b=idx[k+1]*3,c=idx[k+2]*3;
      const x0=q[a],y0=q[a+1],x1=q[b],y1=q[b+1],x2=q[c],y2=q[c+1];
      const dx1=x1-x0,dy1=y1-y0,dx2=x2-x0,dy2=y2-y0,det=dx1*dy2-dx2*dy1;
      if(Math.abs(det)<.001 || (det>0 && !item.o?.material?.side))continue;
      const xl=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),xr=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)-.5));
      const yt=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),yb=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)-.5));
      if(xl>xr||yt>yb)continue;
      let packed=0;
      if(!lightPass){
        const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
        const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx,norm=Math.hypot(nx,ny,nz)||1;
        const sun=Math.max(0,(-.448*nx+.775*ny+.448*nz)/norm);
        const X=(p[a]+p[b]+p[c])/3,Y=(p[a+1]+p[b+1]+p[c+1])/3,Z=(p[a+2]+p[b+2]+p[c+2])/3;
        const l=this.sunView.elements,sx=Math.floor((l[0]*X+l[4]*Y+l[8]*Z+l[12]+1)*320),sy=Math.floor((1-l[1]*X-l[5]*Y-l[9]*Z-l[13])*320);
        const sz=l[2]*X+l[6]*Y+l[10]*Z+l[14],cast=this.sunDepth[sy*640+sx]<sz-.0035;
        const dayLight=.62+.20*Math.max(0,ny/norm)+sun*(cast?.12:.72);
        const light=item.o?.userData.luminous?1.22:(this.night?.25:1)*dayLight;
        let r=colors?colors.getX(idx[k]):base.r,g=colors?colors.getY(idx[k]):base.g,bv=colors?colors.getZ(idx[k]):base.b;
        const srgb=x=>Math.min(255,Math.round(255*(x<=.00313?12.92*x:1.055*Math.pow(x,1/2.4)-.055)));
        packed=(255<<24)|(srgb(bv*light*.94)<<16)|(srgb(g*light)<<8)|srgb(r*light*1.035);
      }
      const dux=dy2/det,duy=-dx2/det,dvx=-dy1/det,dvy=dx1/det;
      const z0=q[a+2],dz1=q[b+2]-z0,dz2=q[c+2]-z0;
      for(let y=yt;y<=yb;y++){
        let u=(xl+.5-x0)*dux+(y+.5-y0)*duy,v=(xl+.5-x0)*dvx+(y+.5-y0)*dvy;
        for(let x=xl,j=y*W+xl;x<=xr;x++,j++,u+=dux,v+=dvx){
          if(u<-.00002||v<-.00002||u+v>1.00002)continue;
          const z=z0+u*dz1+v*dz2;if(z>=dep[j])continue;dep[j]=z;if(!lightPass)this.data[j]=packed;
        }
      }
    }
  }
  render(scene,camera){
    const now=performance.now();if(now-this.lastFrame<32)return;this.lastFrame=now;
    camera.updateMatrixWorld();scene.updateMatrixWorld();
    if(!this.fixed){
      this.collect(scene);
      const sun=new T.OrthographicCamera(-18,18,18,-18,.1,65);sun.position.set(-11,19,11);sun.lookAt(0,0,0);sun.updateMatrixWorld();
      this.sunView=new T.Matrix4().multiplyMatrices(sun.projectionMatrix,sun.matrixWorldInverse);
      this.sunDepth=new Float32Array(640*640).fill(Infinity);
      for(const item of this.fixed)this.raster(item,true);
    }
    this.view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
    this.night=!!scene.userData.night;
    const key=String(this.night)+this.view.elements.map(v=>Math.round(v*100000)).join('/');
    if(key!==this.key){this.depth.fill(Infinity);this.data.fill(0);
      for(const item of this.fixed)this.raster(item);
      this.baseData.set(this.data);this.baseDepth.set(this.depth);this.key=key;
    }else{this.depth.set(this.baseDepth);this.data.set(this.baseData);}
    for(const item of this.moving){if(!item.o.visible)continue;this.updateItem(item);this.raster(item);}
    this.ctx.putImageData(this.pixels,0,0);
    const center=new T.Vector3(0,-5.7,0).applyMatrix4(this.view);
    const ctx=this.ctx;ctx.save();ctx.globalCompositeOperation='destination-over';
    ctx.translate((1+center.x)*this.w/2,(1-center.y)*this.h/2);
    ctx.scale(15*this.w*camera.zoom/(camera.right-camera.left),5*this.h*camera.zoom/(camera.top-camera.bottom));
    const shadow=ctx.createRadialGradient(0,0,.05,0,0,1);shadow.addColorStop(0,'rgba(47,77,69,.24)');shadow.addColorStop(.64,'rgba(47,77,69,.13)');shadow.addColorStop(1,'rgba(47,77,69,0)');
    ctx.fillStyle=shadow;ctx.fillRect(-1,-1,2,2);ctx.restore();
  }
}
