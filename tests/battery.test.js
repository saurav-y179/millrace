import test from 'node:test';
import assert from 'node:assert/strict';
import {distributePower,batteryCapacity} from '../dist/battery.js';
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8);
test('homes take priority and only the surplus charges storage',()=>{
  const s={electricalPower:6000,storedEnergy:0};distributePower(s,3600);
  assert.equal(s.poweredHomes,4);close(s.batteryPower,4000);close(s.storedEnergy,3.8);
  s.electricalPower=2000;distributePower(s,300);close(s.storedEnergy,3.8);
});
test('backup covers a generator outage with conversion losses',()=>{
  const s={electricalPower:0,storedEnergy:3};distributePower(s,3600);
  close(s.batteryPower,-2000);close(s.storedEnergy,3-2/.95);assert.equal(s.poweredHomes,4);
});
test('a full battery diverts surplus, and an empty battery cannot supply homes',()=>{
  const s={electricalPower:10000,storedEnergy:4.99};distributePower(s,3600);
  close(s.storedEnergy,batteryCapacity);close(s.dumpPower+s.batteryPower,8000);
  distributePower(s,1);close(s.dumpPower,8000);
  s.storedEnergy=0;s.electricalPower=1200;distributePower(s,1);
  close(s.storedEnergy,0);assert.equal(s.poweredHomes,2);close(s.batteryPower,0);
});

test('metered exports complement charging and stop when disconnected',()=>{
  const s={electricalPower:17000,storedEnergy:0,gridConnected:true};
  distributePower(s,360);close(s.batteryPower,5000);close(s.exportPower,10000);
  close(s.exportedEnergy,1);close(s.storedEnergy,.475);close(s.dumpPower,0);
  s.storedEnergy=5;distributePower(s,360);close(s.exportPower,15000);close(s.exportedEnergy,2.5);
  s.gridConnected=false;distributePower(s,360);close(s.exportPower,0);close(s.dumpPower,15000);close(s.exportedEnergy,2.5);
  s.gridConnected=true;s.electricalPower=0;distributePower(s,360);close(s.exportPower,0);close(s.batteryPower,-2000);
});
