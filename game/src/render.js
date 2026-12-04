// render.js — everything the player sees: the starfield, the planets and
// wrecks, the ship, the HUD (fuel, cargo, credits, timer), the minimap,
// the log, and the start and end screens. All canvas, no images.
export const VIEW_W = 1280;
export const VIEW_H = 720;

const FONT = "'Courier New', monospace";
const TITLE_FONT = "bold 64px 'Courier New', monospace";

export function draw(ctx, state, input) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (state.screen === 'start') drawStart(ctx, state);
  else if (state.screen === 'end') drawEnd(ctx, state);
  else drawPlay(ctx, state, input);
}

// ------------------------------------------------------------------ play

function drawPlay(ctx, state, input) {
  const { camera, ship, world } = state;
  const camX = camera.x - VIEW_W / 2;
  const camY = camera.y - VIEW_H / 2;

  // Deep space.
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawNebula(ctx, camX, camY, state.time);

  // Parallax starfield, three layers.
  for (const s of world.stars) {
    const par = [0.25, 0.5, 0.85][s.layer];
    const x = s.x * par - camX * par;
    const y = s.y * par - camY * par;
    const sx = ((x % (VIEW_W + 40)) + VIEW_W + 40) % (VIEW_W + 40) - 20;
    const sy = ((y % (VIEW_H + 40)) + VIEW_H + 40) % (VIEW_H + 40) - 20;
    const tw = 0.55 + 0.45 * Math.sin(state.time * 1.5 + s.twinkle);
    ctx.globalAlpha = tw * (0.4 + s.layer * 0.3);
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(sx, sy, s.size, s.size);
  }
  ctx.globalAlpha = 1;

  // World objects, in world coordinates.
  ctx.save();
  ctx.translate(-camX, -camY);
  drawScanPulse(ctx, state);
  for (const p of world.planets) drawPlanet(ctx, p, state.time);
  drawStation(ctx, world.station, state.time);
  for (const d of world.derelicts) drawDerelict(ctx, d, state.time);
  for (const a of world.asteroids) drawAsteroid(ctx, a);
  drawShip(ctx, ship, state.time);
  ctx.restore();

  drawHud(ctx, state);
  drawMinimap(ctx, state);
  drawLog(ctx, state);
  drawHint(ctx, state);
  drawButtons(ctx, state);
}

function drawNebula(ctx, camX, camY, time) {
  const blobs = [
    { x: 200, y: 140, r: 260, c: 'rgba(64, 48, 120, 0.20)' },
    { x: 980, y: 560, r: 300, c: 'rgba(24, 90, 110, 0.18)' },
    { x: 640, y: 300, r: 200, c: 'rgba(120, 50, 70, 0.12)' },
  ];
  for (const b of blobs) {
    const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
    g.addColorStop(0, b.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
  }
}

function drawScanPulse(ctx, state) {
  if (!state.scanPulse || state.scanPulse <= 0) return;
  const r = (1 - state.scanPulse) * 620 + 20;
  ctx.globalAlpha = state.scanPulse * 0.5;
  ctx.strokeStyle = '#7fe0ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(state.ship.x, state.ship.y, r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function drawPlanet(ctx, p, time) {
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(p.x, p.y, p.radius * 0.7, p.x, p.y, p.radius * 1.5);
  glow.addColorStop(0, p.color + '44');
  glow.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * 1.5, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  const g = ctx.createRadialGradient(p.x - p.radius * 0.35, p.y - p.radius * 0.35, p.radius * 0.1, p.x, p.y, p.radius);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, p.color);
  g.addColorStop(1, '#0a0a14');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  if (p.ring) {
    ctx.strokeStyle = '#d8b06a88';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, p.radius * 1.7, p.radius * 0.45, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Gravity well hint.
  ctx.strokeStyle = 'rgba(127, 224, 255, 0.10)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(p.x, p.y, p.radius * 3.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#cfe6ff';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(p.name, p.x, p.y - p.radius - 10);
}

function drawStation(ctx, s, time) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(time * 0.15);
  ctx.strokeStyle = '#ffd21f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffd21f88';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, s.radius * 0.6, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.fillStyle = '#ffd21f';
    ctx.fillRect(Math.cos(a) * s.radius - 3, Math.sin(a) * s.radius - 3, 6, 6);
  }
  ctx.restore();
  ctx.fillStyle = '#ffe27a';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(s.name, s.x, s.y - s.radius - 12);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = `12px ${FONT}`;
  ctx.fillText('DOCK: sell cargo + refuel', s.x, s.y + s.radius + 18);
}

function drawDerelict(ctx, d, time) {
  if (d.salvaged) {
    ctx.globalAlpha = 0.35;
  }
  ctx.save();
  ctx.translate(d.x, d.y);
  ctx.rotate(d.angle);
  ctx.fillStyle = '#8a94a6';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -8);
  ctx.lineTo(-18, -4);
  ctx.lineTo(-18, 4);
  ctx.lineTo(-12, 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#5a6474';
  ctx.fillRect(-8, -3, 10, 6);
  ctx.restore();
  // Blinking distress light.
  const blink = Math.sin(time * 3 + d.id) > 0;
  ctx.fillStyle = blink ? '#ff5a5a' : '#5a2020';
  ctx.beginPath();
  ctx.arc(d.x, d.y - 12, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = d.salvaged ? '#5a6474' : '#ffd21f';
  ctx.font = `bold 12px ${FONT}`;
  ctx.textAlign = 'center';
  const label = d.salvaged ? `${d.name} — SALVAGED` : d.revealed
    ? `${d.name} — ${d.parts} parts${d.fuelCells ? ' + fuel' : ''}`
    : 'UNKNOWN SIGNAL';
  ctx.fillText(label, d.x, d.y + 30);
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.fillStyle = a.kind === 'ice' ? '#7fa8c8' : '#6b6258';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const r = a.radius * (0.8 + 0.25 * Math.sin(i * 2.7 + a.x));
    const px = Math.cos(ang) * r;
    const py = Math.sin(ang) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const len = 16 + Math.random() * 10;
    const g = ctx.createLinearGradient(-12, 0, -12 - len, 0);
    g.addColorStop(0, '#ffd21f');
    g.addColorStop(1, 'rgba(255, 90, 30, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - len, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#e8f0ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff5a5a';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------------ HUD

function bar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#1a2233';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x, y, Math.max(0, Math.min(1, frac)) * w, h);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 6);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 6);
  ctx.textAlign = 'left';
}

function drawHud(ctx, state) {
  // Top-left: fuel and hull.
  bar(ctx, 20, 34, 220, 14, state.fuel / 100, state.fuel < 25 ? '#ff5a5a' : '#ffb020', 'FUEL', `${Math.floor(state.fuel)}`);
  bar(ctx, 20, 72, 220, 14, state.hull / 100, '#4fd68a', 'HULL', `${Math.floor(state.hull)}`);
  // Top-center: credits.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(540, 8, 200, 44);
  ctx.fillStyle = '#ffd21f';
  ctx.font = `bold 22px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`${Math.floor(state.credits)} CR`, 640, 38);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = `12px ${FONT}`;
  ctx.fillText(`CARGO ${state.cargo.length}/6`, 640, 68);
  // Timer, top-right under the minimap.
  const t = Math.max(0, state.timeLeft);
  const mm = Math.floor(t / 60);
  const ss = Math.floor(t % 60).toString().padStart(2, '0');
  ctx.fillStyle = t < 30 ? '#ff5a5a' : '#e8f0ff';
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillText(`${mm}:${ss}`, 1260, 178);
  ctx.textAlign = 'left';
}

function drawMinimap(ctx, state) {
  const mw = 190;
  const mh = 140;
  const x0 = VIEW_W - mw - 20;
  const y0 = 20;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x0 - 2, y0 - 2, mw + 4, mh + 4);
  ctx.fillStyle = '#0a1226';
  ctx.fillRect(x0, y0, mw, mh);
  const sx = mw / state.world.width;
  const sy = mh / state.world.height;
  const dot = (wx, wy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x0 + wx * sx, y0 + wy * sy, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const p of state.world.planets) dot(p.x, p.y, p.color, 4);
  dot(state.world.station.x, state.world.station.y, '#ffd21f', 4);
  for (const d of state.world.derelicts) {
    if (!d.salvaged) dot(d.x, d.y, d.revealed ? '#ff9d2e' : '#5a6474', 2.5);
  }
  dot(state.ship.x, state.ship.y, '#ffffff', 3);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(x0 + (state.camera.x - VIEW_W / 2) * sx, y0 + (state.camera.y - VIEW_H / 2) * sy, VIEW_W * sx, VIEW_H * sy);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = `11px ${FONT}`;
  ctx.fillText('KESTREL DRIFT', x0, y0 + mh + 14);
}

function drawLog(ctx, state) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(18, VIEW_H - 24 - state.log.length * 18 - 8, 560, state.log.length * 18 + 12);
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'left';
  state.log.forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? '#ffe27a' : '#9fb8cc';
    ctx.fillText(entry.text, 26, VIEW_H - 30 - i * 18);
  });
}

function drawHint(ctx, state) {
  let hint = '';
  if (state.salvageTarget) {
    hint = state.salvageProgress > 0
      ? `SALVAGING ${state.salvageTarget.name}… ${Math.floor(state.salvageProgress * 100)}% — keep holding E`
      : `Hold E to salvage ${state.salvageTarget.name}`;
  } else if (state.nearStation) {
    hint = 'Press E to dock at HAVEN RING — sell cargo, refuel';
  } else if (state.scanCooldown <= 0) {
    hint = 'SPACE to scan for wrecks and planets';
  }
  if (!hint) return;
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `bold 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(hint, VIEW_W / 2, VIEW_H - 18);
  ctx.textAlign = 'left';
}

export const END_RUN_BUTTON = { x: 1130, y: 640, w: 130, h: 36 };
export const MUTE_BUTTON = { x: 1130, y: 594, w: 130, h: 36 };

function drawButtons(ctx, state) {
  for (const b of [END_RUN_BUTTON, MUTE_BUTTON]) {
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(b.x, b.y, b.w, b.h);
    ctx.strokeStyle = '#8fb8d8';
    ctx.lineWidth = 1;
    ctx.strokeRect(b.x, b.y, b.w, b.h);
  }
  ctx.fillStyle = '#ffd21f';
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('END RUN', END_RUN_BUTTON.x + END_RUN_BUTTON.w / 2, END_RUN_BUTTON.y + 23);
  ctx.fillStyle = '#e8f0ff';
  ctx.fillText(state.audio?.muted ? 'UNMUTE (M)' : 'MUTE (M)', MUTE_BUTTON.x + MUTE_BUTTON.w / 2, MUTE_BUTTON.y + 23);
  ctx.textAlign = 'left';
}

// ------------------------------------------------------------------ start screen

function drawStart(ctx, state) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawNebula(ctx, 0, 0, state.time);
  // A few drifting stars and a planet for the backdrop.
  for (let i = 0; i < 160; i++) {
    const x = (i * 137.5) % VIEW_W;
    const y = (i * 89.3) % VIEW_H;
    ctx.globalAlpha = 0.4 + 0.4 * Math.sin(state.time + i);
    ctx.fillStyle = '#dfe8ff';
    ctx.fillRect(x, y, 2, 2);
  }
  ctx.globalAlpha = 1;
  const pg = ctx.createRadialGradient(1050, 180, 20, 1050, 180, 130);
  pg.addColorStop(0, '#d8b06a');
  pg.addColorStop(1, '#3a2a12');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(1050, 180, 110, 0, Math.PI * 2);
  ctx.fill();

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = TITLE_FONT;
  ctx.fillText('STARFIELD SALVAGE', VIEW_W / 2, 120);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('A salvage run in the Kestrel Drift — one ship, five planets, seven wrecks.', VIEW_W / 2, 152);

  // The twist, front and centre.
  ctx.fillStyle = 'rgba(255, 210, 31, 0.12)';
  ctx.fillRect(290, 180, 700, 74);
  ctx.strokeStyle = '#ffd21f';
  ctx.lineWidth = 2;
  ctx.strokeRect(290, 180, 700, 74);
  ctx.fillStyle = '#ffe27a';
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillText('THE TWIST: FUEL IS MONEY', VIEW_W / 2, 208);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Every burn costs fuel. Refuelling costs credits. The fuel', VIEW_W / 2, 230);
  ctx.fillText('you bring home is worth credits. Slingshots are free — fly close.', VIEW_W / 2, 250);

  // How to play.
  ctx.textAlign = 'left';
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText('HOW TO PLAY', 290, 300);
  ctx.font = `15px ${FONT}`;
  const lines = [
    'Fly to a wreck, hold E to cut it open, haul its parts home.',
    'Dock at HAVEN RING to sell cargo and refuel — refuel is not free.',
    'SPACE scans for wrecks and surveys planets (+5 cr each).',
    'Whip past a planet for a free gravity slingshot — no fuel burned.',
    'Mind the asteroids. 5 minutes on the clock. Cash out with END RUN.',
  ];
  lines.forEach((l, i) => ctx.fillText('• ' + l, 290, 326 + i * 24));

  ctx.fillStyle = '#8fb8d8';
  ctx.font = `15px ${FONT}`;
  ctx.fillText('CONTROLS — W / ↑ or hold mouse: thrust · A D / ← →: turn · Mouse steers', 290, 470);
  ctx.fillText('SPACE: scan · E: salvage / dock · H: end run · P: pause · M: mute', 290, 494);

  const blink = Math.sin(state.time * 3) > -0.2;
  if (blink) {
    ctx.fillStyle = '#ffd21f';
    ctx.font = `bold 20px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', VIEW_W / 2, 580);
    ctx.textAlign = 'left';
  }
  ctx.fillStyle = '#5a6474';
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('An original game — no network, no installs, just you and the Drift.', VIEW_W / 2, 640);
  ctx.textAlign = 'left';
}

// ------------------------------------------------------------------ end screen

function drawEnd(ctx, state) {
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawNebula(ctx, 0, 0, state.time);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd21f';
  ctx.font = TITLE_FONT;
  ctx.fillText('RUN COMPLETE', VIEW_W / 2, 110);
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText(state.endReason, VIEW_W / 2, 146);

  const s = state.endScore;
  const rows = [
    ['Cargo + survey credits', `${s.credits} cr`],
    ['Fuel brought home', `+${s.fuelBonus} cr`],
    ['Hull bonus', `+${s.hullBonus} cr`],
    ['TOTAL SCORE', `${s.total} cr`],
  ];
  ctx.font = `18px ${FONT}`;
  rows.forEach((r, i) => {
    const y = 210 + i * 36;
    ctx.fillStyle = i === 3 ? '#ffd21f' : '#e8f0ff';
    ctx.font = i === 3 ? `bold 22px ${FONT}` : `18px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(r[0], 620, y);
    ctx.textAlign = 'left';
    ctx.fillText(r[1], 660, y);
  });

  ctx.fillStyle = '#ffd21f';
  ctx.font = `bold 30px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(`RANK: ${state.endRank}`, VIEW_W / 2, 400);
  ctx.fillStyle = '#8fb8d8';
  ctx.font = `16px ${FONT}`;
  ctx.fillText(
    `Wrecks salvaged ${state.stats.salvaged} · Slingshots ${state.stats.slingshots} · Planets surveyed ${state.stats.surveyed} · Distance ${Math.floor(state.stats.distance / 100) / 10} km · Fuel burned ${Math.floor(state.stats.fuelBurned)}`,
    VIEW_W / 2, 440,
  );
  ctx.fillStyle = '#e8f0ff';
  ctx.font = `bold 20px ${FONT}`;
  const blink = Math.sin(state.time * 3) > -0.2;
  if (blink) ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW_W / 2, 520);
  ctx.textAlign = 'left';
}
