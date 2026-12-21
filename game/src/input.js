export const input = { pitch: 0, roll: 0, keys: new Set() };
export function bindInput(handlers) {
  addEventListener("keydown", e => {
    if (["Space","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.code)) e.preventDefault();
    input.keys.add(e.code);
    if (handlers[e.code]) handlers[e.code](e);
  });
  addEventListener("keyup", e => input.keys.delete(e.code));
  addEventListener("mousemove", e => {
    input.roll = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.5) * 2.2));
    input.pitch = Math.max(-1, Math.min(1, (0.5 - e.clientY / innerHeight) * 2.0));
  });
}
export function pollInput(p) {
  const k = input.keys;
  if (k.has("ShiftLeft") || k.has("ShiftRight")) p.throttle = Math.min(1, p.throttle + 0.012);
  if (k.has("ControlLeft") || k.has("ControlRight")) p.throttle = Math.max(0, p.throttle - 0.014);
  if (k.has("ArrowUp") || k.has("KeyW")) input.pitch = Math.min(1, input.pitch + 0.04);
  if (k.has("ArrowDown") || k.has("KeyS")) input.pitch = Math.max(-1, input.pitch - 0.04);
  if (k.has("ArrowLeft") || k.has("KeyA")) input.roll = Math.max(-1, input.roll - 0.05);
  if (k.has("ArrowRight") || k.has("KeyD")) input.roll = Math.min(1, input.roll + 0.05);
  if (k.has("KeyT")) p.trim = Math.min(1, p.trim + 0.01);
  if (k.has("KeyG")) p.trim = Math.max(-1, p.trim - 0.01);
}
