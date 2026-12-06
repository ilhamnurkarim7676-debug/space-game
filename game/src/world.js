// world.js — the Kestrel Drift star system: planets, the home station,
// derelict ships worth salvaging, and drifting asteroids. Generation is
// seeded, so the same seed always builds the same system.
import { mulberry32, range, pick, intRange } from './rng.js';
import { createBeacon } from './beacon.js';

export const WORLD_WIDTH = 3200;
export const WORLD_HEIGHT = 2400;

const PLANET_DEFS = [
  { name: 'VERA', x: 700, y: 480, radius: 90, gravity: 9000, color: '#c96f3f', ring: false, blurb: 'a rust-red rock world' },
  { name: 'ILYA', x: 2450, y: 620, radius: 150, gravity: 26000, color: '#d8b06a', ring: true, blurb: 'a banded gas giant' },
  { name: 'SOLENNE', x: 2650, y: 1850, radius: 80, gravity: 7000, color: '#9fc4e8', ring: false, blurb: 'an ice world, cracked and bright' },
  { name: 'MARROW', x: 850, y: 2050, radius: 110, gravity: 12000, color: '#b08a4f', ring: false, blurb: 'a dust desert with old craters' },
  { name: 'TETHYS', x: 1700, y: 1250, radius: 70, gravity: 6000, color: '#4f9db0', ring: false, blurb: 'a blue ocean world' },
];

const DERELICT_NAMES = [
  'K-7 WANDERER', 'SS HALCYON', 'MV ORPHEUS', 'IKV BRINE',
  'SS LONG NIGHT', 'FV CASSOWARY', 'MV PELAGIC',
];

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const planets = PLANET_DEFS.map((p) => ({ ...p, surveyed: false }));
  const station = { name: 'HAVEN RING', x: 420, y: 1250, radius: 46 };

  const derelicts = DERELICT_NAMES.map((name, i) => {
    // Spread derelicts away from the station and from planets.
    let x = 0;
    let y = 0;
    let ok = false;
    let tries = 0;
    while (!ok && tries < 60) {
      tries++;
      x = range(rng, 300, WORLD_WIDTH - 300);
      y = range(rng, 300, WORLD_HEIGHT - 300);
      ok = Math.hypot(x - station.x, y - station.y) > 420
        && planets.every((p) => Math.hypot(x - p.x, y - p.y) > p.radius + 220);
    }
    // Deep wrecks, far from Haven Ring, hold parts worth double: the
    // long haul out pays, the short hop home is safe but poor.
    const deep = Math.hypot(x - station.x, y - station.y) > 1500;
    return {
      id: i,
      name,
      x,
      y,
      parts: intRange(rng, 1, 3),
      partValue: deep ? intRange(rng, 16, 30) : intRange(rng, 8, 18),
      fuelCells: rng() < 0.45 ? 1 : 0,
      deep,
      salvaged: false,
      revealed: false,
      angle: rng() * Math.PI * 2,
    };
  });

  const asteroids = [];
  for (let i = 0; i < 26; i++) {
    asteroids.push({
      x: range(rng, 150, WORLD_WIDTH - 150),
      y: range(rng, 150, WORLD_HEIGHT - 150),
      radius: range(rng, 12, 30),
      vx: range(rng, -9, 9),
      vy: range(rng, -9, 9),
      rot: rng() * Math.PI * 2,
      rotV: range(rng, -0.4, 0.4),
      kind: pick(rng, ['rock', 'rock', 'ice']),
    });
  }

  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: range(rng, 0, WORLD_WIDTH),
      y: range(rng, 0, WORLD_HEIGHT),
      size: range(rng, 0.6, 2.2),
      layer: intRange(rng, 0, 2),
      twinkle: range(rng, 0, Math.PI * 2),
    });
  }

  return { seed, width: WORLD_WIDTH, height: WORLD_HEIGHT, planets, station, beacon: createBeacon(), derelicts, asteroids, stars };
}
