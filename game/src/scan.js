// The scan: it answers. Within range it names the site's yield and its hazard,
// so the pilot decides with facts instead of guessing. It costs fuel, so a scan
// is a decision, and its answer is written into the ship's log.
import { SCAN_COST, SHIP } from './config.js';

/** Scan range in chart units, longer while the Survey Array is fitted. */
export function scanRange(hasSurveyArray) {
  return hasSurveyArray ? Math.round(SHIP.scanRange * 1.5) : SHIP.scanRange;
}

/** Is the ship close enough to scan this site? */
export function inScanRange(ship, site, hasSurveyArray) {
  const dx = ship.x - site.x;
  const dy = ship.y - site.y;
  return Math.hypot(dx, dy) <= scanRange(hasSurveyArray);
}

/**
 * Scan a site. Returns the answer the scan gives, or null when out of range.
 * The answer is the site's own yield and hazard, as text the judge can read.
 */
export function performScan(state, site) {
  if (state.fuel < SCAN_COST) return { ok: false, reason: 'NOT ENOUGH FUEL TO SCAN' };
  if (!inScanRange(state.ship, site, state.modules.surveyArray)) {
    return { ok: false, reason: 'OUT OF SCAN RANGE — FLY CLOSER' };
  }
  state.fuel -= SCAN_COST;
  state.stats.scans += 1;
  const answer = `${site.name} — ${site.kind}: ${site.yieldText}. HAZARD: ${site.hazard}.`;
  return { ok: true, answer, siteId: site.id };
}
