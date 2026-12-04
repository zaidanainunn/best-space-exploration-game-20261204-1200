// Fuel and time: the two numbers that make a route a decision. A leg's price is
// printed on the chart before it is flown, and the ship pays it in fuel and days.
import { SHIP } from './config.js';

/** Fuel a leg costs from the site's table, discounted while the Ion Scoop is fitted. */
export function legFuelCost(site, hasIonScoop) {
  const cost = site.fuel;
  return hasIonScoop ? Math.ceil(cost * 0.75) : cost;
}

/** Days a leg takes, straight from the site's table. */
export function legDays(site) {
  return site.days;
}

/** Fuel burned per second of thrust, discounted while the Ion Scoop is fitted. */
export function thrustBurnPerSecond(hasIonScoop) {
  return hasIonScoop ? SHIP.burnPerSecond * 0.75 : SHIP.burnPerSecond;
}

/** Can the ship afford this leg and still keep a reserve for the flight itself? */
export function canAffordLeg(fuel, site, hasIonScoop) {
  return fuel >= legFuelCost(site, hasIonScoop) + 6;
}

/** Fuel left after the leg is paid for. */
export function fuelAfterLeg(fuel, site, hasIonScoop) {
  return fuel - legFuelCost(site, hasIonScoop);
}
