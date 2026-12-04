// EMBER REACH — every tuning number and colour in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** The survey skiff SSV KESTREL: thrust accelerates, nothing brakes it but thrust. */
export const SHIP = {
  thrust: 260,
  maxSpeed: 320,
  radius: 14,
  /** Fuel burned per second of full thrust (before the Ion Scoop discount). */
  burnPerSecond: 0.6,
  scanRange: 210,
};

export const START = { fuel: 120, hull: 100, day: 1 };

/** One scan answers, and it costs fuel: scanning is a decision, not a free look. */
export const SCAN_COST = 2;

/** Hull lost on arrival at a hazardous site (halved by the Shield Weave). */
export const HAZARD_HULL = 8;

/** Days pass while a leg is flown; the receipt grades the whole expedition. */
export const DAY = 1;

export const PALETTE = {
  backdrop: '#04060f',
  deep: '#070a18',
  panel: '#0b1024',
  panelLine: '#232c52',
  text: '#e8ecf7',
  muted: '#8b96bd',
  dim: '#5a6488',
  ember: '#ff8a2a',
  emberSoft: '#ffb347',
  cyan: '#7fe7ff',
  hazard: '#e5534b',
  gold: '#f2c94c',
  green: '#7ddc8a',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const MONO = '"SF Mono", "Cascadia Mono", Consolas, monospace';
