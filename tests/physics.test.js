import test from 'node:test';
import assert from 'node:assert/strict';
import {advance,newState,step,radius} from '../dist/physics.js';
function run(s,target,brake,seconds){for(let i=0;i<Math.round(seconds/step);i++)advance(s,target,brake);return s;}
test('still water leaves a wheel at rest',()=>assert.equal(run(newState(0),0,0,10).omega,0));
test('startup and steady tip speed respond to current',()=>{
  const slow=run(newState(1),1,0,30),fast=run(newState(3),3,0,30);
  assert.ok(slow.omega>0&&fast.omega>slow.omega);assert.ok(fast.omega*radius<3.1);
});
test('shutting off water leaves angular momentum, then the wheel coasts down',()=>{
  const s=run(newState(),1.6,0,20),before=s.omega;advance(s,0,0);
  assert.ok(s.omega>before*.98);run(s,0,0,90);assert.equal(s.omega,0);
});
test('brake holds default current; releasing restarts the wheel',()=>{
  const s=run(newState(),1.6,0,10);run(s,1.6,1,10);assert.equal(s.omega,0);run(s,1.6,0,3);assert.ok(s.omega>.1);
});
test('partial brake reduces speed at the same flow',()=>{
  const free=run(newState(),1.6,0,30),loaded=run(newState(),1.6,.1,30);
  assert.ok(loaded.omega>0&&loaded.omega<free.omega);
});
test('full brake holds at maximum flow and any blade phase',()=>{
  const speed=speedFromDischarge(16);
  for(let i=0;i<128;i++){
    const s=newState(speed);s.angle=i*Math.PI/1024;
    run(s,speed,1,.2);assert.equal(s.omega,0);
    s.omega=speed/radius;run(s,speed,1,4);assert.equal(s.omega,0);
  }
});

import {speedFromDischarge,wettedWidthScale} from '../dist/physics.js';
import {sections,ground,half,sampleStream,streamLength,lakeRadius,canal,lake,inPaddy} from '../dist/watershed.js';
test('source discharge satisfies Q = wetted area × velocity at the wheel',()=>{
  for(const q of [0,.02,.48,.96,1.6,2,3,5,8,12,16]){
    const v=speedFromDischarge(q);
    assert.ok(Math.abs(v*.60*wettedWidthScale(v)-q)<1e-9);
  }
  const low=run(newState(),speedFromDischarge(.36),0,45);
  const high=run(newState(),speedFromDischarge(2),0,45);
  assert.ok(high.current>low.current && high.omega>low.omega);
});
test('the channel descends from the spring, intersects the paddles and bends into the lake on the extension',()=>{
  let previous=Infinity;
  for(const [x,z,y] of sections){assert.ok(y<=previous);assert.ok(ground(x,z)<y);previous=y;}
  for(let d=0;d<streamLength;d+=.03){const p=sampleStream(d);if(p.z<half)assert.ok(ground(p.x,p.z)<p.y);}
  assert.ok(sections.some(([x,z,y])=>x===-.63 && z===3.96 && y===.38));
  const end=sampleStream(streamLength);assert.ok(end.z>half && end.x>10 && lakeRadius(end.x,end.z)<.7 && Math.abs(end.y-lake.y)<.05);
});

test('higher spring settings increase travel speed and wheel RPM through the full range',()=>{
  let lastSpeed=0,lastRPM=0;
  for(const q of [2,3,5,8]){
    const speed=speedFromDischarge(q),s=run(newState(speed),speed,0,45);
    const rpm=s.omega*60/(2*Math.PI);
    assert.ok(speed>lastSpeed && rpm>lastRPM && Number.isFinite(rpm));
    assert.ok(Math.abs(s.distance/45-speed)<1e-8);
    lastSpeed=speed;lastRPM=rpm;
  }
});

test('lake connects to a continuously submerged irrigation channel and rice plot',()=>{
  assert.ok(lakeRadius(...canal[0])<1);
  assert.ok(inPaddy(...canal.at(-1)));
  for(let i=1;i<canal.length;i++){
    for(let k=0;k<=20;k++){
      const t=k/20,[x,z]=canal[i-1],[X,Z]=canal[i];
      assert.ok(ground(x+(X-x)*t,z+(Z-z)*t)<lake.y);
    }
  }
});
