// The screenshot scenes behind ?shot=map|flight|discovery|receipt. Each one plays
// the real rules forward from a fresh world — a plotted leg, an autopilot flight,
// a scan that answers, a discovery claimed — so the frame is what a real
// expedition looks like, and the same seed always gives the same frame.
import { STEP } from './config.js';
import { siteById } from './data.js';
import { inScanRange } from './scan.js';
import { EVENT_ARRIVED, SCREEN_DISCOVERY, SCREEN_FLIGHT, SCREEN_RECEIPT } from './world.js';

/** Steps a single leg is allowed to take before the shot gives up loudly. */
const MAX_LEG_STEPS = 3600;

/**
 * Fly one leg with the autopilot, scanning once in range when asked. With
 * `stopDistance` set, the flight stops while still en route — a live flight
 * frame, not an arrival — once the scan has answered and the ship has closed
 * to that distance.
 */
function flyLeg(world, siteId, scanFirst, stopDistance) {
  world.selectSite(siteId);
  if (!world.depart()) throw new Error(`shot: cannot depart for ${siteId} (fuel ${Math.round(world.state.fuel)})`);
  let scanned = false;
  for (let index = 0; index < MAX_LEG_STEPS; index += 1) {
    if (scanFirst && !scanned && inScanRange(world.state.ship, siteById(siteId), world.state.modules.surveyArray)) {
      world.scan();
      scanned = true;
    }
    const events = world.step(STEP, world.autopilot());
    if (events & EVENT_ARRIVED) return;
    if (world.state.screen !== SCREEN_FLIGHT) throw new Error(`shot: flight to ${siteId} ended early (${world.state.screen})`);
    if (stopDistance && scanned) {
      const ship = world.state.ship;
      const target = siteById(siteId);
      if (Math.hypot(target.x - ship.x, target.y - ship.y) <= stopDistance) return;
    }
  }
  throw new Error(`shot: flight to ${siteId} did not arrive in ${MAX_LEG_STEPS} steps`);
}

/** The full expedition the receipt shot proves: all nine sites, both relic runs. */
const RECEIPT_ROUTE = ['cinder', 'thalea', 'korvax', 'ember', 'pell', 'halcyon', 'hollow', 'vesta', 'beacon'];

function stageReceipt(world) {
  for (const siteId of RECEIPT_ROUTE) {
    flyLeg(world, siteId, siteId === 'thalea' || siteId === 'ember');
    if (world.state.screen !== SCREEN_DISCOVERY) throw new Error(`shot: no discovery at ${siteId}`);
    world.claimDiscovery();
    if (world.state.screen === SCREEN_RECEIPT) break;
  }
  if (world.state.screen !== SCREEN_RECEIPT) throw new Error('shot: expedition did not end in a receipt');
  for (let index = 0; index < 60; index += 1) world.step(STEP, { x: 0, y: 0 });
  return { screen: world.state.screen };
}

/**
 * Set `world` to the named scene (map, flight, discovery or receipt; any other name
 * is map) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'flight') {
    flyLeg(world, 'thalea', true, 160);
    for (let index = 0; index < 20; index += 1) world.step(STEP, world.autopilot());
    return { screen: world.state.screen };
  }
  if (name === 'discovery') {
    flyLeg(world, 'korvax', false);
    for (let index = 0; index < 30; index += 1) world.step(STEP, { x: 0, y: 0 });
    return { screen: world.state.screen };
  }
  if (name === 'receipt') return stageReceipt(world);
  world.selectSite('korvax');
  for (let index = 0; index < 120; index += 1) world.step(STEP, { x: 0, y: 0 });
  return { screen: world.state.screen };
}
