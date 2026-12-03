// Reservoir volume in m³, flow in m³/s and power in watts.
export const capacity=90;
export function reservoir(s,inflow,gate,dt){
  const available=s.volume+inflow*dt;
  const release=Math.min(available/dt,8*gate*Math.sqrt(s.volume/capacity));
  const remaining=available-release*dt;
  s.spill=Math.max(0,(remaining-capacity)/dt);
  s.volume=Math.max(0,Math.min(capacity,remaining));
  s.release=release+s.spill;
}
