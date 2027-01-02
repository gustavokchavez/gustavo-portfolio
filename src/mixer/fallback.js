import { headings, mixer } from "../portfolio.js";
import {
  channelWidth,
  channelX,
  effects,
  fxWidth,
  fxX,
  graphite,
  nearWhite,
  smooth,
  clip,
  two,
  blend,
} from "./math.js";
import { drawDisplay, drawFXPanel, drawPadLabel } from "./display.js";
export function backup(c, w, h, dp, state, black, pose) {
  const accents = black ? graphite : nearWhite;
  const { elapsed, levels, engage, pressed } = state;
  const hot = state.control === "fx" ? -1 : state.hot;
  const count = levels.length;
  const model = mixer.name;
  const small = w <= 670,
    pi = Math.PI;
  const at = (start, dur) => smooth((elapsed - start) / dur);
  const finish = at(0.6, 1.04),
    pow = at(0.2, 0.5);
  const { zoom: scale, cx: centerX, cy: centerY, roll, pitch, yaw } = pose;
  const cs = Math.cos(roll),
    sn = Math.sin(roll),
    u = Math.cos(yaw),
    v = Math.sin(yaw),
    a = Math.cos(pitch),
    b = Math.sin(pitch);
  const A = scale * (cs * u - sn * b * v),
    B = scale * (sn * u + cs * b * v),
    C = -scale * sn * a,
    D = scale * cs * a;
  const E = scale * (cs * v + sn * b * u),
    F = scale * (sn * v - cs * b * u),
    det = A * D - B * C;
  // At grazing angles avoid the inverse of an almost edge-on face.
  if (Math.abs(det) < scale * scale * 0.16) {
    c.setTransform(dp, 0, 0, dp, 0, 0);
    c.clearRect(0, 0, w, h);
    const pts = [];
    for (const x of [0, 440])
      for (const y of [0, 472])
        for (const z of [-44, 0]) pts.push(pose.project(x, y, z));
    pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    function hull(points) {
      const line = [];
      for (const p of points) {
        while (line.length > 1) {
          const [a, b] = line.slice(-2);
          if ((b[0] - a[0]) * (p[1] - a[1]) > (p[0] - a[0]) * (b[1] - a[1]))
            break;
          line.pop();
        }
        line.push(p);
      }
      return line.slice(0, -1);
    }
    c.beginPath();
    for (const [x, y] of [...hull(pts), ...hull(pts.reverse())]) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = "#434650";
    c.fill();
    c.strokeStyle = "#777982";
    c.stroke();
    return pose.project;
  }
  const zx = (D * E - C * F) / det,
    zy = (A * F - B * E) / det;
  const fx = pose.panelWidth / 2,
    fy = 236,
    fz = 0;
  const X = centerX - A * fx - C * fy - E * fz,
    Y = centerY - B * fx - D * fy - F * fz;
  c.setTransform(dp, 0, 0, dp, 0, 0);
  c.clearRect(0, 0, w, h);
  c.transform(A, B, C, D, X, Y);
  function gradient(x, y, X, Y, ...stops) {
    const gr = c.createLinearGradient(x, y, X, Y);
    stops.forEach((p, i) => gr.addColorStop(i / (stops.length - 1), p));
    return gr;
  }
  function rect(x, y, width, height, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.roundRect(x, y, width, height, r);
    c.fill();
  }
  function dot(x, y, r, color) {
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, pi * 2);
    c.fill();
  }
  function stroke(x, y, X, Y, width, color) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(X, Y);
    c.stroke();
  }
  function ballShadow(x, y, rx, ry, alpha) {
    c.save();
    c.translate(x, y);
    c.scale(rx, ry);
    const s = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    s.addColorStop(0, "rgba(23,21,19," + alpha + ")");
    s.addColorStop(1, "rgba(23,21,19,0)");
    dot(0, 0, 1, s);
    c.restore();
  }
  function cast(x, y, sx, sy, r, blur, col) {
    c.save();
    c.shadowColor = col;
    c.shadowBlur = blur * dp * scale;
    c.shadowOffsetX = scale * dp * (blur * 0.45);
    c.shadowOffsetY = scale * dp * (blur * 0.66);
    rect(x, y, sx, sy, r, col);
    c.restore();
  }
  function textAt(
    s,
    x,
    y,
    sz,
    wt,
    col,
    align = "left",
    font = "Helvetica Neue,Arial,sans-serif",
    mw = 999,
  ) {
    c.font = wt + " " + sz + "px " + font;
    c.fillStyle = col;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillText(s, x, y, mw);
  }
  function layer(z) {
    c.save();
    c.translate(z * zx, z * zy);
  }
  function up() {
    c.restore();
  }
  const metal = black
    ? gradient(
        0,
        0,
        440,
        0,
        "#48494e",
        "#141417",
        "#25262b",
        "#2f3033",
        "#141518",
      )
    : gradient(
        0,
        0,
        440,
        0,
        "#aaa9a5",
        "#747775",
        "#a8aaa6",
        "#858784",
        "#6a6b67",
        "#939591",
      );
  const high = black
    ? gradient(0, 0, 440, 440, "#4a4c54", "#282a30", "#373941", "#24262e")
    : gradient(
        -10,
        0,
        409,
        449,
        "#f9f7f1",
        "#dbdcd7",
        "#e9e8e3",
        "#cdcecc",
        "#e5e4de",
      );
  const mono = "Menlo,Consolas,monospace";
  const base = 40 + 6 * (1 - finish);
  if (det < 0) {
    rect(0, 0, 440, 472, 24, metal);
    layer(-base);
    c.translate(440, 0);
    c.scale(-1, 1);
    rect(0, 0, 440, 472, 24, high);
    rect(12, 12, 416, 448, 17, "#1c1e23");
    for (const y of [65, 407])
      for (const x of [47, 393]) dot(x, y, 17, "#101013");
    for (const y of [80, 366])
      for (let i = 0; i < 15; i++) rect(118 + i * 14, y, 5, 32, 2, "#0b0b0e");
    rect(90, 158, 260, 156, 4, "#292a30");
    textAt(model, 112, 205, 38, 650, "#eee", "left");
    textAt(
      "Designed by Gustavo Chavez",
      112,
      260,
      11,
      500,
      "#ddd",
      "left",
      mono,
    );
    textAt(
      "Austin, Texas   /   Nº 0001",
      112,
      280,
      11,
      500,
      "#bbb",
      "left",
      mono,
    );
    accents
      .slice(0, count)
      .forEach((color, i) => rect(277 + i * 13, 189, 9, 22, 1, color));
    up();
    c.setTransform(dp, 0, 0, dp, 0, 0);
    return pose.project;
  }
  layer(-base);
  cast(3, 3, 438, 470, 28, 32, "rgba(27,26,20,.30)");
  cast(4, 3, 434, 466, 26, 8, "rgba(19,16,14,.48)");
  rect(3, 1, 435, 466, 29, "#181a1c");
  up();
  const steps = Math.ceil(base);
  for (let i = steps; i >= 0; i--) {
    const z = (-base * i) / steps;
    rect(
      z * zx,
      z * zy,
      440,
      472,
      27,
      i === 0 ? "#a4a6a6" : i === 1 ? "#e8e7e2" : metal,
    );
  }
  rect(1, 1, 438, 470, 26, black ? "#85868a" : "#fffffb");
  rect(2.2, 2.2, 435.6, 467.6, 25, high);
  for (let i = 6; i < 467; i += 2.5) stroke(21, i, 420, i, 0.4, "#423d3210");
  for (const sx of [17, 423])
    for (const sy of [17, 455]) {
      dot(sx, sy + 1, 4.8, "#faf9f4");
      dot(sx, sy, 4.7, "#797a76");
      dot(
        sx,
        sy,
        3.8,
        gradient(sx - 4, sy - 4, sx + 3, sy + 3, "#ecece6", "#969793"),
      );
      stroke(sx - 2.3, sy + 2.3, sx + 2.3, sy - 2.3, 1.15, "#5a5b57");
    }
  textAt(
    model,
    29,
    40,
    24,
    750,
    black ? "#eeece8" : "#151719",
    "left",
    "Arial,sans-serif",
    81,
  );
  textAt("MIX", 30, 64, 13, 650, black ? "#eeece8" : "#454744", "left", mono);
  for (let i = 0; i < 6; i++) dot(80 + i * 5.3, 64, 1.6, "#777873");
  rect(123, 20, 222, 60, 8, "#fffff9");
  rect(123, 18.5, 222, 60, 8, "#747671");
  rect(124, 20, 220, 58, 7, "#18191a");
  rect(
    128,
    24,
    212,
    50,
    5,
    gradient(129, 24, 320, 87, "#262a2b", "#111414", "#191b1c"),
  );
  c.save();
  c.globalAlpha = pow;
  c.translate(128, 24);
  drawDisplay(c, state);
  c.restore();
  for (let j = 0; j < 5; j++)
    for (let k = 0; k < 6; k++) {
      dot(363 + k * 8, 33 + j * 8 + 1, 2.35, "#fffdf5");
      dot(363 + k * 8, 33 + j * 8, 2.4, "#555754");
      dot(363 + k * 8, 32.8 + j * 8, 1.9, "#26282a");
    }
  function knob(x, y, r, z, phi, cap, main, lit, marker) {
    const offset = main ? 6 : 3;
    dot(x, y + 1, r + offset, "#fffff7");
    dot(
      x,
      y,
      r + offset,
      gradient(x - r, y - r, x + r, y + r, "#878985", "#deded9", "#868785"),
    );
    dot(x, y, r + offset - 1, "#27292a");
    dot(x, y, r + 0.3, "#090b0d");
    ballShadow(x + z * 0.44, y + z * 0.42, r * 1.57, r * 1.39, 0.62);
    if (main) {
      for (let k = 0; k < 17; k++) {
        const t = -pi * 0.8 + (pi * 1.6 * k) / 16,
          ox = Math.sin(t),
          oy = -Math.cos(t);
        stroke(
          x + ox * (r + 8),
          y + oy * (r + 8),
          x + ox * (r + (k % 4 ? 10 : 12)),
          y + oy * (r + (k % 4 ? 10 : 12)),
          k % 4 ? 0.9 : 1.7,
          "#525452",
        );
      }
    }
    const ox = x + z * zx,
      oy = y + z * zy;
    const side = gradient(
      ox - r,
      oy,
      ox + r,
      oy,
      "#0b0c0e",
      "#535557",
      "#292b2c",
      "#181a1b",
      "#0c0d0f",
      "#292b2b",
    );
    const count = Math.ceil(Math.hypot(ox - x, oy - y) * 1.7) + 2;
    for (let k = 0; k <= count; k++) {
      const t = k / count;
      dot(blend(x, ox, t), blend(y, oy, t), r, side);
    }
    for (let j = 0; j < 52; j++) {
      const a = (j * pi) / 26,
        dx = Math.cos(a),
        dy = Math.sin(a);
      if (dx * zx + dy * zy < 0)
        stroke(
          x + (r - 0.6) * dx,
          y + (r - 0.6) * dy,
          ox + (r - 0.6) * dx,
          oy + (r - 0.6) * dy,
          main ? 1.22 : 1,
          "#090b0ca8",
        );
    }
    dot(
      ox,
      oy,
      r,
      gradient(
        ox - r,
        oy - r,
        ox + r,
        oy + r,
        "#929493",
        "#353739",
        "#111214",
        "#090b0c",
      ),
    );
    dot(ox, oy, r - 1.2, "#121315");
    dot(ox, oy, r - 2, cap);
    dot(
      ox,
      oy,
      r - 2,
      gradient(
        ox - r,
        oy - r,
        ox + r,
        oy + r,
        "#ffffff61",
        "#ffffff04",
        "#00000022",
      ),
    );
    if (lit > 0) {
      dot(ox, oy, r - 2, "rgba(255,255,255," + lit * 0.15 + ")");
    }
    dot(
      ox,
      oy,
      r - 4,
      gradient(
        ox - r,
        oy - r,
        ox + r,
        oy + r,
        "#00000014",
        "#ffffff04",
        "#ffffff19",
      ),
    );
    c.save();
    c.translate(ox, oy);
    c.rotate(phi);
    rect(
      -1.9,
      -r + 3,
      3.8,
      main ? 13 : 10,
      1.8,
      marker ?? (main && cap === accents[3] ? "#161919" : "#fbfbf3"),
    );
    c.restore();
  }
  if (state.deck) {
    layer(-base);
    rect(420, 0, fxWidth + 20, 472, 14, metal);
    up();
    rect(414, 0, fxWidth + 26, 472, 16, high);
    c.save();
    c.translate(440, 0);
    c.beginPath();
    c.roundRect(0, 2, fxWidth - 3, 468, 10);
    c.clip();
    drawFXPanel(c);
    up();
    for (const y of [17, 455]) dot(440 + fxWidth - 14, y, 3.8, "#909197");
    effects.forEach(({ y }, i) =>
      knob(
        fxX,
        y,
        25,
        28,
        state.fx[i] * 2.44,
        "#484b52",
        false,
        state.control === "fx" && state.hot === i ? 1 : 0,
        "#ff935e",
      ),
    );
    rect(fxX - 49, 386, 98, 65, 7, "#15161b");
    layer(pressed === "resetFX" ? 2 : 10);
    rect(
      fxX - 46,
      389,
      92,
      59,
      6,
      gradient(0, 389, 0, 448, "#41434c", "#22242a"),
    );
    rect(fxX - 11, 396, 22, 3.7, 1.7, "#ff935e");
    drawPadLabel(c, fxX, 422, 83, "Reset FX");
    up();
  }
  for (let i = 0; i < count; i++) {
    const x = channelX(i, count),
      selected = state.status?.[i] || (state.control && hot === i),
      level = levels[i],
      lit = engage[i];
    const turnOn = at(0.42 + i * 0.138, 0.65);
    const off = 1 - turnOn;
    const ph = -2.35 + 4.7 * state.pan[i];
    knob(x, 131, 27, 30 + off * (i ? 23 : 0), ph, accents[i], true, lit);
    knob(
      x,
      202,
      19.7,
      22 + off * 12,
      -2.35 + 4.7 * state.tone[i],
      "#303234",
      false,
      lit,
    );
    textAt(
      two(i + 1),
      x - 34,
      224,
      10.5,
      600,
      black ? "#b0b1b8" : "#575956",
      "center",
      mono,
    );
    dot(x + 33, 224, 4.2, "#8c8d86");
    dot(
      x + 33,
      224,
      3.1,
      selected || hot === i || (off > 0.05 && pow > 0) ? accents[i] : "#dfdfdb",
    );
    stroke(x + 36, 240, x + 36, 371, 1, "#34363425");
    rect(x - 5, 240, 10, 135, 4, "#fffefa");
    rect(x - 5, 238, 10, 135, 4, "#868887");
    rect(x - 3.6, 239, 7.2, 133, 3.6, "#0d0f10");
    for (let n = 0; n <= 16; n++) {
      const y = 244 + n * 7.7;
      stroke(
        x - 13,
        y,
        x - (n % 4 === 0 ? 28 : 21),
        y,
        n % 4 === 0 ? 1.6 : 1,
        black ? "#b2b3bb" : "#505353",
      );
    }
    const meter = state.meters[i];
    for (let n = 0; n < 16; n++) {
      const y = 365 - n * 7.9,
        on = n / 16 < meter;
      rect(x + 23, y, 7, 4.35, 1, "#6c6f6a");
      rect(
        x + 23.65,
        y + 0.55,
        5.7,
        3.18,
        0.65,
        on ? (n > 13 ? "#ff7d36" : n > 10 ? "#ffe185" : "#bfff9a") : "#a3a69e",
      );
    }
    const v = 365 - 118 * level,
      z = 12 + (1 - turnOn) * 10;
    cast(x - 24, v - 11, 48, 23, 4, 7, "rgba(10,10,9,.4)");
    for (let k = 0; k < z; k += 1.2)
      rect(x - 25 + k * zx, v - 13 + k * zy, 50, 26, 4, "#141617");
    layer(z);
    rect(
      x - 25,
      v - 13,
      50,
      26,
      4,
      gradient(x - 26, v - 12, x + 13, v + 13, "#525456", "#2f3032", "#202124"),
    );
    rect(
      x - 24,
      v - 12,
      48,
      24,
      3,
      gradient(
        x,
        v - 12,
        x,
        v + 12,
        "#6c6c6e",
        "#333538",
        "#15171a",
        "#393b3e",
        "#242528",
      ),
    );
    rect(x - 24, v - 1.5, 48, 3, 1, selected ? accents[i] : "#f4f2e5");
    for (const p of [-8, -5, 5, 8])
      stroke(x - 20, v + p, x + 20, v + p, 1, "#15161780");
    up();
  }
  const span = channelWidth(count);
  for (let i = 0; i < count; i++) {
    const x = channelX(i, count),
      w = span - 13,
      lit = state.control ? 0 : engage[i],
      active = state.deck && state.status?.[i];
    rect(x - w / 2 - 3, 386, w + 6, 65, 7, "#15161b");
    const z = pressed === i ? 2 : 10 + lit * 2;
    layer(z);
    rect(x - w / 2, 389, w, 59, 6, black || active ? "#686a70" : "#999");
    rect(
      x - w / 2 + 0.8,
      390,
      w - 1.6,
      57.6,
      5,
      gradient(x, 390, x, 448, active ? "#505462" : "#373940", "#22242a"),
    );
    rect(x - 11, 396, 22, 3.7, 1.7, accents[i]);
    const label = state.deck
      ? (active ? "Ⅱ  " : "▶  ") + two(i + 1)
      : headings[i];
    drawPadLabel(c, x, 422, w - 12, label, state.deck ? undefined : accents[i]);
    up();
  }
  c.setTransform(dp, 0, 0, dp, 0, 0);
  return (x, y, z = 0) => [
    X + A * x + C * y + E * z,
    Y + B * x + D * y + F * z,
  ];
}
