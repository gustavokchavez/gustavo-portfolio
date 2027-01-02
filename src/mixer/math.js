export const clip = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  blend = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  t = clip(t);
  return t * t * (3 - 2 * t);
};
export const two = (x) => String(x).padStart(2, "0");

// Draw the controls and place their hit areas in the same 440-unit panel.
export const channelWidth = (count) => 414 / count;
export const channelX = (i, count) => 13 + (i + 0.5) * channelWidth(count);
// The playable case adds a master-effects strip beside the four channels.
export const fxWidth = 114;
export const fxX = 440 + fxWidth / 2;
export const effects = [
  { name: "Echo", y: 106 },
  { name: "Room", y: 216 },
  { name: "Drive", y: 326 },
];

export const graphite = ["#4e86fa", "#ff6939", "#49c982", "#f0c24b"];
export const nearWhite = ["#3160ee", "#f05b2c", "#35ac90", "#e1af21"];

// Orientations are continuous while dragging. Wrap only to choose the shortest way home.
export const nearestTurn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// Estimate release velocity over the last 80 ms, including any pause at the end.
// Keep one sample before the window for slow or irregular pointer events.
const sampleWindow = 80;
export function sampleRotation(samples, { spin, lift }, time) {
  samples.push({ spin, lift, time });
  while (samples.length > 2 && samples[1].time <= time - sampleWindow)
    samples.shift();
}

const decayTime = 0.42; // seconds
export function releaseRotation(samples, start) {
  if (samples.length < 2) return null;
  const [first, second] = samples;
  const last = samples.at(-1);
  const from = Math.max(first.time, last.time - sampleWindow);
  const fraction = (from - first.time) / Math.max(1, second.time - first.time);
  const dx = last.spin - blend(first.spin, second.spin, fraction);
  const dy = last.lift - blend(first.lift, second.lift, fraction);
  const distance = Math.hypot(dx, dy);
  if (distance < 0.06) return null;
  const speed = (distance * 1000) / Math.max(12, last.time - from);
  // Ease into a throw above normal positioning speed and cap fast swipes.
  const impulse = Math.min(speed, 24) * smooth((speed - 2.2) / 3);
  if (impulse <= 0.2) return null;
  return {
    start,
    spin: last.spin,
    lift: last.lift,
    yawRate: (dx * impulse) / distance,
    pitchRate: (dy * impulse) / distance,
    duration: decayTime * Math.log(impulse / 0.2),
  };
}

// Integrate exponential drag from release time. A dropped frame or a 120 Hz
// display changes the number of samples, never the distance of the throw.
export function rotationAt(throwState, time) {
  const { start, spin, lift, yawRate, pitchRate, duration } = throwState;
  const seconds = clip((time - start) / 1000, 0, duration);
  const travel = -decayTime * Math.expm1(-seconds / decayTime);
  return {
    spin: spin + yawRate * travel,
    lift: lift + pitchRate * travel,
    done: seconds >= duration,
  };
}

export function dimensions(w, h, s) {
  const reveal = smooth(s.elapsed / 1.2);
  const pitch = 0.115 + (s.lift || 0) + 0.075 * (1 - reveal);
  const yaw = (s.spin || 0) - 0.065 * (1 - reveal);
  const panelWidth = s.deck ? 440 + fxWidth : 440;
  const roll = 0;
  const distance = 1700;
  const front = Math.cos(yaw) * Math.cos(pitch);
  const zoom =
    Math.min((w * (s.deck ? 0.95 : 0.92)) / panelWidth, (h * 0.965) / 472) *
    (1 - 0.096 * (1 - reveal));
  const cx = w / 2,
    cy = h * (0.494 + 0.082 * (1 - reveal));
  const C = Math.cos(roll),
    S = Math.sin(roll),
    cyaw = Math.cos(yaw),
    syaw = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const project = (x, y, z = 0) => {
    const u = (x - panelWidth / 2) * cyaw + z * syaw,
      t = -syaw * (x - panelWidth / 2) + z * cyaw,
      v = cp * (236 - y) + sp * t,
      q = cp * t - sp * (236 - y);
    const scale = (zoom * distance) / (distance - q);
    return [cx + (u * C + v * S) * scale, cy + (u * S - v * C) * scale];
  };
  return {
    w,
    h,
    cx,
    cy,
    zoom,
    panelWidth,
    distance,
    roll,
    pitch,
    yaw,
    front,
    project,
  };
}
