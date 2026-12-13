// A side reservoir collects a separate hillside seep. The main spring bypasses it.
import {wheelFraction} from './watershed.js';

export const capacity=180;
export const reachCount=32;
export function reservoir(s,catchment,gate,dt){
  const available=s.volume+catchment*dt;
  s.release=Math.min(available/dt,8*gate*Math.sqrt(s.volume/capacity));
  const remaining=available-s.release*dt;
  // A full side reservoir stops collecting the hillside seep.
  s.intake=catchment-Math.max(0,(remaining-capacity)/dt);
  s.volume=Math.max(0,Math.min(capacity,remaining));
}
export function flowAt(s,fraction){
  const index=Math.max(0,Math.min(1,fraction))*(s.reaches.length-1);
  const i=Math.floor(index);
  return s.reaches[i]+(s.reaches[Math.min(i+1,s.reaches.length-1)]-s.reaches[i])*(index-i);
}
export function routeWater(s,spring,gate,dt){
  reservoir(s,spring*.16,gate,dt);
  s.sourceFlow=spring+s.release;
  // A chain of equal linear storage reaches propagates a release and its tail.
  const transfer=-Math.expm1(-dt/.32);
  for(let i=s.reaches.length-1;i>=0;i--){
    const upstream=i?s.reaches[i-1]:s.sourceFlow;
    s.reaches[i]+=(upstream-s.reaches[i])*transfer;
  }
  s.wheelFlow=flowAt(s,wheelFraction);
}
