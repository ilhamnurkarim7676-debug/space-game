// main.js — Starfield Salvage: bootstrap, the game loop, the screen
// machine (start / play / end), pause, and the deterministic ?shot=
// states used for screenshots. The game itself is the modules it loads.
import { createWorld } from './world.js';
import { createShip, updateShip, SHIP_RADIUS } from './ship.js';
import { updateSalvage, nearStation, endRun, MISSION_TIME } from './salvage.js';
import { doScan, addLog, SCAN_COOLDOWN } from './scan.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { draw, VIEW_W, VIEW_H, END_RUN_BUTTON, MUTE_BUTTON, showBanner } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newRun(seed) {
  const world = createWorld(seed);
  const ship = createShip(world.station.x + 120, world.station.y + 60);
  return {
    screen: 'start',
    time: 0,
    timeLeft: MISSION_TIME,
    fuel: 100,
    hull: 100,
    credits: 0,
    cargo: [],
    ship,
    world,
    camera: { x: ship.x, y: ship.y },
    log: [],
    scanCooldown: 0,
    scanPulse: 0,
    banner: null,
    frozen: false, // screenshot states freeze the sim so the frame holds
    salvageTarget: null,
    salvageProgress: 0,
    dockCooldown: 0,
    slingshotCooldown: 0,
    hullCooldown: 0,
    paused: false,
    stats: { salvaged: 0, slingshots: 0, surveyed: 0, scans: 0, docks: 0, distance: 0, fuelBurned: 0 },
    endReason: '',
    endScore: null,
    endRank: '',
    audio: createAudio(),
    nearStation: false,
  };
}

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const state = newRun(seed);
const input = createInput(canvas, state.camera);

addLog(state, 'Welcome to the Kestrel Drift, salvager. Find a wreck, cut it open, sell the parts.');

function startRun() {
  if (state.screen !== 'start') return;
  state.screen = 'play';
  state.audio.ensure();
  addLog(state, 'Launch! Haven Ring behind you, seven wrecks out there.');
}

function restart() {
  const fresh = newRun(Math.floor(Math.random() * 100000));
  Object.assign(state, fresh, { screen: 'play' });
  addLog(state, 'New run. Same Drift, new wrecks.');
}

function pointIn(b, x, y) {
  return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
}

function handleClicks() {
  if (!input.clicked) return;
  const { x, y } = input.clicked;
  input.clicked = null;
  if (state.screen === 'start') {
    startRun();
    return;
  }
  if (state.screen === 'end') {
    restart();
    return;
  }
  if (pointIn(END_RUN_BUTTON, x, y)) {
    input.mouse.down = false;
    endRun(state, 'You cashed out and flew home.');
    return;
  }
  if (pointIn(MUTE_BUTTON, x, y)) {
    input.mouse.down = false;
    state.audio.muted = !state.audio.muted;
  }
}

function updatePlay(dt, justPressed) {
  input.updateWorldMouse();

  if (justPressed('Space')) {
    if (doScan(state)) state.audio.scan();
  }
  if (justPressed('KeyM')) state.audio.muted = !state.audio.muted;
  if (justPressed('KeyH')) {
    endRun(state, 'You cashed out and flew home.');
    return;
  }

  // Drift the asteroids.
  for (const a of state.world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.rotV * dt;
    if (a.x < 60 || a.x > state.world.width - 60) a.vx *= -1;
    if (a.y < 60 || a.y > state.world.height - 60) a.vy *= -1;
  }

  const events = updateShip(state.ship, input, state.world, state, dt);
  for (const ev of events) {
    if (ev.type === 'slingshot') {
      addLog(state, `Slingshot around ${ev.planet}! Free speed, zero fuel.`);
      showBanner(state, `SLINGSHOT AROUND ${ev.planet}! FREE SPEED`);
      state.audio.slingshot();
    } else if (ev.type === 'asteroid-hit') {
      state.hull = Math.max(0, state.hull - ev.damage);
      addLog(state, `Asteroid strike! Hull -${ev.damage}.`);
      state.audio.hit();
    } else if (ev.type === 'planet-hit') {
      state.hull = Math.max(0, state.hull - ev.damage);
      addLog(state, `Scraped ${ev.planet}'s atmosphere! Hull -${ev.damage}.`);
      state.audio.hit();
    }
  }

  updateSalvage(state, input, dt);
  state.nearStation = nearStation(state);

  // Passive fuel burn: even idling costs a little.
  state.fuel = Math.max(0, state.fuel - 0.25 * dt);

  state.scanCooldown = Math.max(0, state.scanCooldown - dt);
  state.scanPulse = Math.max(0, state.scanPulse - dt * 1.4);
  if (state.banner) {
    state.banner.t -= dt;
    if (state.banner.t <= 0) state.banner = null;
  }
  state.slingshotCooldown = Math.max(0, state.slingshotCooldown - dt);
  state.hullCooldown = Math.max(0, state.hullCooldown - dt);

  // Camera follows the ship.
  state.camera.x += (state.ship.x - state.camera.x) * Math.min(1, dt * 4);
  state.camera.y += (state.ship.y - state.camera.y) * Math.min(1, dt * 4);

  state.timeLeft -= dt;
  if (state.timeLeft <= 0) {
    endRun(state, 'Time up — the salvage window closed.');
    return;
  }
  if (state.hull <= 0) {
    endRun(state, 'Hull breached — the ship came home in pieces.');
    return;
  }
  const speed = Math.hypot(state.ship.vx, state.ship.vy);
  if (state.fuel <= 0 && speed < 8) {
    endRun(state, 'Stranded — out of fuel, adrift in the Drift.');
  }
}

// Deterministic screenshot states: real game state, built with the same
// code a live run uses, so the screenshots are honest renders. Frozen so
// the frame holds still: banner, scan pulse and thrust stay visible.
function applyShot(shot) {
  if (shot === 'start') {
    state.time = 1.2;
    return;
  }
  if (shot === 'cover') {
    // Mid-flight by ILYA, the ringed gas giant: thrusting toward a
    // revealed wreck, scan pulse out, log full, cargo 4/6.
    state.screen = 'play';
    state.frozen = true;
    state.time = 42;
    state.timeLeft = 214;
    state.fuel = 58;
    state.hull = 91;
    state.credits = 86;
    const d0 = state.world.derelicts[0];
    const d1 = state.world.derelicts[1];
    const d2 = state.world.derelicts[2];
    d0.salvaged = true;
    state.stats.salvaged = 2;
    state.stats.slingshots = 1;
    state.stats.surveyed = 2;
    state.stats.scans = 3;
    d1.revealed = true;
    d1.parts = 3;
    d1.fuelCells = 1;
    state.cargo = [
      { value: 18, from: d0.name },
      { value: 12, from: d0.name },
      { value: 22, from: 'MV ORPHEUS' },
      { value: 9, from: 'MV ORPHEUS' },
    ];
    state.world.planets[0].surveyed = true;
    state.world.planets[1].surveyed = true;
    // Ship just off ILYA's rings, nose on the next wreck.
    state.ship.x = 2700;
    state.ship.y = 700;
    state.ship.vx = 40;
    state.ship.vy = -15;
    d2.x = state.ship.x + 130;
    d2.y = state.ship.y - 50;
    d2.revealed = true;
    state.ship.angle = Math.atan2(d2.y - state.ship.y, d2.x - state.ship.x);
    state.ship.thrusting = true;
    state.ship.flame = 1;
    for (let i = 1; i <= 20; i++) {
      state.ship.trail.push({
        x: state.ship.x - Math.cos(state.ship.angle) * i * 9,
        y: state.ship.y - Math.sin(state.ship.angle) * i * 9,
      });
    }
    state.camera.x = state.ship.x;
    state.camera.y = state.ship.y;
    state.salvageTarget = d2;
    state.salvageProgress = 0.55;
    state.scanPulse = 0.45;
    state.banner = { text: 'SCAN: SS HALCYON HOLDS 3 PARTS + A FUEL CELL', t: 999 };
    addLog(state, 'Salvaged K-7 WANDERER: +2 parts.');
    addLog(state, 'Surveyed ILYA — a banded gas giant. +5 cr survey bonus.');
    addLog(state, 'Scan: SS HALCYON holds 3 parts + a fuel cell.');
    addLog(state, 'Slingshot around VERA! Free speed, zero fuel.');
    return;
  }
  if (shot === 'dock') {
    // Beside HAVEN RING with a full hold, just after selling.
    state.screen = 'play';
    state.frozen = true;
    state.time = 190;
    state.timeLeft = 96;
    state.fuel = 34;
    state.hull = 95;
    state.credits = 120;
    state.stats.salvaged = 3;
    state.stats.docks = 1;
    state.stats.surveyed = 2;
    state.stats.slingshots = 2;
    state.cargo = [
      { value: 21, from: 'SS HALCYON' },
      { value: 17, from: 'SS HALCYON' },
      { value: 25, from: 'IKV BRINE' },
      { value: 14, from: 'IKV BRINE' },
      { value: 19, from: 'MV ORPHEUS' },
      { value: 11, from: 'MV ORPHEUS' },
    ];
    state.world.planets[0].surveyed = true;
    state.world.planets[1].surveyed = true;
    state.ship.x = 500;
    state.ship.y = 1280;
    state.ship.vx = 0;
    state.ship.vy = 0;
    state.ship.angle = Math.atan2(state.world.station.y - state.ship.y, state.world.station.x - state.ship.x);
    state.camera.x = state.ship.x;
    state.camera.y = state.ship.y;
    state.nearStation = true;
    state.banner = { text: 'DOCKED — SOLD 3 PARTS FOR 54 CR', t: 999 };
    addLog(state, 'Docked at HAVEN RING: sold 3 parts for 54 cr, refuelled 20 fuel for 10 cr.');
    addLog(state, 'Salvaged IKV BRINE: +2 parts — a deep wreck, parts worth double.');
    addLog(state, 'Slingshot around ILYA! Free speed, zero fuel.');
    addLog(state, 'Scan: MV ORPHEUS holds 2 parts.');
    return;
  }
  if (shot === 'beacon') {
    // At the Ancient Beacon, far edge of the Drift, ILYA behind.
    state.screen = 'play';
    state.frozen = true;
    state.time = 240;
    state.timeLeft = 152;
    state.fuel = 44;
    state.hull = 88;
    state.credits = 96;
    state.stats.salvaged = 1;
    state.stats.slingshots = 2;
    state.stats.surveyed = 3;
    state.stats.scans = 5;
    state.cargo = [{ value: 24, from: 'SS LONG NIGHT' }];
    state.world.beacon.surveyed = true;
    state.world.planets[0].surveyed = true;
    state.world.planets[1].surveyed = true;
    state.ship.x = 2800;
    state.ship.y = 380;
    state.ship.vx = 30;
    state.ship.vy = -10;
    state.ship.angle = Math.atan2(state.world.beacon.y - state.ship.y, state.world.beacon.x - state.ship.x);
    state.ship.thrusting = true;
    state.ship.flame = 1;
    for (let i = 1; i <= 16; i++) {
      state.ship.trail.push({
        x: state.ship.x - Math.cos(state.ship.angle) * i * 9,
        y: state.ship.y - Math.sin(state.ship.angle) * i * 9,
      });
    }
    state.camera.x = state.ship.x;
    state.camera.y = state.ship.y;
    state.scanPulse = 0.5;
    state.banner = { text: 'ANCIENT BEACON SURVEYED — +25 CR', t: 999 };
    addLog(state, 'Surveyed the ANCIENT BEACON — a pre-human relay, still humming. +25 cr.');
    addLog(state, 'Salvaged SS LONG NIGHT: +1 part.');
    addLog(state, 'Slingshot around TETHYS! Free speed, zero fuel.');
    addLog(state, 'Scan: nothing new in range. Fly further out.');
    return;
  }
  if (shot === 'end') {
    state.screen = 'play';
    state.time = 290;
    state.timeLeft = 0;
    state.fuel = 41;
    state.hull = 76;
    state.credits = 168;
    state.stats.salvaged = 5;
    state.stats.slingshots = 3;
    state.stats.surveyed = 4;
    state.stats.docks = 2;
    state.stats.distance = 48200;
    state.stats.fuelBurned = 61;
    state.cargo = [];
    addLog(state, 'Docked at HAVEN RING: sold 3 parts for 54 cr, refuelled 20 fuel for 10 cr.');
    endRun(state, 'You cashed out and flew home.');
  }
}

let last = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  state.time += dt;

  // Edge-triggered keys: the input module queues every keydown since the
  // last frame, so even a tap shorter than one frame is never missed.
  const justPressed = (code) => input.pressed.has(code);

  if (state.screen === 'start') {
    if (justPressed('Enter') || justPressed('Space')) startRun();
  } else if (state.screen === 'end') {
    if (justPressed('KeyR') || justPressed('Enter')) restart();
  } else if (state.screen === 'play') {
    if (justPressed('KeyP')) state.paused = !state.paused;
    if (!state.paused && !state.frozen) updatePlay(dt, justPressed);
  }
  handleClicks();
  input.pressed.clear();

  draw(ctx, state, input);
  if (state.paused && state.screen === 'play') {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.fillStyle = '#ffd21f';
    ctx.font = "bold 40px 'Courier New', monospace";
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED — press P to fly', VIEW_W / 2, VIEW_H / 2);
    ctx.textAlign = 'left';
  }
  requestAnimationFrame(frame);
}

const shot = params.get('shot');
if (shot) applyShot(shot);

requestAnimationFrame(frame);

// A small handle for automated play-testing; harmless in the shipped game.
window.SALVAGE = { state, input, startRun, restart, endRun };
