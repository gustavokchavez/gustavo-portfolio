export const clip = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  blend = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  t = clip(t);
  return t * t * (3 - 2 * t);
};
export const two = (x) => String(x).padStart(2, "0");

export const graphite = ["#4e86fa", "#ff6939", "#50c9a4", "#f0c24b"];
export const nearWhite = ["#3160ee", "#f05b2c", "#35ac90", "#e1af21"];

// Orientations are continuous while dragging. Wrap only to choose the shortest way home.
export const nearestTurn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export function dimensions(w, h, s) {
  const reveal = smooth(s.elapsed / 1.2);
  const pitch = 0.115 + (s.lift || 0) + 0.075 * (1 - reveal);
  const yaw = (s.spin || 0) - 0.065 * (1 - reveal);
  const roll = 0;
  const distance = 1700;
  const front = Math.cos(yaw) * Math.cos(pitch);
  const zoom =
    Math.min((w * 0.92) / 440, (h * 0.965) / 472) * (1 - 0.096 * (1 - reveal));
  const cx = w / 2,
    cy = h * (0.494 + 0.082 * (1 - reveal));
  const C = Math.cos(roll),
    S = Math.sin(roll),
    cyaw = Math.cos(yaw),
    syaw = Math.sin(yaw),
    cp = Math.cos(pitch),
    sp = Math.sin(pitch);
  const project = (x, y, z = 0) => {
    const u = (x - 220) * cyaw + z * syaw,
      t = -syaw * (x - 220) + z * cyaw,
      v = cp * (236 - y) + sp * t,
      q = cp * t - sp * (236 - y);
    const scale = (zoom * distance) / (distance - q);
    return [cx + (u * C + v * S) * scale, cy + (u * S - v * C) * scale];
  };
  return { w, h, cx, cy, zoom, distance, roll, pitch, yaw, front, project };
}
