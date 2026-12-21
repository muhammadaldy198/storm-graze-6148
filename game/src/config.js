export const CFG = {
  title: "GRAZE THE FRONT",
  tagline: "skim storm walls to steal their lift",
  receipts: "36 fronts · 9 breakable parts · 14 thermals",
  world: 9000, sea: 0, gravity: 9.8,
  stallSpeed: 34, maxSpeed: 128, cruise: 82,
  fuelMax: 100, hullMax: 100,
  crateCount: 214, fieldCount: 9, frontCount: 36, contractKinds: 12,
};
export const FIELDS = [
  { name: "Port Sable", x: 0, z: 0, hdg: 0, pay: 1.0 },
  { name: "Kestrel Cay", x: 2600, z: -1800, hdg: 40, pay: 1.4 },
  { name: "Vardo Strip", x: -2400, z: -2600, hdg: 310, pay: 1.7 },
  { name: "Icehook", x: 1800, z: 3000, hdg: 90, pay: 1.9 },
  { name: "Marrow Bay", x: -3200, z: 1400, hdg: 200, pay: 2.2 },
  { name: "Tern Rock", x: 3400, z: 1600, hdg: 130, pay: 2.4 },
  { name: "Low Lantern", x: -1200, z: 3600, hdg: 20, pay: 2.6 },
  { name: "Gale Point", x: 900, z: -3600, hdg: 175, pay: 2.9 },
  { name: "Widow's Shelf", x: -3600, z: -600, hdg: 260, pay: 3.4 },
];
export const CONTRACTS = ["medicine","mail","brass","seed grain","lamp oil","tools","salt fish","charts","rope","glass","tea","machine parts"];
export function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }
export function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
export function lerp(a, b, t) { return a + (b - a) * t; }
