import { rng, clamp } from "./config.js";
// 36 storm fronts, 14 thermals, 9 breakable parts.
// Skim a front's wall (graze band) to steal lift and charge; enter it and parts break.
export const PARTS = ["left wing","right wing","tail","engine","prop","rudder","gear","radio","fuel line"];
export function makeSky(seed = 2718) {
  const r = rng(seed), fronts = [], thermals = [];
  for (let i = 0; i < 36; i++) fronts.push({ x: (r() * 2 - 1) * 4000, z: (r() * 2 - 1) * 4000, rad: 520 + r() * 760, drift: 5 + r() * 8, dir: r() * Math.PI * 2 });
  for (let i = 0; i < 14; i++) thermals.push({ x: (r() * 2 - 1) * 3600, z: (r() * 2 - 1) * 3600, rad: 300 + r() * 260 });
  return { fronts, thermals, parts: PARTS.map(name => ({ name, hp: 100 })) };
}
export function frontState(sky, x, z, t) {
  // returns {graze:0..1 in the skim band, inside:0..1 deep in a wall, lift}
  let graze = 0, inside = 0;
  for (const f of sky.fronts) {
    const fx = f.x + Math.cos(f.dir) * f.drift * t, fz = f.z + Math.sin(f.dir) * f.drift * t;
    const d = Math.hypot(x - fx, z - fz), edge = Math.abs(d - f.rad);
    if (edge < 170) graze = Math.max(graze, 1 - edge / 170);
    if (d < f.rad - 120) inside = Math.max(inside, clamp((f.rad - 120 - d) / 400, 0, 1));
  }
  let lift = 0;
  for (const th of sky.thermals) { const d = Math.hypot(x - th.x, z - th.z); if (d < th.rad) lift = Math.max(lift, 1 - d / th.rad); }
  return { graze, inside, lift };
}
export function damageParts(sky, inside, dt, t) {
  if (inside <= 0) return null;
  const idx = Math.floor(t * 0.7) % sky.parts.length;
  const part = sky.parts[idx];
  if (part.hp > 0) { part.hp = Math.max(0, part.hp - inside * dt * 16); if (part.hp === 0) return part; }
  return null;
}
export function brokenCount(sky) { return sky.parts.filter(p => p.hp <= 0).length; }
export function worstPart(sky) { return sky.parts.reduce((a, b) => (b.hp < a.hp ? b : a)); }
