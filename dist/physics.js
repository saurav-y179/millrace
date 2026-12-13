import {reachCount,capacity} from './station.js';
import {distributePower} from './battery.js';

// SI units. The mountain spring feeds an open millrace. At the wheel the
// reference wetted cross-section is 0.60 m², carrying 0.96 m³/s at 1.6 m/s.
export const referenceDischarge = .96;
// Once the banks are wetted, extra discharge mostly increases depth.
// Limit velocity to the available fall from the spring to the wheel.
const bankSpeed=1.6*(8/referenceDischarge)**.8;
const maxSpeed=Math.sqrt(2*9.81*(6.29-.38));
export function speedFromDischarge(q) {
  if(q>8)return bankSpeed+(maxSpeed-bankSpeed)*(1-Math.exp(-(q-8)/4));
  return 1.6 * (Math.max(0,q) / referenceDischarge) ** .8;
}
export function wettedWidthScale(speed) {
  if(speed>bankSpeed){
    const q=8-4*Math.log(Math.max(1e-12,(maxSpeed-speed)/(maxSpeed-bankSpeed)));
    return q/(.60*speed);
  }
  return (Math.max(0,speed) / 1.6) ** .25;
}
export const radius = 2.05, hubY = 1.99, waterY = 0.38, blades = 16;
export const step = 1 / 120;
const inertia = 660, density = 1000, dragCoefficient = 1.25;
export function newState(flow = 1.6) {
  const q=.60*flow*wettedWidthScale(flow);
  return {reaches:new Float64Array(reachCount).fill(q),sourceFlow:q,wheelFlow:q,
    gridConnected:true,exportedEnergy:0,exportPower:0,storedEnergy:0, batteryPower:0, dumpPower:0, poweredHomes:0, volume:capacity*.8, release:0, intake:0, electricalPower:0, energy:0, generatorTorque:0, angle: 0, omega: 0, current: flow, time: 0, distance: 0, torque: 0 };
}
export function advance(s, target, brake, dt = step, load = 0) {
  s.current += (target - s.current) * -Math.expm1(-dt / 1.3);
  let torque = 0;
  // Integrate drag over the radial height of each partly submerged paddle.
  const slices = 4, height = .35, stripArea = 1.02 * height / slices;
  for (let i = 0; i < blades; i++) {
    const a = s.angle + i * Math.PI * 2 / blades;
    const ny = Math.sin(a);
    for (let j = 0; j < slices; j++) {
      const r = radius - height * (j + .5) / slices;
      if (hubY + r * ny >= waterY) continue;
      const slip = -ny * s.current - r * s.omega;
      torque += .5 * density * dragCoefficient * stripArea * slip * Math.abs(slip) * r;
    }
  }
  s.generatorTorque = 2600 * load * s.omega;
  const movingTorque = torque - s.generatorTorque - 38 * s.omega - 14 * s.omega * Math.abs(s.omega);
  // The upper half of the lever engages additional clamping force for flood flow.
  const highLoad = Math.max(0, 2 * brake - 1);
  const brakeTorque = 5 + 16000 * brake ** 1.8 + 290000 * highLoad ** 2;
  let w = s.omega + movingTorque * dt / inertia;
  // Dry friction may hold a stationary shaft but cannot reverse it.
  w = Math.sign(w) * Math.max(0, Math.abs(w) - brakeTorque * dt / inertia);
  s.electricalPower = Math.max(0,.85*s.generatorTorque*(s.omega+w)/2);
  distributePower(s,dt);
  s.energy += s.electricalPower*dt/3600000;
  s.omega = w;
  s.angle = (s.angle + w * dt) % (Math.PI * 2);
  s.distance += s.current * dt;
  s.time += dt;
  s.torque = torque;
}
