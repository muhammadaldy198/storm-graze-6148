import { makeSky, frontState, damageParts, brokenCount } from "./fronts.js";
import { newPlane, stepPlane, judgeTouchdown } from "./flight.js";
import { goalDone } from "./missions.js";
import { drawWorld, drawPlane } from "./render.js";
import { drawHUD, drawTitle, drawEnd } from "./instruments.js";
import { input, bindInput, pollInput } from "./input.js";

const canvas = document.getElementById("game"), ctx = canvas.getContext("2d");
let W = 1280, H = 720;
function resize() { W = canvas.width = innerWidth; H = canvas.height = innerHeight; }
addEventListener("resize", resize); resize();

let sky, p, step, flags, mode, cockpit, msg, msgT, verdict, t0;
function reset() {
  sky = makeSky(); p = newPlane(); step = 0;
  flags = { grazed: 0, surged: 0, insideTime: 0 };
  mode = "title"; cockpit = false; msg = ""; msgT = 0; verdict = ""; t0 = performance.now() / 1000;
}
reset();
function say(s) { msg = s; msgT = 3.6; }
bindInput({
  Enter: () => { if (mode === "title") { mode = "fly"; say("Fronts ahead. Skim the bright band, never the dark."); } },
  KeyR: () => { reset(); mode = "fly"; },
  KeyC: () => { cockpit = !cockpit; },
  Space: () => {
    if (mode !== "fly" || !p.airborne || p.charge < 35) return;
    p.charge -= 35; flags.surged++;
    p.speed = Math.min(128, p.speed + 26); p.alt += 42;
    say("SURGE — stolen lift spent");
  },
});
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  const t = now / 1000 - t0;
  if (mode === "fly") {
    pollInput(p);
    const wasAir = p.airborne;
    stepPlane(p, input, dt, t);
    const fs = frontState(sky, p.x, p.z, t);
    p.graze = fs.graze; p.inside = fs.inside;
    if (p.airborne && fs.graze > 0.3) {
      flags.grazed += dt; p.charge = Math.min(100, p.charge + fs.graze * dt * 26);
      p.alt += fs.graze * dt * 17; p.speed = Math.min(128, p.speed + fs.graze * dt * 6);
    }
    if (p.airborne && fs.lift > 0.3) p.alt += fs.lift * dt * 13;
    if (p.airborne && fs.inside > 0) {
      flags.insideTime += dt;
      const broke = damageParts(sky, fs.inside, dt, t);
      p.broken = brokenCount(sky);
      p.hull = Math.max(0, p.hull - fs.inside * dt * 5);
      if (broke) say(`BROKEN: ${broke.name} — she flies different now`);
    }
    if (wasAir && p.landed && !p.crashed) {
      verdict = p.broken > 0 ? "LIMPED HOME" : judgeTouchdown(p);
      say(`${verdict} — ${p.broken}/9 parts broken, charge ${Math.round(p.charge)}%`);
      if (step >= 5) mode = "end";
    }
    if (p.crashed) { verdict = judgeTouchdown(p); mode = "end"; }
    if (step < 6 && goalDone(step, p, flags)) { step++; say(step < 6 ? "Goal done — find the next wall" : "Sortie complete. The fronts owe you altitude."); }
    if (msgT > 0) msgT -= dt; else msg = "";
  }
  drawWorld(ctx, W, H, p, t, cockpit, sky);
  drawPlane(ctx, W, H, p, t, cockpit);
  drawHUD(ctx, W, H, p, sky, step, msg);
  if (mode === "title") drawTitle(ctx, W, H);
  if (mode === "end") drawEnd(ctx, W, H, p, step, verdict || "DOWN");
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
window.__game = {
  state: () => ({ mode, alt: Math.round(p.alt), speed: Math.round(p.speed), step, airborne: p.airborne, crashed: p.crashed, charge: Math.round(p.charge), broken: p.broken }),
  stage(name) {
    mode = "fly"; cockpit = name === "cockpit";
    sky.parts.forEach((part, i) => { part.hp = [100, 42, 100, 100, 100, 0, 100, 68, 100][i]; });
    p.broken = 1; p.charge = 74; p.graze = 0.8;
    if (name === "cover") { Object.assign(p, { x: 700, z: -900, alt: 420, hdg: 0.55, speed: 88, throttle: 0.85, airborne: true, pitch: 0.06, roll: 0.3, fuel: 78, hull: 88 }); step = 2; say("Grazing the wall — lift stolen, rudder gone"); }
    if (name === "cockpit") { Object.assign(p, { x: 1500, z: -1400, alt: 730, hdg: 0.8, speed: 94, throttle: 0.9, airborne: true, pitch: 0.04, roll: -0.14, fuel: 70, hull: 86 }); step = 3; say("Thermal plus graze: 730 m and climbing"); }
    if (name === "flare") { Object.assign(p, { x: 2100, z: -1700, alt: 300, hdg: 0.95, speed: 76, throttle: 0.95, airborne: true, pitch: -0.04, roll: 0.42, fuel: 64, hull: 81, inside: 0.6 }); step = 4; say("Too deep — parts breaking, get out"); }
    if (name === "landing") { Object.assign(p, { x: 260, z: -420, alt: 140, hdg: 0.12, speed: 52, throttle: 0.3, airborne: true, pitch: -0.06, roll: 0.08, fuel: 56, hull: 84 }); step = 5; say("Limping home on eight parts"); }
    return this.state();
  },
};
