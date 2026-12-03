// AC-side power in watts, stored energy in kWh and elapsed time in seconds.
export const batteryCapacity = 5;
const efficiency = .95;
const homeWatts = 500;
const homes = 4;
const villageDemand = homes * homeWatts;

export function distributePower(s, dt) {
  const hoursPerKW = dt / 3600000;
  const surplus = s.electricalPower - villageDemand;
  const charge = Math.min(Math.max(0, surplus),
    (batteryCapacity - s.storedEnergy) / (hoursPerKW * efficiency));
  const discharge = Math.min(Math.max(0, -surplus),
    s.storedEnergy * efficiency / hoursPerKW);
  s.storedEnergy = Math.max(0, Math.min(batteryCapacity,
    s.storedEnergy + hoursPerKW * (charge * efficiency - discharge / efficiency)));
  s.batteryPower = charge - discharge;
  s.dumpPower = Math.max(0, surplus - charge);
  const supplied = Math.min(villageDemand, s.electricalPower + discharge);
  s.poweredHomes = Math.min(homes, Math.floor((supplied + 1e-8) / homeWatts));
}
