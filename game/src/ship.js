// ship.js — the salvage ship: thrust, turning, drift, planet gravity and
// slingshots. Fuel is the game's lifeline: every burn costs it, and a
// slingshot is the only free speed.
export const THRUST_ACCEL = 150;
export const TURN_RATE = 3.4;
export const MAX_SPEED = 280;
export const THRUST_BURN = 5; // fuel per second of thrust
export const SHIP_RADIUS = 14;

export function createShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false, flame: 0, trail: [] };
}

// Steer the ship toward a point (mouse steering). Returns the turn applied.
export function steerToward(ship, tx, ty, dt) {
  const want = Math.atan2(ty - ship.y, tx - ship.x);
  let diff = want - ship.angle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  const step = Math.max(-TURN_RATE * dt, Math.min(TURN_RATE * dt, diff));
  ship.angle += step;
  return step;
}

export function updateShip(ship, input, world, state, dt) {
  const events = [];
  ship.thrusting = false;

  // Keyboard turning.
  if (input.keys.has('ArrowLeft') || input.keys.has('KeyA')) ship.angle -= TURN_RATE * dt;
  if (input.keys.has('ArrowRight') || input.keys.has('KeyD')) ship.angle += TURN_RATE * dt;
  // Mouse steering: when the mouse has moved recently, turn toward it.
  if (input.mouseMoved && Date.now() - input.mouseMovedAt < 900) {
    steerToward(ship, input.worldMouseX, input.worldMouseY, dt);
  }

  const thrustKey = input.keys.has('ArrowUp') || input.keys.has('KeyW');
  const thrustMouse = input.mouse.down;
  if ((thrustKey || thrustMouse) && state.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * THRUST_ACCEL * dt;
    ship.vy += Math.sin(ship.angle) * THRUST_ACCEL * dt;
    ship.thrusting = true;
    ship.flame = 1;
    state.fuel = Math.max(0, state.fuel - THRUST_BURN * dt);
    state.stats.fuelBurned += THRUST_BURN * dt;
  } else {
    ship.flame = Math.max(0, ship.flame - dt * 4);
  }

  // Planet gravity: a free pull, and a slingshot when you whip past close.
  for (const p of world.planets) {
    const dx = p.x - ship.x;
    const dy = p.y - ship.y;
    const d2 = dx * dx + dy * dy;
    const d = Math.sqrt(d2) || 1;
    const pull = p.gravity / Math.max(d2, p.radius * p.radius * 0.6);
    ship.vx += (dx / d) * pull * dt;
    ship.vy += (dy / d) * pull * dt;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (d < p.radius * 3.2 && speed > 130 && state.slingshotCooldown <= 0) {
      state.slingshotCooldown = 4;
      state.stats.slingshots++;
      events.push({ type: 'slingshot', planet: p.name });
    }
    // Brushing a planet's surface hurts.
    if (d < p.radius + SHIP_RADIUS) {
      const nx = -dx / d;
      const ny = -dy / d;
      ship.x = p.x + nx * (p.radius + SHIP_RADIUS + 1);
      ship.y = p.y + ny * (p.radius + SHIP_RADIUS + 1);
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) {
        ship.vx -= 1.6 * dot * nx;
        ship.vy -= 1.6 * dot * ny;
      }
      if (Math.abs(dot) > 60 && state.hullCooldown <= 0) {
        state.hullCooldown = 1;
        events.push({ type: 'planet-hit', planet: p.name, damage: 14 });
      }
    }
  }

  // Gentle drag so the ship stays controllable, and a speed cap.
  ship.vx *= Math.pow(0.995, dt * 60);
  ship.vy *= Math.pow(0.995, dt * 60);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > MAX_SPEED) {
    ship.vx = (ship.vx / speed) * MAX_SPEED;
    ship.vy = (ship.vy / speed) * MAX_SPEED;
  }

  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  state.stats.distance += speed * dt;

  // Engine trail: the last few seconds of flight, so thrust and drift
  // stay visible on screen after the flame is gone.
  if (speed > 25) {
    ship.trail.push({ x: ship.x, y: ship.y });
    if (ship.trail.length > 26) ship.trail.shift();
  }

  // World edge: bounce softly back in.
  if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.6; }
  if (ship.x > world.width - 40) { ship.x = world.width - 40; ship.vx = -Math.abs(ship.vx) * 0.6; }
  if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.6; }
  if (ship.y > world.height - 40) { ship.y = world.height - 40; ship.vy = -Math.abs(ship.vy) * 0.6; }

  // Asteroid collisions.
  for (const a of world.asteroids) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.radius + SHIP_RADIUS) {
      const nx = (ship.x - a.x) / (d || 1);
      const ny = (ship.y - a.y) / (d || 1);
      ship.x = a.x + nx * (a.radius + SHIP_RADIUS + 1);
      ship.y = a.y + ny * (a.radius + SHIP_RADIUS + 1);
      const dot = ship.vx * nx + ship.vy * ny;
      if (dot < 0) {
        ship.vx -= 1.8 * dot * nx;
        ship.vy -= 1.8 * dot * ny;
      }
      if (Math.abs(dot) > 50 && state.hullCooldown <= 0) {
        state.hullCooldown = 1;
        events.push({ type: 'asteroid-hit', damage: 12 });
      }
    }
  }

  return events;
}
