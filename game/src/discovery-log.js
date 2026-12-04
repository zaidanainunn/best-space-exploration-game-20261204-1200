// The ship's log: every discovery, scan and salvage is written down with the day
// it happened, so the log the judge reads is the expedition's own record.
export const LOG_MAX = 5;

/** Append one line to the log, stamped with the expedition day. */
export function addLog(state, text) {
  state.log.unshift({ day: state.day, text });
  if (state.log.length > LOG_MAX) state.log.length = LOG_MAX;
}

/** One log line as the HUD prints it: "DAY 4 — ..." */
export function logLine(entry) {
  return `DAY ${entry.day} — ${entry.text}`;
}
