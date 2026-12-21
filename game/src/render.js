import { FIELDS, clamp, rng } from "./config.js";
import { terrainH } from "./world.js";
export function project(cam, x, y, z, W, H) {
  const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z;
  const s = Math.sin(-cam.hdg), c = Math.cos(-cam.hdg);
  const rx = dx * c - dz * s, rz = dx * s + dz * c;
  if (rz > -12) return null;
  const f = H * 1.05;
  return { x: W / 2 + (rx / -rz) * f, y: H * 0.52 - (dy / -rz) * f, d: -rz, s: f / -rz };
}
const stars = (() => { const r = rng(4242), a = []; for (let i = 0; i < 220; i++) a.push([r(), r() * 0.5, r()]); return a; })();
const townLights = (() => { const r = rng(8181), a = []; for (const f of FIELDS) for (let i = 0; i < 46; i++) a.push([f.x + (r() * 2 - 1) * 380, f.z + (r() * 2 - 1) * 380]); return a; })();
export function drawWorld(ctx, W, H, p, t, cockpit, coast) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, "#060d24"); sky.addColorStop(0.5, "#12294d"); sky.addColorStop(0.78, "#3a4a6b"); sky.addColorStop(1, "#7a5a44");
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  for (const [sx, sy, b] of stars) { ctx.fillStyle = `rgba(255,255,255,${0.35 + b * 0.6})`; ctx.fillRect(sx * W, sy * H, b > 0.85 ? 2.4 : 1.4, b > 0.85 ? 2.4 : 1.4); }
  // aurora ribbons
  for (let k = 0; k < 3; k++) {
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32) { const y = H * (0.1 + k * 0.045) + Math.sin(x / 240 + t * 0.3 + k) * 22; x ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = k === 1 ? "rgba(150,110,255,.28)" : "rgba(90,255,180,.32)"; ctx.lineWidth = 7 - k * 2; ctx.stroke();
  }
  ctx.fillStyle = "#f4ecd8"; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.14, 30, 0, 7); ctx.fill();
  ctx.fillStyle = "rgba(244,236,216,.18)"; ctx.beginPath(); ctx.arc(W * 0.82, H * 0.14, 52, 0, 7); ctx.fill();
  const cam = { x: p.x - Math.sin(p.hdg) * (cockpit ? 2 : 95), y: p.alt + (cockpit ? 3 : 30), z: p.z + Math.cos(p.hdg) * (cockpit ? 2 : 95), hdg: p.hdg };
  ctx.fillStyle = "#0a2438"; ctx.fillRect(0, H * 0.52, W, H * 0.48);
  const step = 240, span = 3400, quads = [];
  const gx = Math.round(p.x / step) * step, gz = Math.round(p.z / step) * step;
  for (let ix = -span; ix < span; ix += step) for (let iz = -span; iz < span; iz += step) {
    const x = gx + ix, z = gz + iz;
    const pts = [[x, z], [x + step, z], [x + step, z + step], [x, z + step]].map(([px, pz]) => project(cam, px, terrainH(px, pz), pz, W, H));
    if (pts.some(q => !q)) continue;
    const d = Math.max(...pts.map(q => q.d));
    if (d > 5200) continue;
    quads.push({ pts, d, h: terrainH(x + step / 2, z + step / 2) });
  }
  quads.sort((a, b) => b.d - a.d);
  for (const q of quads) {
    const fog = clamp(1 - q.d / 5200, 0.3, 1);
    let col;
    if (q.h < 2) col = [16, 52, 78]; else if (q.h < 60) col = [92, 78, 58]; else if (q.h < 190) col = [44, 92, 66]; else if (q.h < 330) col = [52, 58, 72]; else col = [168, 182, 205];
    ctx.fillStyle = `rgb(${col.map(v => Math.round(v * fog + 40 * (1 - fog))).join(",")})`;
    ctx.beginPath(); q.pts.forEach((pt, i) => i ? ctx.lineTo(pt.x, pt.y) : ctx.moveTo(pt.x, pt.y)); ctx.closePath(); ctx.fill();
  }
  // town lights
  ctx.fillStyle = "#ffca7a";
  for (const [lx, lz] of townLights) { const a = project(cam, lx, Math.max(terrainH(lx, lz), 4) + 6, lz, W, H); if (a && a.d < 3800) ctx.fillRect(a.x, a.y, 2.2, 2.2); }
  // storm front walls: dark body, bright graze band at the edge
  for (const f of coast.fronts) {
    const fx = f.x + Math.cos(f.dir) * f.drift * t, fz = f.z + Math.sin(f.dir) * f.drift * t;
    const a = project(cam, fx, 430, fz, W, H); if (!a || a.d > 4400 || a.d < 140) continue;
    const w = clamp(f.rad * 1.7 * a.s, 12, 640), hgt = clamp(700 * a.s, 14, 380);
    const g = ctx.createLinearGradient(0, a.y - hgt, 0, a.y + hgt * 0.5);
    g.addColorStop(0, "rgba(38,48,72,.08)"); g.addColorStop(0.55, "rgba(38,48,72,.62)"); g.addColorStop(1, "rgba(38,48,72,.18)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(a.x, a.y - hgt * 0.22, w / 2, hgt / 2, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(143,216,255,.85)"; ctx.lineWidth = Math.max(2, w * 0.012);
    ctx.beginPath(); ctx.ellipse(a.x, a.y - hgt * 0.22, w / 2, hgt / 2, 0, Math.PI * 0.9, Math.PI * 1.9); ctx.stroke();
    // lightning flicker
    if (Math.sin(t * 7 + f.x) > 0.86) { ctx.strokeStyle = "rgba(220,240,255,.9)"; ctx.lineWidth = 2; ctx.beginPath(); let lx = a.x, ly = a.y - hgt * 0.5; ctx.moveTo(lx, ly); for (let k = 0; k < 5; k++) { lx += (k % 2 ? -14 : 14); ly += hgt * 0.16; ctx.lineTo(lx, ly); } ctx.stroke(); }
  }
  // thermals: rising gold spirals
  for (const th of coast.thermals) {
    const a = project(cam, th.x, 300, th.z, W, H); if (!a || a.d > 3600) continue;
    ctx.strokeStyle = "rgba(255,205,110,.55)"; ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let k = 0; k <= 24; k++) { const ang = k / 24 * Math.PI * 4 + t * 1.6, rr = clamp(th.rad * 0.32 * a.s, 3, 60) * (1 - k / 40); const px = a.x + Math.cos(ang) * rr, py = a.y + clamp(300 * a.s, 8, 170) * (0.5 - k / 24); k ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  }
  // home strip
  const f = FIELDS[0], a = project(cam, f.x, 30, f.z, W, H);
  if (a && a.d < 4200) {
    const w = clamp(620 * a.s, 3, 104);
    ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(-p.hdg);
    ctx.fillStyle = "#22242c"; ctx.fillRect(-w * 0.09, -w * 0.62, w * 0.18, w * 1.24);
    ctx.fillStyle = "#ffd76a"; for (let k = -5; k <= 5; k++) { ctx.beginPath(); ctx.arc(-w * 0.11, k * w * 0.12, Math.max(1.4, w * 0.012), 0, 7); ctx.arc(w * 0.11, k * w * 0.12, Math.max(1.4, w * 0.012), 0, 7); ctx.fill(); }
    ctx.restore();
  }
  return cam;
}
export function drawPlane(ctx, W, H, p, t, cockpit) {
  ctx.save(); ctx.translate(W / 2, H * (cockpit ? 0.88 : 0.58)); ctx.rotate(-p.roll * 0.55);
  const s = cockpit ? 2.4 : 1;
  // lantern glow under the plane: she carries the light
  const glow = ctx.createRadialGradient(0, 20 * s, 4, 0, 20 * s, 190 * s);
  glow.addColorStop(0, "rgba(255,205,110,.4)"); glow.addColorStop(1, "rgba(255,205,110,0)");
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 20 * s, 190 * s, 0, 7); ctx.fill();
  ctx.fillStyle = "#7a3b2e"; ctx.beginPath(); ctx.moveTo(-158 * s, 14 * s); ctx.lineTo(-34 * s, -4 * s); ctx.lineTo(34 * s, -4 * s); ctx.lineTo(158 * s, 14 * s); ctx.lineTo(152 * s, 27 * s); ctx.lineTo(-152 * s, 27 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#e8b25c"; ctx.fillRect(-158 * s, 14 * s, 316 * s, 5 * s);
  const body = ctx.createLinearGradient(0, -34 * s, 0, 46 * s);
  body.addColorStop(0, "#f0e4c8"); body.addColorStop(1, "#8a6a44");
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 10 * s, 24 * s, 46 * s, 0, 0, 7); ctx.fill();
  ctx.fillStyle = "#bfe6f2"; ctx.beginPath(); ctx.ellipse(0, -20 * s, 16 * s, 12 * s, 0, 0, 7); ctx.fill();
  // flare rack: glowing canisters along the spine
  for (let i = 0; i < 5; i++) { ctx.fillStyle = i < Math.ceil(p.flares / 5) ? "#ffca5c" : "#5a5148"; ctx.beginPath(); ctx.arc((-16 + i * 8) * s, 16 * s, 3.4 * s, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#7a3b2e"; ctx.beginPath(); ctx.moveTo(-54 * s, 46 * s); ctx.lineTo(54 * s, 46 * s); ctx.lineTo(42 * s, 57 * s); ctx.lineTo(-42 * s, 57 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#a8573f"; ctx.beginPath(); ctx.moveTo(0, 20 * s); ctx.lineTo(7 * s, 50 * s); ctx.lineTo(-7 * s, 50 * s); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ff5544"; ctx.beginPath(); ctx.arc(-158 * s, 17 * s, 4 * s, 0, 7); ctx.fill();
  ctx.fillStyle = "#44ff88"; ctx.beginPath(); ctx.arc(158 * s, 17 * s, 4 * s, 0, 7); ctx.fill();
  for (const px of [-74, 74]) {
    ctx.fillStyle = "#2c2c34"; ctx.beginPath(); ctx.ellipse(px * s, 7 * s, 13 * s, 17 * s, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(245,240,225,.55)"; ctx.lineWidth = 3 * s;
    const ang = t * (14 + p.throttle * 42) + px;
    ctx.beginPath(); ctx.moveTo(px * s + Math.cos(ang) * 31 * s, 7 * s + Math.sin(ang) * 31 * s); ctx.lineTo(px * s - Math.cos(ang) * 31 * s, 7 * s - Math.sin(ang) * 31 * s); ctx.stroke();
  }
  ctx.restore();
}
