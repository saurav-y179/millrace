// AC-side power in watts, stored energy in kWh and elapsed time in seconds.
export const batteryCapacity = 5;
export const chargeLimitWatts=5000;
export const saleRate=4; // Illustrative INR per kWh in this simulation.
const efficiency = .95;
const homeWatts = 500;
const homes = 4;
const villageDemand = homes * homeWatts;

export function distributePower(s, dt) {
  const hoursPerKW = dt / 3600000;
  const surplus = s.electricalPower - villageDemand;
  const charge = Math.min(chargeLimitWatts, Math.max(0, surplus),
    (batteryCapacity - s.storedEnergy) / (hoursPerKW * efficiency));
  const discharge = Math.min(Math.max(0, -surplus),
    s.storedEnergy * efficiency / hoursPerKW);
  s.storedEnergy = Math.max(0, Math.min(batteryCapacity,
    s.storedEnergy + hoursPerKW * (charge * efficiency - discharge / efficiency)));
  s.batteryPower = charge - discharge;
  const excess = Math.max(0, surplus - charge);
  s.exportPower = s.gridConnected ? excess : 0;
  s.exportedEnergy = (s.exportedEnergy ?? 0) + s.exportPower * hoursPerKW;
  s.dumpPower = excess - s.exportPower;
  const supplied = Math.min(villageDemand, s.electricalPower + discharge);
  s.poweredHomes = Math.min(homes, Math.floor((supplied + 1e-8) / homeWatts));
}
