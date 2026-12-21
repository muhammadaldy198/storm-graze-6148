import { CFG, clamp } from "./config.js";
import { GOALS, score } from "./missions.js";
function panel(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(10,16,26,.8)"; ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(160,220,255,.4)"; ctx.lineWidth = 1; ctx.stroke();
}
function bar(ctx, x, y, w, frac, col, label) {
  ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.fillRect(x, y, w, 8);
  ctx.fillStyle = col; ctx.fillRect(x, y, w * clamp(frac, 0, 1), 8);
  ctx.fillStyle = "#e8e2d2"; ctx.font = "600 10px system-ui"; ctx.textAlign = "left"; ctx.fillText(label, x, y - 3);
}
export function drawHUD(ctx, W, H, p, sky, step, msg) {
  panel(ctx, W / 2 - 190, 14, 380, 34);
  ctx.fillStyle = "#cfeaff"; ctx.font = "700 15px system-ui"; ctx.textAlign = "center";
  const hdgDeg = ((p.hdg * 180 / Math.PI) % 360 + 360) % 360;
  for (let d = -60; d <= 60; d += 15) {
    const v = ((Math.round(hdgDeg / 15) * 15 + d) % 360 + 360) % 360;
    ctx.fillText(v === 0 ? "N" : v === 90 ? "E" : v === 180 ? "S" : v === 270 ? "W" : String(Math.round(v / 10)), W / 2 + d * 2.6, 37);
  }
  ctx.fillStyle = "#8fd8ff"; ctx.beginPath(); ctx.moveTo(W / 2 - 6, 14); ctx.lineTo(W / 2 + 6, 14); ctx.lineTo(W / 2, 24); ctx.fill();
  panel(ctx, 16, 14, 232, 118);
  ctx.textAlign = "left"; ctx.fillStyle = "#8fd8ff"; ctx.font = "800 19px system-ui";
  ctx.fillText(CFG.title, 30, 42);
  ctx.fillStyle = "#cfd8e2"; ctx.font = "600 10px system-ui"; ctx.fillText("skim storm walls to steal their lift", 30, 58);
  ctx.font = "700 16px ui-monospace,monospace"; ctx.fillStyle = "#fff";
  ctx.fillText(`ALT ${Math.round(p.alt)} m`, 30, 84);
  ctx.fillText(`SPD ${Math.round(p.speed)} m/s`, 30, 106);
  ctx.fillText(`HDG ${String(Math.round(hdgDeg)).padStart(3, "0")}°`, 30, 128);
  // damage hologram panel: 9 parts, amber damaged, red broken
  panel(ctx, W - 252, 14, 236, 210);
  ctx.fillStyle = "#8fd8ff"; ctx.font = "800 13px system-ui"; ctx.textAlign = "left";
  ctx.fillText("DAMAGE HOLOGRAM", W - 236, 36);
  ctx.fillStyle = "#cfd8e2"; ctx.font = "600 11px system-ui";
  ctx.fillText("36 fronts · 9 parts · 14 thermals", W - 236, 53);
  // plane outline
  const cx = W - 134, cy = 104;
  ctx.strokeStyle = "rgba(160,220,255,.7)"; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(cx, cy, 16, 38, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 74, cy + 8); ctx.lineTo(cx + 74, cy + 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(cx - 30, cy + 36); ctx.lineTo(cx + 30, cy + 36); ctx.stroke();
  const spots = [[-58, 8], [58, 8], [0, 36], [0, -30], [0, -44], [14, 36], [-12, 22], [10, -8], [-10, 2]];
  sky.parts.forEach((part, i) => {
    const [dx, dy] = spots[i];
    ctx.fillStyle = part.hp <= 0 ? "#ff4444" : part.hp < 55 ? "#ffb84d" : "#6fe89a";
    ctx.beginPath(); ctx.arc(cx + dx, cy + dy, part.hp <= 0 ? 6 : 5, 0, 7); ctx.fill();
  });
  ctx.font = "700 12px system-ui";
  const worst = sky.parts.reduce((a, b) => (b.hp < a.hp ? b : a));
  ctx.fillStyle = worst.hp <= 0 ? "#ff7a5c" : "#cfd8e2";
  ctx.fillText(worst.hp <= 0 ? `BROKEN: ${worst.name} — limp home` : `Weakest: ${worst.name} ${Math.round(worst.hp)}%`, W - 236, 168);
  bar(ctx, W - 236, 192, 204, p.charge / 100, "#8fd8ff", `GRAZE CHARGE ${Math.round(p.charge)}%${p.graze > 0.25 ? " — STEALING LIFT" : ""}`);
  panel(ctx, 16, H - 128, 360, 112);
  ctx.fillStyle = "#8fd8ff"; ctx.font = "800 12px system-ui"; ctx.textAlign = "left";
  ctx.fillText(`STORM SORTIE ${Math.min(step + 1, 6)}/6 · SCORE ${score(p, step)}`, 30, H - 104);
  ctx.fillStyle = "#fff"; ctx.font = "700 15px system-ui";
  ctx.fillText(step < 6 ? GOALS[step].text : "Front grazed, coast crossed — fly free", 30, H - 80);
  ctx.fillStyle = "#aeb9c6"; ctx.font = "600 12px system-ui";
  ctx.fillText(step < 6 ? GOALS[step].hint : "Every wall you skim is free altitude", 30, H - 60);
  ctx.fillText("Shift/Ctrl throttle · mouse steer · Space surge · C camera", 30, H - 40);
  panel(ctx, W - 252, H - 128, 236, 112);
  bar(ctx, W - 236, H - 92, 204, p.fuel / 100, "#6fc3e8", `FUEL ${Math.round(p.fuel)}`);
  bar(ctx, W - 236, H - 64, 204, p.hull / 100, p.hull > 45 ? "#6fe89a" : "#ff7a5c", `HULL ${Math.round(p.hull)}`);
  bar(ctx, W - 236, H - 36, 204, p.throttle, "#ffd76a", `THROTTLE ${Math.round(p.throttle * 100)}%`);
  ctx.textAlign = "center";
  if (p.stall) { ctx.fillStyle = "#ff5544"; ctx.font = "900 30px system-ui"; ctx.fillText("STALL — NOSE DOWN", W / 2, 92); }
  else if (p.inside > 0.3) { ctx.fillStyle = "#ff7a5c"; ctx.font = "900 26px system-ui"; ctx.fillText("INSIDE THE WALL — PARTS BREAKING", W / 2, 92); }
  else if (p.graze > 0.45) { ctx.fillStyle = "#8fd8ff"; ctx.font = "900 26px system-ui"; ctx.fillText("GRAZING — STEALING LIFT", W / 2, 92); }
  if (msg) { ctx.font = "700 16px system-ui"; const w = ctx.measureText(msg).width + 70; ctx.fillStyle = "rgba(10,16,26,.85)"; ctx.beginPath(); ctx.roundRect(W / 2 - w / 2, H - 168, w, 34, 8); ctx.fill(); ctx.fillStyle = "#cfeaff"; ctx.fillText(msg, W / 2, H - 146); }
}
export function drawTitle(ctx, W, H) {
  ctx.fillStyle = "rgba(6,10,20,.45)"; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center";
  ctx.fillStyle = "#8fd8ff"; ctx.font = "900 72px system-ui"; ctx.fillText("GRAZE THE FRONT", W / 2, H * 0.3);
  ctx.fillStyle = "#fff"; ctx.font = "700 23px system-ui"; ctx.fillText("skim storm walls to steal their lift — enter, and parts break", W / 2, H * 0.3 + 42);
  ctx.font = "600 17px system-ui"; ctx.fillStyle = "#d8e2ee";
  ctx.fillText("36 storm fronts · 9 breakable parts · 14 thermals · 6-goal sortie", W / 2, H * 0.3 + 78);
  ctx.fillText("The bright band at a wall's edge is free altitude. The dark inside eats your plane.", W / 2, H * 0.3 + 108);
  ctx.fillText("Shift throttle · mouse steer · Space spends graze charge on a surge", W / 2, H * 0.3 + 140);
  ctx.fillStyle = "#6fe89a"; ctx.font = "800 22px system-ui"; ctx.fillText("PRESS ENTER TO FLY", W / 2, H * 0.3 + 190);
}
export function drawEnd(ctx, W, H, p, step, verdict) {
  ctx.fillStyle = "rgba(6,10,20,.55)"; ctx.fillRect(0, 0, W, H);
  ctx.textAlign = "center"; ctx.fillStyle = "#8fd8ff"; ctx.font = "900 52px system-ui";
  ctx.fillText(verdict, W / 2, H * 0.36);
  ctx.fillStyle = "#fff"; ctx.font = "700 20px system-ui";
  ctx.fillText(`Score ${score(p, step)} · charge ${Math.round(p.charge)}% · parts broken ${p.broken}/9`, W / 2, H * 0.36 + 46);
  ctx.fillStyle = "#6fe89a"; ctx.font = "800 20px system-ui"; ctx.fillText("PRESS R TO FLY AGAIN", W / 2, H * 0.36 + 96);
}
