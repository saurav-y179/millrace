import assert from 'node:assert/strict';
import test from 'node:test';
import {capacity,reservoir} from '../dist/station.js';
import {newState,advance,step,speedFromDischarge} from '../dist/physics.js';
test('reservoir conserves volume across filling, spilling and draining',()=>{
  const s=newState();
  for(const [q,gate] of [[8,0],[8,.5],[0,1],[0,0]]){
    for(let i=0;i<12000;i++){
      const before=s.volume;reservoir(s,q,gate,step);
      assert.ok(s.volume>=0&&s.volume<=capacity);
      assert.ok(Math.abs(s.volume-before-(q-s.release)*step)<1e-10);
    }
    if(q===8&&gate===0)assert.equal(s.volume,capacity);
  }
  assert.ok(s.volume<.001);
});
test('energizing the generator applies shaft load and integrates energy',()=>{
  const v=speedFromDischarge(3),on=newState(v),off=newState(v);
  let joules=0;
  for(let i=0;i<3600;i++){
    advance(on,v,0,step,.35);advance(off,v,0,step,0);
    joules+=on.electricalPower*step;
  }
  assert.ok(on.electricalPower>1000&&on.omega<off.omega);
  assert.equal(off.energy,0);
  assert.ok(Math.abs(joules/3600000-on.energy)<1e-12);
  advance(on,v,0,step,0);assert.equal(on.electricalPower,0);
});
