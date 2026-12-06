// beacon.js — the Ancient Beacon: a rare pre-human relay adrift at the
// far edge of the Kestrel Drift. It is the map's long-range goal: flying
// out to it costs fuel and time, and surveying it pays 25 credits, so the
// map rewards going further than the wrecks near home.
export const BEACON_SURVEY_BONUS = 25;

export function createBeacon() {
  // Far from Haven Ring, in the empty top-right reach of the Drift.
  return { name: 'ANCIENT BEACON', x: 2950, y: 280, surveyed: false };
}

// A pulsing diamond relay with a slow halo ring, so it reads as a place
// worth reaching even from the edge of the screen.
export function drawBeacon(ctx, beacon, time) {
  const pulse = 0.6 + 0.4 * Math.sin(time * 2);
  ctx.save();
  ctx.translate(beacon.x, beacon.y);
  // Halo.
  ctx.strokeStyle = `rgba(127, 224, 255, ${0.25 + 0.2 * pulse})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 34 + 6 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(127, 224, 255, 0.12)';
  ctx.beginPath();
  ctx.arc(0, 0, 58 + 8 * pulse, 0, Math.PI * 2);
  ctx.stroke();
  // Diamond body.
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#bfefff';
  ctx.fillRect(-11, -11, 22, 22);
  ctx.fillStyle = '#2a7ea8';
  ctx.fillRect(-6, -6, 12, 12);
  ctx.restore();
  ctx.fillStyle = beacon.surveyed ? '#5a6474' : '#7fe0ff';
  ctx.font = "bold 12px 'Courier New', monospace";
  ctx.textAlign = 'center';
  ctx.fillText(beacon.surveyed ? 'ANCIENT BEACON — SURVEYED' : 'ANCIENT BEACON — +25 CR', beacon.x, beacon.y + 76);
}
