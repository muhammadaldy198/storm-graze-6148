import { nearestField } from "./world.js";
// Six-goal storm sortie; the wall is both engine and enemy.
export const GOALS = [
  { text: "Take off toward the nearest storm front", hint: "Shift throttle, ease back past 45 m/s" },
  { text: "Graze a front wall — skim, don't enter", hint: "The bright band at the wall's edge steals lift" },
  { text: "Charge the graze meter to full (Space = surge)", hint: "Sparks mean you're stealing; silence means you're safe and slow" },
  { text: "Ride a thermal above 700 m", hint: "14 thermals; the front's lift plus rising air" },
  { text: "Survive inside a wall with parts intact", hint: "9 parts break one by one — watch the hologram" },
  { text: "Limp home to Port Sable under 55 m/s", hint: "Broken parts change how she flies; land her anyway" },
];
export function goalDone(step, p, flags) {
  switch (step) {
    case 0: return p.airborne && p.alt > 90;
    case 1: return flags.grazed > 2.5;
    case 2: return flags.surged > 0;
    case 3: return p.alt > 700;
    case 4: return flags.insideTime > 3 && p.broken <= 2;
    case 5: return p.landed && nearestField(p.x, p.z).idx === 0 && p.speed < 55;
    default: return false;
  }
}
export function score(p, step) {
  return Math.round(p.charge * 30 + step * 900 + p.hull * 6 + p.fuel * 4 - p.broken * 260);
}
