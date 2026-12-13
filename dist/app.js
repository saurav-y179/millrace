import {batteryCapacity,saleRate} from './battery.js';
import {routeWater,capacity} from './station.js';
import * as T from 'three';
import {OrbitControls} from './vendor/OrbitControls.js';
import {newState,advance,step,speedFromDischarge} from './physics.js';
import {buildMill} from './scene.js';
import {SoftwareRenderer} from './software-renderer.js';
const $=id=>document.getElementById(id);
function run(){
  const world=$('world');
  let renderer;
  try {renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});} catch {renderer=new SoftwareRenderer();}
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.setClearColor(0x000000,0);world.appendChild(renderer.domElement);
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-14,14,10,-10,.1,160);
  const controls=new OrbitControls(camera,renderer.domElement);
  controls.enableDamping=true;controls.enablePan=true;controls.zoomToCursor=true;controls.minZoom=.7;controls.maxZoom=3.7;controls.minPolarAngle=.18;controls.maxPolarAngle=Math.PI*.477;
  function home(){camera.position.set(14.3,23.4,38.6);controls.target.set(4.4,1.7,4.4);camera.zoom=1;camera.updateProjectionMatrix();controls.update();}
  home();
  const sky=new T.HemisphereLight(0xfff6da,0xc0cdd2,2);scene.add(sky);
  const sun=new T.DirectionalLight(0xffe6c3,2.1);sun.position.set(-11,19,11);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-31,right:36,top:31,bottom:-31,far:75});sun.shadow.normalBias=.025;sun.shadow.bias=-.00018;scene.add(sun);
  const updateScene=buildMill(scene);
  const flowSlider=$('flow');
  const initialCurrent=speedFromDischarge(Number(flowSlider.defaultValue));
  let s=newState(initialCurrent),playing=true,inflow=3,gate=0,load=.35,brake=0,prev=0,acc=0,uiTime=0;
  function size(){const w=world.clientWidth,h=world.clientHeight,mobile=w<=600,aspect=w/h;
    const span=Math.max(mobile?53:58,aspect*(mobile?33:41));
    const v=span/aspect;camera.left=-span/2;camera.right=span/2;camera.top=v/2;camera.bottom=-v/2;
    const shift=w>=900?-.042*span:0;
    camera.left+=shift;camera.right+=shift;
    const yShift=mobile?-Math.min(5,v*.06):.60;
    camera.top-=yShift;camera.bottom-=yShift;
    camera.updateProjectionMatrix();renderer.setSize(w,h);
  }
  new ResizeObserver(size).observe(world);size();
  function knobs(){const q=Number($('flow').value);inflow=q;gate=Number($('gate').value)/100;load=Number($('load').value)/100;
    $('gateOut').value=Math.round(gate*100)+'%';$('loadOut').value=Math.round(load*100)+'%';brake=Number($('brake').value)/100;
    $('flowOut').value=q.toFixed(2)+' m³/s';$('brakeOut').value=Math.round(brake*100)+'%';
    
  }
  for(const id of ['flow','brake','gate','load'])$(id).oninput=knobs;knobs();
  function icon(el,id){el.querySelector('use').setAttribute('href','#'+id);}
  function setPlaying(value){playing=value;acc=0;prev=0;icon($('pauseButton'),playing?'pause':'play');$('status').textContent=playing?'Running':'Paused';
    const label=(playing?'Pause':'Resume')+' simulation';$('pauseButton').title=label;$('pauseButton').setAttribute('aria-label',label);}
  $('pauseButton').onclick=()=>setPlaying(!playing);
  $('resetButton').onclick=()=>{for(const id of ['flow','gate','load'])$(id).value=$(id).defaultValue;setMode('day');$('brake').value='0';knobs();s=newState(initialCurrent);$('grid').checked=true;setPlaying(true);home();updateScene(s,gate);};
  $('grid').onchange=()=>{s.gridConnected=$('grid').checked;};
  world.onkeydown=e=>{if(e.key===' '){e.preventDefault();setPlaying(!playing);return;}
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','=','-'].includes(e.key))return;
    e.preventDefault();const orbit=new T.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    if(e.key==='ArrowLeft')orbit.theta-=.12;if(e.key==='ArrowRight')orbit.theta+=.12;
    if(e.key==='ArrowUp')orbit.phi-=.1;if(e.key==='ArrowDown')orbit.phi+=.1;orbit.phi=T.MathUtils.clamp(orbit.phi,controls.minPolarAngle,controls.maxPolarAngle);
    if(['+','=','-'].includes(e.key))camera.zoom=T.MathUtils.clamp(camera.zoom*(e.key==='-'?.9:1.1),controls.minZoom,controls.maxZoom);
    camera.position.setFromSpherical(orbit).add(controls.target);camera.updateProjectionMatrix();controls.update();};
  const full=$('full');if(!document.fullscreenEnabled)full.hidden=true;
  full.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{full.hidden=true;}};
  document.onfullscreenchange=()=>full.setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Enter fullscreen');
  let sound=false,audio,gain;
  $('soundButton').onclick=async()=>{
    if(!audio){audio=new AudioContext();const buffer=audio.createBuffer(1,audio.sampleRate*3,audio.sampleRate),data=buffer.getChannelData(0);let smooth=0;
      for(let i=0;i<data.length;i++){smooth=(smooth+(Math.random()*2-1)*.10)/1.05;data[i]=smooth;}
      const source=audio.createBufferSource();source.buffer=buffer;source.loop=true;
      gain=audio.createGain();gain.gain.value=0;source.connect(gain);gain.connect(audio.destination);source.start();}
    await audio.resume();sound=!sound;icon($('soundButton'),sound?'sound':'mute');$('soundButton').setAttribute('aria-pressed',String(sound));$('soundButton').setAttribute('aria-label',(sound?'Mute':'Enable')+' water sound');};
  if(matchMedia('(pointer:coarse)').matches)$('zoomHint').textContent='Pinch to zoom';
  let mode='day';
  function lighting(night){
    scene.userData.night=night;document.body.classList.toggle('night',night);
    sun.intensity=night?.32:2.1;sky.intensity=night?.68:2;
    sky.color.set(night?0x9cb8ed:0xfff6da);
  }
  function setMode(value){mode=value;for(const el of document.querySelectorAll('[data-mode]'))el.setAttribute('aria-pressed',String(el.dataset.mode===mode));
    lighting(mode==='night'||(mode==='cycle'&&s.time%80>=40));}
  for(const el of document.querySelectorAll('[data-mode]'))el.onclick=()=>setMode(el.dataset.mode);
  updateScene(s,gate);
  // Retain 120 Hz physics on slow displays. Exclude time spent in a background tab.
  document.addEventListener('visibilitychange',()=>{prev=0;});
  let slowFrames=0;
  function frame(now){
    const elapsed=prev?Math.min(2,(now-prev)/1000):0;
    prev=now;
    if(renderer.isWebGLRenderer && slowFrames<5){
      slowFrames=elapsed>.18?slowFrames+1:0;
      if(slowFrames===5){
        renderer.setPixelRatio(.85);
        renderer.shadowMap.enabled=false;
        size();
      }
    }
    if(playing){acc+=elapsed;while(acc>=step){routeWater(s,inflow,gate,step);advance(s,speedFromDischarge(s.wheelFlow),brake,step,load);acc-=step;}updateScene(s,gate);}
    if(now-uiTime>100){
      if(mode==='cycle')lighting(s.time%80>=40);
      $('power').textContent=(s.electricalPower/1000).toFixed(2);
      $('energy').textContent=s.energy.toFixed(3)+' kWh';
      $('torque').textContent=Math.round(s.generatorTorque)+' N·m';
      $('homes').textContent=s.poweredHomes+' / 4';
      $('batteryEnergy').textContent=s.storedEnergy.toFixed(3)+' / '+batteryCapacity+' kWh';
      $('batteryLevel').value=s.storedEnergy;
      const batteryMode=s.batteryPower>0.5?'Charging':s.batteryPower<-.5?'Supplying homes':s.storedEnergy>=batteryCapacity?'Full':'Standby';
      $('batteryFlow').textContent=batteryMode+(Math.abs(s.batteryPower)>.5?' · '+(Math.abs(s.batteryPower)/1000).toFixed(2)+' kW':'');
      $('overflow').hidden=s.dumpPower<1;
      $('overflow').textContent='Dump load · '+(s.dumpPower/1000).toFixed(2)+' kW';
      $('level').textContent=Math.round(s.volume/capacity*100)+'%';
      $('springRead').textContent=inflow.toFixed(2)+' m³/s';
      $('gateRead').textContent=s.release.toFixed(2)+' m³/s';
      $('exportPower').textContent=s.gridConnected?(s.exportPower/1000).toFixed(2)+' kW':'Disconnected';
      $('sold').textContent=s.exportedEnergy.toFixed(3)+' kWh';
      $('earned').textContent='₹'+(s.exportedEnergy*saleRate).toFixed(2);
      $('outlet').textContent=s.wheelFlow.toFixed(2)+' m³/s';$('current').textContent=s.current.toFixed(2)+' m/s';$('rpm').textContent=(s.omega*60/(2*Math.PI)).toFixed(1);uiTime=now;
      if(gain)gain.gain.setTargetAtTime(sound&&playing?Math.min(.55,s.current*.16):0,audio.currentTime,.12);}
    controls.update();renderer.render(scene,camera);requestAnimationFrame(frame);}
  requestAnimationFrame(frame);
}
try{run();}catch(error){console.error(error);$('notice').hidden=false;$('notice').textContent='The 3D scene needs WebGL 2. Enable hardware acceleration or open this study in a WebGL-enabled browser.';document.querySelectorAll('button,input').forEach(el=>el.disabled=true);}
