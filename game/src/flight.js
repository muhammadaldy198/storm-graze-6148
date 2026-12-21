import { CFG, clamp } from "./config.js";
import { terrainH, stormAt } from "./world.js";
export function newPlane() {
  return { x: 0, z: 520, alt: 30, hdg: 0, speed: 0, vs: 0, pitch: 0, roll: 0,
    throttle: 0, fuel: CFG.fuelMax, hull: CFG.hullMax, airborne: false, crashed: false,
    landed: false, stall: false, storm: 0, trim: 0, graze: 0, charge: 0, inside: 0, broken: 0 };
}
export function stepPlane(p, input, dt, t) {
  if (p.crashed) return;
  p.storm = stormAt(p.x, p.z, t);
  p.stall = p.airborne && p.speed < CFG.stallSpeed;
  const thrust = p.throttle * 48;
  const drag = 0.0038 * p.speed * p.speed + (p.stall ? 9 : 0);
  p.speed = clamp(p.speed + (thrust - drag - Math.sin(p.pitch) * 22) * dt, 0, CFG.maxSpeed);
  const targetPitch = input.pitch * 0.42 + p.trim * 0.12 + (p.stall ? -0.34 : 0);
  p.pitch += (targetPitch - p.pitch) * Math.min(1, dt * 2.6);
  const targetRoll = input.roll * 0.85 + Math.sin(t * 2.7) * p.storm * 0.2;
  p.roll += (targetRoll - p.roll) * Math.min(1, dt * 3.2);
  p.hdg += Math.sin(p.roll) * (p.speed / 46) * dt * 0.55;
  const lift = clamp((p.speed - CFG.stallSpeed * 0.72) / 30, 0, 1.25);
  p.vs = Math.sin(p.pitch) * p.speed * lift - (p.stall ? 13 : 0) + Math.sin(t * 3.1) * p.storm * 5;
  if (!p.airborne) {
    p.vs = 0;
    if (p.speed > CFG.stallSpeed + 6 && input.pitch > 0.15) { p.airborne = true; p.landed = false; }
  }
  p.alt += p.vs * dt;
  p.x = clamp(p.x + Math.sin(p.hdg) * p.speed * dt, -CFG.world / 2, CFG.world / 2);
  p.z = clamp(p.z - Math.cos(p.hdg) * p.speed * dt, -CFG.world / 2, CFG.world / 2);
  p.fuel = clamp(p.fuel - dt * (0.22 + p.throttle * 0.8), 0, CFG.fuelMax);
  if (p.fuel <= 0) p.throttle = 0;
  const ground = Math.max(terrainH(p.x, p.z), 0) + 4;
  if (p.alt <= ground) {
    p.alt = ground;
    if (p.airborne) {
      const hard = p.vs < -9 || Math.abs(p.roll) > 0.55 || p.speed > 72;
      if (hard || ground <= 5) { p.crashed = true; p.hull = Math.max(0, p.hull - 55); }
      else { p.airborne = false; p.landed = true; p.pitch = 0; p.roll *= 0.4; }
    }
  }
  if (p.hull <= 0) p.crashed = true;
}
export function judgeTouchdown(p) {
  if (p.crashed) return "THE FRONT TOOK HER";
  if (p.speed < 46 && Math.abs(p.roll) < 0.18) return "GREASED IT";
  if (p.speed < 60) return "FIRM ARRIVAL";
  return "HOT AND FAST";
}
