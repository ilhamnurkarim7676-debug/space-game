// salvage.js — cutting derelicts open, docking at Haven Ring, and the
// score. The twist lives here: fuel is money. Every burn costs fuel,
// refuelling costs credits, and the fuel you bring home is worth credits.
import { addLog } from './scan.js';
import { showBanner } from './render.js';

export const SALVAGE_RANGE = 95;
export const SALVAGE_TIME = 1.2; // seconds holding E beside a derelict
export const DOCK_RANGE = 110;
export const CARGO_CAP = 6;
export const REFUEL_RATE = 0.5; // credits per unit of fuel
export const MISSION_TIME = 300; // seconds

export function nearestDerelict(state) {
  let best = null;
  let bestD = Infinity;
  for (const d of state.world.derelicts) {
    if (d.salvaged) continue;
    const dist = Math.hypot(d.x - state.ship.x, d.y - state.ship.y);
    if (dist < bestD) {
      bestD = dist;
      best = d;
    }
  }
  return best && bestD < SALVAGE_RANGE ? best : null;
}

export function nearStation(state) {
  const s = state.world.station;
  return Math.hypot(s.x - state.ship.x, s.y - state.ship.y) < DOCK_RANGE;
}

export function updateSalvage(state, input, dt) {
  const target = nearestDerelict(state);
  state.salvageTarget = target;
  if (target && input.keys.has('KeyE')) {
    state.salvageProgress += dt / SALVAGE_TIME;
    if (state.salvageProgress >= 1) {
      state.salvageProgress = 0;
      finishSalvage(state, target);
    }
  } else {
    state.salvageProgress = Math.max(0, state.salvageProgress - dt * 2);
  }

  // Docking: press E beside Haven Ring to sell cargo and refuel.
  if (nearStation(state) && input.keys.has('KeyE') && !state.dockCooldown) {
    state.dockCooldown = 1;
    dock(state);
  }
  if (state.dockCooldown > 0) state.dockCooldown -= dt;
}

function finishSalvage(state, d) {
  d.salvaged = true;
  state.stats.salvaged++;
  const room = CARGO_CAP - state.cargo.length;
  const taken = Math.min(room, d.parts);
  for (let i = 0; i < taken; i++) state.cargo.push({ value: d.partValue, from: d.name });
  let msg = `Salvaged ${d.name}: +${taken} part${taken !== 1 ? 's' : ''}`;
  if (d.deep) msg += ' — a deep wreck, parts worth double';
  if (taken < d.parts) msg += ` (cargo full, ${d.parts - taken} left behind)`;
  if (d.fuelCells > 0) {
    const gain = 15 * d.fuelCells;
    state.fuel = Math.min(100, state.fuel + gain);
    msg += `, +${gain} fuel from a fuel cell`;
  }
  msg += '.';
  addLog(state, msg);
  showBanner(state, `SALVAGED ${d.name} — +${taken} PART${taken !== 1 ? 'S' : ''}`);
  state.audio?.salvage();
}

function dock(state) {
  const s = state.world.station;
  let earned = 0;
  for (const c of state.cargo) earned += c.value;
  const sold = state.cargo.length;
  state.cargo = [];
  state.credits += earned;
  // Refuel: buy as much as you can afford, at REFUEL_RATE a unit.
  // Rounded to a tenth so the log never shows float dust.
  const missing = 100 - state.fuel;
  const affordable = Math.floor(state.credits / REFUEL_RATE);
  const bought = Math.round(Math.min(missing, affordable) * 10) / 10;
  const cost = Math.round(bought * REFUEL_RATE * 10) / 10;
  state.fuel += bought;
  state.credits = Math.round((state.credits - cost) * 10) / 10;
  state.stats.docks++;
  if (sold > 0 || bought > 0) {
    addLog(state, `Docked at ${s.name}: sold ${sold} part${sold !== 1 ? 's' : ''} for ${earned} cr, refuelled ${bought} fuel for ${cost} cr.`);
    showBanner(state, `DOCKED — SOLD ${sold} PART${sold !== 1 ? 'S' : ''} FOR ${earned} CR`);
  } else {
    addLog(state, `Docked at ${s.name}: cargo empty, tanks already full.`);
  }
  state.audio?.dock();
}

export function computeScore(state) {
  const fuelBonus = Math.floor(state.fuel);
  const hullBonus = Math.floor(state.hull * 0.5);
  const total = Math.floor(state.credits) + fuelBonus + hullBonus;
  return { credits: Math.floor(state.credits), fuelBonus, hullBonus, total };
}

export function rankFor(total) {
  if (total >= 300) return 'STARFIELD LEGEND';
  if (total >= 200) return 'VOID ACE';
  if (total >= 120) return 'ACE SALVAGER';
  if (total >= 60) return 'SALVAGER';
  return 'DRIFTER';
}

export function endRun(state, reason) {
  if (state.screen !== 'play') return;
  state.screen = 'end';
  state.endReason = reason;
  state.endScore = computeScore(state);
  state.endRank = rankFor(state.endScore.total);
  state.audio?.end();
}
