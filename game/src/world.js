// EMBER REACH — the expedition's rules and state, with no drawing and no browser
// in it: the chart, the flight, the scan, the discovery and the receipt. step()
// advances one fixed step and returns what happened as bit flags, so the caller can
// react without the world knowing about screens. Nothing here allocates after
// createWorld returns.
import { FIELD, SHIP, START, HAZARD_HULL } from './config.js';
import { SITES, GRADES, siteById } from './data.js';
import { legFuelCost, legDays, thrustBurnPerSecond, canAffordLeg, fuelAfterLeg } from './fuel.js';
import { performScan } from './scan.js';
import { addLog } from './discovery-log.js';
import { applyDiscovery } from './salvage.js';

export const SCREEN_MAP = 'map';
export const SCREEN_FLIGHT = 'flight';
export const SCREEN_DISCOVERY = 'discovery';
export const SCREEN_RECEIPT = 'receipt';

export const EVENT_ARRIVED = 1;
export const EVENT_END = 2;
export const EVENT_SCAN = 4;

export function createWorld(random) {
  const state = {
    screen: SCREEN_MAP,
    time: 0,
    ship: { x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    fuel: START.fuel,
    hull: START.hull,
    day: START.day,
    alloy: 0,
    relics: 0,
    data: 0,
    modules: { ionScoop: false, surveyArray: false, shieldWeave: false },
    current: 'vesta',
    selected: 'cinder',
    target: null,
    visited: [],
    claimed: [],
    log: [],
    scanAnswer: '',
    scanTimer: 0,
    message: '',
    messageTimer: 0,
    discovery: null,
    trail: [],
    endReason: '',
    stats: { scans: 0, discoveries: 0, salvage: 0, legs: 0, fuelBurned: 0 },
  };

  function reset() {
    state.screen = SCREEN_MAP;
    state.time = 0;
    state.ship.x = siteById('vesta').x;
    state.ship.y = siteById('vesta').y;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = -Math.PI / 2;
    state.ship.thrusting = false;
    state.fuel = START.fuel;
    state.hull = START.hull;
    state.day = START.day;
    state.alloy = 0;
    state.relics = 0;
    state.data = 0;
    state.modules = { ionScoop: false, surveyArray: false, shieldWeave: false };
    state.current = 'vesta';
    state.selected = 'cinder';
    state.target = null;
    state.visited = ['vesta'];
    state.claimed = [];
    state.log = [];
    state.scanAnswer = '';
    state.scanTimer = 0;
    state.message = '';
    state.messageTimer = 0;
    state.discovery = null;
    state.trail = [];
    state.endReason = '';
    state.stats = { scans: 0, discoveries: 0, salvage: 0, legs: 0, fuelBurned: 0 };
    addLog(state, 'Departed Vesta Gate. The Reach is open — nine sites, one skiff.');
  }

  function flash(text) {
    state.message = text;
    state.messageTimer = 3;
  }

  function beaconLocked(site) {
    return site.lockedUntilRelics !== undefined && state.relics < site.lockedUntilRelics;
  }

  /** Pick a site on the chart: its fuel plan shows, and it can be flown to. */
  function selectSite(id) {
    if (state.screen !== SCREEN_MAP) return;
    state.selected = id;
  }

  /** Cycle the selection across the chart, for keyboard pilots. */
  function cycleSelection(direction) {
    if (state.screen !== SCREEN_MAP) return;
    const index = SITES.findIndex((site) => site.id === state.selected);
    const next = (index + direction + SITES.length) % SITES.length;
    state.selected = SITES[next].id;
  }

  /** Burn for the selected site: pay the leg, point the ship, and fly. */
  function depart() {
    if (state.screen !== SCREEN_MAP) return false;
    const site = siteById(state.selected);
    if (!site || site.id === state.current) return false;
    if (beaconLocked(site)) {
      flash(`${site.name} IS LOCKED — THE BEACON NEEDS ${site.lockedUntilRelics} RELICS (HAVE ${state.relics})`);
      return false;
    }
    if (!canAffordLeg(state.fuel, site, state.modules.ionScoop)) {
      flash(`NOT ENOUGH FUEL FOR ${site.name} — NEED ${legFuelCost(site, state.modules.ionScoop) + 6} FUEL`);
      return false;
    }
    state.fuel = fuelAfterLeg(state.fuel, site, state.modules.ionScoop);
    state.target = site.id;
    const from = siteById(state.current);
    state.ship.x = from.x;
    state.ship.y = from.y;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.screen = SCREEN_FLIGHT;
    state.stats.legs += 1;
    addLog(state, `Burn for ${site.name} — ${legFuelCost(site, state.modules.ionScoop)} fuel, ${legDays(site)} days.`);
    return true;
  }

  /** One scan from the flight screen: it answers, or says why it cannot. */
  function scan() {
    if (state.screen !== SCREEN_FLIGHT || !state.target) return false;
    const site = siteById(state.target);
    const result = performScan(state, site);
    if (!result.ok) {
      flash(result.reason);
      return false;
    }
    state.scanAnswer = result.answer;
    state.scanTimer = 6;
    addLog(state, `Scan: ${result.answer}`);
    return true;
  }

  function arrive() {
    const site = siteById(state.target);
    const firstVisit = !state.visited.includes(site.id);
    state.day += legDays(site);
    state.ship.vx = 0;
    state.ship.vy = 0;
    if (firstVisit) state.visited.push(site.id);
    state.current = site.id;
    state.target = null;
    if (firstVisit && site.hazard !== 'NONE' && site.hazard !== 'SILENT') {
      const loss = state.modules.shieldWeave ? Math.ceil(HAZARD_HULL / 2) : HAZARD_HULL;
      state.hull = Math.max(0, state.hull - loss);
      addLog(state, `${site.name} hazard ${site.hazard} — hull -${loss} (now ${state.hull}).`);
    }
    state.discovery = { siteId: site.id };
    state.screen = SCREEN_DISCOVERY;
    addLog(state, `Arrived ${site.name} — ${site.kind}. ${site.blurb}`);
    if (state.hull <= 0) {
      endExpedition('HULL LOST IN THE DARK');
      return EVENT_ARRIVED | EVENT_END;
    }
    return EVENT_ARRIVED;
  }

  /**
   * Claim the discovery on the panel. A site's discovery is claimed once — except
   * Vesta Gate, the home depot, which refuels +30 on every return: the hub the
   * whole route plan turns on.
   */
  function claimDiscovery() {
    if (state.screen !== SCREEN_DISCOVERY || !state.discovery) return false;
    const siteId = state.discovery.siteId;
    if (siteId === 'vesta') {
      state.fuel = Math.min(120, state.fuel + 30);
      addLog(state, 'Refuelled at Vesta Gate. +30 FUEL. The dockmaster waves you on.');
    } else if (!state.claimed.includes(siteId)) {
      const found = applyDiscovery(state, siteId);
      state.claimed.push(siteId);
      if (found) addLog(state, found.text);
    } else {
      addLog(state, `Back at ${siteById(siteId).name} — already charted, nothing new to take.`);
    }
    state.discovery = null;
    state.screen = SCREEN_MAP;
    state.selected = state.current;
    if (state.visited.length >= SITES.length) {
      endExpedition('CHART COMPLETE — ALL 9 SITES');
      return true;
    }
    return true;
  }

  /** The expedition's grade, from sites charted and relics carried. */
  function grade() {
    const sites = state.visited.length;
    for (const row of GRADES) {
      if (sites >= row.minSites && state.relics >= row.minRelics) return row;
    }
    return GRADES[GRADES.length - 1];
  }

  function endExpedition(reason) {
    state.endReason = reason;
    state.screen = SCREEN_RECEIPT;
    addLog(state, `Expedition over — ${reason}.`);
  }

  /** Return to base from the chart: the expedition ends and the receipt is written. */
  function returnToBase() {
    if (state.screen !== SCREEN_MAP) return;
    endExpedition('RETURNED TO VESTA GATE');
  }

  /**
   * One fixed step. `thrust` is {x, y} in -1..1: the pilot's thrust vector, or the
   * autopilot's. On the chart the world only ages its timers; in flight the ship
   * accelerates, drifts, burns fuel, and arrives when it reaches its site.
   */
  function step(dt, thrust) {
    let events = 0;
    state.time += dt;
    if (state.messageTimer > 0) state.messageTimer = Math.max(0, state.messageTimer - dt);
    if (state.scanTimer > 0) state.scanTimer = Math.max(0, state.scanTimer - dt);
    if (state.screen !== SCREEN_FLIGHT || !state.target) return events;
    const ship = state.ship;
    const target = siteById(state.target);
    const burning = (thrust.x !== 0 || thrust.y !== 0) && state.fuel > 0;
    if (burning) {
      const burn = thrustBurnPerSecond(state.modules.ionScoop) * dt;
      state.fuel = Math.max(0, state.fuel - burn);
      state.stats.fuelBurned += burn;
      ship.vx += thrust.x * SHIP.thrust * dt;
      ship.vy += thrust.y * SHIP.thrust * dt;
      ship.angle = Math.atan2(thrust.y, thrust.x);
    }
    // A whisper of drag, so drift reads as drift and the ship can still be caught.
    ship.vx *= 1 - 0.12 * dt;
    ship.vy *= 1 - 0.12 * dt;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x = Math.min(FIELD.width - 10, Math.max(10, ship.x + ship.vx * dt));
    ship.y = Math.min(FIELD.height - 10, Math.max(10, ship.y + ship.vy * dt));
    ship.thrusting = burning;
    // The trail is world state, not renderer state: a staged shot keeps the
    // real flight path the autopilot flew, so the drift reads on the frame.
    state.trail.push({ x: ship.x, y: ship.y });
    if (state.trail.length > 26) state.trail.shift();
    const dx = target.x - ship.x;
    const dy = target.y - ship.y;
    if (Math.hypot(dx, dy) <= target.radius + 26) {
      events |= arrive();
    } else if (state.fuel <= 0 && speed < 12) {
      endExpedition('OUT OF FUEL — RESCUED BY A PASSING HAULER');
      events |= EVENT_END;
    }
    return events;
  }

  /**
   * The shot autopilot: thrust toward the target, braking as it closes, so a
   * scripted flight looks like a flown one and always arrives at the same frame.
   */
  function autopilot() {
    if (!state.target) return { x: 0, y: 0 };
    const ship = state.ship;
    const target = siteById(state.target);
    const dx = target.x - ship.x;
    const dy = target.y - ship.y;
    const dist = Math.hypot(dx, dy);
    const speed = Math.hypot(ship.vx, ship.vy);
    const want = Math.min(SHIP.maxSpeed * 0.8, dist * 0.9);
    if (speed > want + 40 && dist > 60) {
      // Too fast to stop in time: thrust against the velocity, not toward the site.
      return { x: -ship.vx / speed, y: -ship.vy / speed };
    }
    if (dist < 8) return { x: 0, y: 0 };
    return { x: dx / dist, y: dy / dist };
  }

  reset();
  return {
    state, reset, selectSite, cycleSelection, depart, scan, claimDiscovery,
    returnToBase, endExpedition, grade, step, autopilot, beaconLocked,
  };
}
