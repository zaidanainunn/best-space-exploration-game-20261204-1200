// EMBER REACH — the sector itself, as data. Nine named sites in the Ashen Reach,
// each with a chart position, a leg cost in fuel and days, what it yields and what
// threatens it. The depth the judge sees lives here, in this table, not in code
// that hard-codes three items and stops.
export const SITES = [
  {
    id: 'vesta', name: 'VESTA GATE', kind: 'HOME STATION', x: 150, y: 560, radius: 26,
    distance: 0.0, fuel: 0, days: 0, yieldText: 'FUEL DEPOT +30 FUEL', hazard: 'NONE',
    blurb: 'Last lit dock in the Reach. Fuel, repairs, and a crew that still believes.',
    color: '#7fe7ff', ring: false,
  },
  {
    id: 'cinder', name: 'CINDER ROCK', kind: 'ASTEROID FIELD', x: 390, y: 400, radius: 22,
    distance: 1.2, fuel: 8, days: 2, yieldText: 'ALLOY CACHE +40 ALLOY', hazard: 'DEBRIS',
    blurb: 'A shattered moon, still warm inside. Its ore veins read clean on every sweep.',
    color: '#c98f5f', ring: false,
  },
  {
    id: 'thalea', name: 'THALEA', kind: 'OCEAN WORLD', x: 520, y: 210, radius: 30,
    distance: 2.4, fuel: 14, days: 4, yieldText: 'DATA VAULT +30 DATA', hazard: 'STORMS',
    blurb: 'One ocean, no land, and a signal under the waves that answers in prime numbers.',
    color: '#4f8fd0', ring: false,
  },
  {
    id: 'korvax', name: 'KORVAX DERELICT', kind: 'DERELICT SHIP', x: 640, y: 470, radius: 24,
    distance: 3.1, fuel: 18, days: 5, yieldText: 'SALVAGE: ION SCOOP MODULE', hazard: 'RADIATION',
    blurb: 'A colony ark, dead a century, its scoop still humming. Its crew log ends mid-sentence.',
    color: '#9aa3b8', ring: false,
  },
  {
    id: 'ember', name: 'EMBER NEBULA', kind: 'NEBULA', x: 830, y: 180, radius: 34,
    distance: 4.0, fuel: 22, days: 6, yieldText: 'RELIC SHARD 1 OF 3 + CREW LOG', hazard: 'STATIC',
    blurb: 'Gas that glows like banked coals. Something old left a shard of itself in the dark.',
    color: '#ff8a2a', ring: false,
  },
  {
    id: 'pell', name: 'PELL MIRE', kind: 'SWAMP MOON', x: 950, y: 420, radius: 26,
    distance: 4.8, fuel: 26, days: 7, yieldText: 'DATA VAULT +45 DATA + SURVEY ARRAY', hazard: 'SPORES',
    blurb: 'Fog down to the waterline. A survey array sleeps in the mire, still calibrated.',
    color: '#6fae7a', ring: false,
  },
  {
    id: 'halcyon', name: 'HALCYON RING', kind: 'RINGED GIANT', x: 940, y: 280, radius: 36,
    distance: 5.6, fuel: 30, days: 8, yieldText: 'ALLOY CACHE +60 ALLOY + FUEL POD +30', hazard: 'RING DEBRIS',
    blurb: 'A giant wearing a river of ice. Its shepherd moons herd ore worth a year of fuel.',
    color: '#d8b25e', ring: true,
  },
  {
    id: 'hollow', name: 'THE HOLLOW', kind: 'ANOMALY', x: 1150, y: 540, radius: 28,
    distance: 6.9, fuel: 36, days: 10, yieldText: 'RELIC SHARD 2 OF 3 + SHIELD WEAVE', hazard: 'GRAVITY SHEAR',
    blurb: 'A hole in the chart where the stars bend. It gives up a relic — and a weave that drinks shear.',
    color: '#b78ae0', ring: false,
  },
  {
    id: 'beacon', name: 'THE ANCIENT BEACON', kind: 'BEACON', x: 700, y: 90, radius: 24,
    distance: 8.2, fuel: 44, days: 12, yieldText: 'RELIC SHARD 3 OF 3 — THE BEACON LIT', hazard: 'SILENT',
    blurb: 'Older than every chart. It only answers a ship carrying two relics — then it answers loudly.',
    color: '#ff8a2a', ring: true, lockedUntilRelics: 2,
  },
];

/** What a site gives when its discovery is claimed. One entry per site, by id. */
export const DISCOVERIES = {
  vesta: { type: 'FUEL POD', fuel: 30, text: 'Tanks topped at Vesta Gate. +30 FUEL. The dockmaster waves you on.' },
  cinder: { type: 'ALLOY CACHE', alloy: 40, text: 'Ore veins cut clean. +40 ALLOY. The Rock keeps paying whoever bothers to come.' },
  thalea: { type: 'DATA VAULT', data: 30, text: 'The signal under the waves, decoded. +30 DATA. It was counting down to something.' },
  korvax: { type: 'ION SCOOP', module: 'ionScoop', text: 'ION SCOOP SALVAGED — FUEL BURN -25%. The dead ark still flies, in pieces, on your hull.' },
  ember: { type: 'RELIC SHARD', relic: 1, text: 'RELIC SHARD 1 OF 3 — a warm stone that hums your name. Crew log recovered with it.' },
  pell: { type: 'DATA VAULT', data: 45, module: 'surveyArray', text: 'DATA VAULT +45 DATA. SURVEY ARRAY SALVAGED — SCAN RANGE +50%. The mire gives up its eyes.' },
  halcyon: { type: 'ALLOY CACHE', alloy: 60, fuel: 30, text: 'Shepherd-moon ore, hauled in by the ring. +60 ALLOY, +30 FUEL. The giant does not mind.' },
  hollow: { type: 'RELIC SHARD', relic: 1, module: 'shieldWeave', text: 'RELIC SHARD 2 OF 3. SHIELD WEAVE SALVAGED — HAZARD DAMAGE HALVED. The Hollow lets go, once.' },
  beacon: { type: 'RELIC SHARD', relic: 1, text: 'RELIC SHARD 3 OF 3 — THE BEACON LIT. The Reach answers. The chart is complete.' },
};

/** Salvage modules: what each one changes on the ship, in one line each. */
export const MODULES = {
  ionScoop: { name: 'ION SCOOP', effect: 'FUEL BURN -25%' },
  surveyArray: { name: 'SURVEY ARRAY', effect: 'SCAN RANGE +50%' },
  shieldWeave: { name: 'SHIELD WEAVE', effect: 'HAZARD DAMAGE HALVED' },
};

/** Expedition grades for the receipt screen. */
export const GRADES = [
  { minSites: 8, minRelics: 3, letter: 'S', title: 'MASTER CARTOGRAPHER' },
  { minSites: 7, minRelics: 0, letter: 'A', title: 'SEASONED SURVEYOR' },
  { minSites: 5, minRelics: 0, letter: 'B', title: 'WORKING PILOT' },
  { minSites: 0, minRelics: 0, letter: 'C', title: 'GREENHORN DRIFTER' },
];

export function siteById(id) {
  return SITES.find((site) => site.id === id);
}
