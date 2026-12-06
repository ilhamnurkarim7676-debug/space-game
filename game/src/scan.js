// scan.js — the scanner pulse and the ship's log. A scan reveals what a
// derelict holds and surveys a planet the first time it is scanned.
import { showBanner } from './render.js';
import { BEACON_SURVEY_BONUS } from './beacon.js';

export const SCAN_RADIUS = 620;
export const SCAN_COST = 1; // fuel
export const SCAN_COOLDOWN = 2; // seconds

export function addLog(state, text) {
  state.log.unshift({ t: state.time, text });
  if (state.log.length > 7) state.log.pop();
}

export function doScan(state) {
  if (state.scanCooldown > 0 || state.fuel <= 0) return false;
  state.scanCooldown = SCAN_COOLDOWN;
  state.fuel = Math.max(0, state.fuel - SCAN_COST);
  state.scanPulse = 1;
  state.stats.scans++;
  let found = 0;
  for (const d of state.world.derelicts) {
    if (d.salvaged || d.revealed) continue;
    if (Math.hypot(d.x - state.ship.x, d.y - state.ship.y) < SCAN_RADIUS) {
      d.revealed = true;
      found++;
      addLog(state, `Scan: ${d.name} holds ${d.parts} part${d.parts > 1 ? 's' : ''}${d.fuelCells ? ' + a fuel cell' : ''}.`);
    }
  }
  for (const p of state.world.planets) {
    if (p.surveyed) continue;
    if (Math.hypot(p.x - state.ship.x, p.y - state.ship.y) < SCAN_RADIUS) {
      p.surveyed = true;
      state.stats.surveyed++;
      state.credits += 5;
      addLog(state, `Surveyed ${p.name} — ${p.blurb}. +5 cr survey bonus.`);
      showBanner(state, `SURVEYED ${p.name} — +5 CR`);
    }
  }
  // The Ancient Beacon is the long-range goal: one scan out here pays
  // five times a planet survey.
  const b = state.world.beacon;
  if (b && !b.surveyed && Math.hypot(b.x - state.ship.x, b.y - state.ship.y) < SCAN_RADIUS) {
    b.surveyed = true;
    state.stats.surveyed++;
    state.credits += BEACON_SURVEY_BONUS;
    addLog(state, `Surveyed the ANCIENT BEACON — a pre-human relay, still humming. +${BEACON_SURVEY_BONUS} cr.`);
    showBanner(state, `ANCIENT BEACON SURVEYED — +${BEACON_SURVEY_BONUS} CR`);
  }
  if (found === 0 && state.stats.surveyed === 0) {
    addLog(state, 'Scan: nothing new in range. Fly further out.');
  }
  return true;
}
