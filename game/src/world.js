import { CFG, FIELDS, rng, clamp } from "./config.js";
// Deterministic archipelago: island heightfield from summed cones, 36 storm fronts.
const r = rng(90210);
export const ISLANDS = FIELDS.map((f, i) => ({ x: f.x, z: f.z, rad: 900 + r() * 700, h: i === 0 ? 60 : 140 + r() * 320 }));
for (let i = 0; i < 14; i++) ISLANDS.push({ x: (r() * 2 - 1) * 4200, z: (r() * 2 - 1) * 4200, rad: 500 + r() * 900, h: 80 + r() * 380 });
export function terrainH(x, z) {
  let h = -18;
  for (const isl of ISLANDS) {
    const dx = x - isl.x, dz = z - isl.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d < isl.rad) { const t = 1 - d / isl.rad; h = Math.max(h, isl.h * t * t * (3 - 2 * t) - 10); }
  }
  // flatten airfield pads
  for (const f of FIELDS) {
    const dx = x - f.x, dz = z - f.z, d = Math.sqrt(dx * dx + dz * dz);
    if (d < 420) h = h * (d / 420) + 26 * (1 - d / 420);
  }
  return h;
}
export const FRONTS = [];
{ const fr = rng(777);
  for (let i = 0; i < CFG.frontCount; i++) FRONTS.push({ x: (fr() * 2 - 1) * 4200, z: (fr() * 2 - 1) * 4200, rad: 500 + fr() * 800, drift: 4 + fr() * 9, dir: fr() * Math.PI * 2, power: 0.5 + fr() });
}
export function stormAt(x, z, t) {
  let s = 0;
  for (const f of FRONTS) {
    const fx = f.x + Math.cos(f.dir) * f.drift * t, fz = f.z + Math.sin(f.dir) * f.drift * t;
    const dx = x - fx, dz = z - fz, d = Math.sqrt(dx * dx + dz * dz);
    if (d < f.rad) s = Math.max(s, f.power * (1 - d / f.rad));
  }
  return clamp(s, 0, 1.4);
}
export function nearestField(x, z) {
  let best = 0, bd = 1e12;
  FIELDS.forEach((f, i) => { const d = (x - f.x) ** 2 + (z - f.z) ** 2; if (d < bd) { bd = d; best = i; } });
  return { idx: best, dist: Math.sqrt(bd) };
}
