// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between four screens: chart, flight,
// discovery and receipt.
//
// ?seed=N fixes the starfield's drift. ?shot=map|flight|discovery|receipt (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { STEP } from './config.js';
import { SITES } from './data.js';
import { createRandom } from './random.js';
import { createWorld, SCREEN_DISCOVERY, SCREEN_FLIGHT, SCREEN_MAP, SCREEN_RECEIPT } from './world.js';
import { ACTION_CONFIRM, ACTION_CYCLE_LEFT, ACTION_CYCLE_RIGHT, ACTION_RETURN, ACTION_SCAN, createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  let scene;
  try {
    scene = stageShot(name, world);
  } catch (err) {
    window.__shotError = String(err && err.message ? err.message : err);
    return;
  }
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, world.grade());
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** The site nearest a chart click, when the click lands close enough to count. */
function siteNear(point) {
  let best = null;
  let bestDist = 52;
  for (const site of SITES) {
    const dist = Math.hypot(site.x - point.x, site.y - point.y);
    if (dist < bestDist) {
      bestDist = dist;
      best = site;
    }
  }
  return best;
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function announce(message) {
    status.textContent = message;
  }

  function handleClick() {
    const point = input.takeClick();
    if (!point) return;
    const screen = world.state.screen;
    if (screen === SCREEN_MAP) {
      const site = siteNear(point);
      if (!site) return;
      if (world.state.selected === site.id) world.depart();
      else world.selectSite(site.id);
    } else if (screen === SCREEN_DISCOVERY) {
      world.claimDiscovery();
    } else if (screen === SCREEN_RECEIPT) {
      world.reset();
      announce('New expedition. Nine sites, one skiff.');
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const screen = world.state.screen;
    // ← → step the chart selection on the map (the footer promises it);
    // elsewhere the same keys are thrust, so the flags are ignored there.
    if (actions & ACTION_CYCLE_LEFT && screen === SCREEN_MAP) world.cycleSelection(-1);
    if (actions & ACTION_CYCLE_RIGHT && screen === SCREEN_MAP) world.cycleSelection(1);
    if (actions & ACTION_RETURN && screen === SCREEN_MAP) {
      world.returnToBase();
      announce(`Expedition over. ${world.state.endReason}.`);
    } else if (actions & ACTION_SCAN && screen === SCREEN_FLIGHT) {
      if (world.scan()) announce('Scan answered.');
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_MAP) {
      world.depart();
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_DISCOVERY) {
      world.claimDiscovery();
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_RECEIPT) {
      world.reset();
      announce('New expedition. Nine sites, one skiff.');
    }
  }

  function step() {
    const screen = world.state.screen;
    if (screen === SCREEN_FLIGHT) {
      world.step(STEP, input.thrust());
    } else {
      world.step(STEP, { x: 0, y: 0 });
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleClick();
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    renderer.draw(world.state, world.state.screen, world.grade());
  }

  announce('Ember Reach. Click a site on the chart, or press Enter to burn for it.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
