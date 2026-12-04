// Salvage: what a discovery leaves on the ship. A module is fitted once and
// changes the ship for the rest of the expedition — the Ion Scoop cheapens every
// later leg, the Survey Array lengthens every later scan, the Shield Weave halves
// every later hazard. Salvage is the twist that bends the genre: the ship you
// finish with is not the ship you started with.
import { DISCOVERIES, MODULES } from './data.js';

/** Apply a site's discovery to the state: resources, relics, and one module. */
export function applyDiscovery(state, siteId) {
  const found = DISCOVERIES[siteId];
  if (!found) return null;
  if (found.fuel) state.fuel = Math.min(120, state.fuel + found.fuel);
  if (found.alloy) state.alloy += found.alloy;
  if (found.data) state.data += found.data;
  if (found.relic) state.relics += found.relic;
  if (found.module) {
    state.modules[found.module] = true;
    state.stats.salvage += 1;
  }
  state.stats.discoveries += 1;
  return found;
}

/** The fitted modules, as one readable line for the HUD. */
export function modulesLine(modules) {
  const fitted = Object.keys(MODULES).filter((key) => modules[key]);
  if (fitted.length === 0) return 'MODULES: NONE FITTED';
  return `MODULES: ${fitted.map((key) => MODULES[key].name).join(' · ')}`;
}

/** The one-line effect of a module, for the discovery panel. */
export function moduleEffect(key) {
  return MODULES[key] ? MODULES[key].effect : '';
}
