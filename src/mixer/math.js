export const clip = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
  blend = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => {
  t = clip(t);
  return t * t * (3 - 2 * t);
};
export const two = (x) => String(x).padStart(2, "0");

export const graphite = ["#4e86fa", "#ff6939", "#50c9a4", "#f0c24b"];
export const nearWhite = ["#3160ee", "#f05b2c", "#35ac90", "#e1af21"];
export function dimensions(w, h, s) {
  const small = w <= 680,
    ease = (t) => {
      t = clip(t);
      return t * t * (3 - 2 * t);
    };
  const m = s.mix,
    reveal = ease(s.elapsed / 1.72),
    settle = ease((s.elapsed - 0.44) / 1.5);
  const resting = small
    ? Math.min((w * 0.882) / 506, (h - 170) / 535)
    : Math.min((w * 0.78) / 545, (h * 0.751) / 528);
  const reading = small
    ? Math.min((w * 0.94) / 510, (h - 376) / 516)
    : Math.min((w * 0.525) / 520, (h * 0.76) / 500);
  const zoom =
    blend(resting, reading, m) *
    (1 + (1 - reveal) * 0.54 + s.beat * 0.028) *
    (1 - 0.095 * Math.abs(s.spin || 0) - 0.09 * Math.abs(s.lift || 0));
  const cx = w * (0.5 + (small ? 0 : 0.209 * m)),
    cy =
      blend(h * 0.5, small ? (h + 284) * 0.5 : h * 0.49, m) +
      h * 0.45 * (1 - reveal);
  const smallGain = small ? 0.66 : 1;
  const pitch =
    1.35 * (1 - reveal) +
    reveal *
      (0.54 +
        smallGain * s.py * 0.14 -
        0.24 * m +
        0.055 * s.beat +
        (s.lift || 0) * 0.41);
  const yaw = blend(
    0.75,
    (-0.25 + s.px * 0.205) * (1 - 0.44 * m) * smallGain + (s.spin || 0) * 0.79,
    reveal,
  );
  const roll = blend(
    0.29,
    (-0.082 + s.px * 0.056 + 0.126 * m) * smallGain,
    settle,
  );
  const distance = blend(911, 1230, settle);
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
  return { w, h, cx, cy, zoom, distance, roll, pitch, yaw, project };
}
