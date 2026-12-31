import { graphite, clip, blend, dimensions } from "./math.js";
import { headings } from "../portfolio.js";
import { valueText } from "./audio.js";
import { names } from "./display.js";

export const controls = [
  { kind: "pan", start: 74, end: 156, z: 37 },
  { kind: "tone", start: 156, end: 228, z: 25 },
  { kind: "levels", start: 228, end: 381, z: 13 },
  { kind: "pad", start: 381, end: 459, z: 15 },
];

export function settingFromDrag({ kind, initial, scale }, dx, dy) {
  if (kind === "levels") return clip(initial - dy / scale);
  const travel = Math.abs(dx) > Math.abs(dy) ? dx : -dy;
  return clip(initial + travel / scale);
}

// One animation clock for WebGL and the low-power 2D renderer.
// Only the pads send navigation events. Mixer controls feed the audio bus.
export function mountScene(root, audio, { onBank, onReady, onReadout }) {
  const canvasHost = root.querySelector(".stage"),
    surface = root.querySelector(".channels");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let canvas,
    engine,
    fallback,
    ctx,
    project,
    frame = 0,
    start = null,
    prior = 0,
    width = 0,
    height = 0,
    ratio = 1;
  let mounted = true,
    ready = false,
    visible = true,
    drag = null,
    orbit = null,
    px = 0,
    py = 0,
    dirty = true,
    resetFocus;
  const buttons = [],
    cleanups = [];
  const scene = {
    elapsed: 0,
    bank: -1,
    mix: 0,
    px: 0,
    py: 0,
    hot: -1,
    levels: [0, 0, 0, 0],
    engage: [0, 0, 0, 0],
    beat: 0,
    pressed: -1,
    reduce: reduced.matches,
    spin: 0,
    lift: 0,
    control: null,
    pan: audio.values.pan,
    tone: audio.values.tone,
    meters: audio.meters,
  };
  function listen(el, type, callback) {
    el.addEventListener(type, callback);
    cleanups.push(() => el.removeEventListener(type, callback));
  }
  function resetCanvas() {
    canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvasHost.replaceChildren(canvas);
  }
  async function backup() {
    const { backup } = await import("./fallback.js");
    if (!mounted) return;
    engine?.dispose();
    engine = null;
    resetCanvas();
    ctx = canvas.getContext("2d");
    fallback = backup;
    root.dataset.renderer = "canvas";
    resize();
  }
  async function prepare() {
    resetCanvas();
    try {
      const { hardware } = await import("./hardware.js");
      if (!mounted) return;
      engine = hardware(canvas, true);
      if (engine) {
        root.dataset.renderer = "webgl";
        listen(canvas, "webglcontextlost", (e) => {
          e.preventDefault();
          backup();
        });
      }
    } catch (e) {
      console.warn("Using lightweight mixer renderer.", e);
    }
    if (!engine) await backup();
    resize();
  }
  function resize() {
    const box = root.getBoundingClientRect();
    if (!box.width || !box.height) return;
    width = box.width;
    height = box.height;
    ratio = Math.min(window.devicePixelRatio || 1, 2, 1800 / width);
    if (ctx) {
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
    }
    wake();
  }
  function wake() {
    dirty = true;
    if (
      !frame &&
      visible &&
      mounted &&
      !document.hidden &&
      (engine || fallback)
    )
      frame = requestAnimationFrame(draw);
  }
  function align() {
    for (const { el, start, end, z, i } of buttons) {
      const x = 12 + 104 * i;
      const corners = [
        [x, start],
        [x + 104, start],
        [x + 104, end],
        [x, end],
      ].map(([u, v]) => project(u, v, z));
      const xx = corners.map((pt) => pt[0]),
        yy = corners.map((pt) => pt[1]);
      const left = Math.min(...xx),
        top = Math.min(...yy);
      Object.assign(el.style, {
        left: left + "px",
        top: top + "px",
        width: Math.max(...xx) - left + "px",
        height: Math.max(...yy) - top + "px",
        clipPath:
          "polygon(" +
          corners
            .map(([a, b]) => a - left + "px " + (b - top) + "px")
            .join(",") +
          ")",
      });
    }
  }
  function draw(time) {
    frame = 0;
    if (!mounted || !visible || !width || !height) return;
    if (start === null) start = time;
    const s = scene,
      dt = clip((time - prior) * 0.001, 0.001, 0.08);
    const speed = (seconds) => (s.reduce ? 1 : 1 - Math.exp(-dt / seconds));
    const approach = (x, y, secs) =>
      Math.abs(x - y) < 0.001 ? y : blend(x, y, speed(secs));
    s.playing = audio.status.some(Boolean) || !!audio.test;
    const moving =
      dirty ||
      s.elapsed < 2.4 ||
      drag ||
      orbit ||
      s.beat > 0.001 ||
      Math.abs(s.spin) + Math.abs(s.lift) > 0.002 ||
      s.px !== px ||
      s.py !== py ||
      s.mix !== Number(s.bank >= 0) ||
      s.engage.some((v, i) => v !== Number(i === s.hot || i === s.bank)) ||
      s.levels.some((v, i) => v !== audio.values.levels[i]);
    if (!moving && dt < 0.033) {
      wakeIdle();
      return;
    }
    dirty = false;
    prior = time;
    s.elapsed = s.reduce ? 4 : (time - start) / 1000;
    if (!ready && s.elapsed >= 1.76) {
      ready = true;
      surface.hidden = false;
      onReady(true);
    }
    if (!orbit) {
      s.spin = approach(s.spin, 0, 0.24);
      s.lift = approach(s.lift, 0, 0.24);
    }
    s.px = approach(s.px, px, 0.17);
    s.py = approach(s.py, py, 0.17);
    s.mix = approach(s.mix, Number(s.bank !== -1), 0.17);
    s.beat = approach(s.beat, 0, 0.15);
    for (let i = 0; i < 4; i++) {
      const k = clip((s.elapsed - 0.43 - 0.105 * i) / 0.88);
      s.engage[i] = approach(
        s.engage[i],
        Number(i === s.bank || i === s.hot),
        0.085,
      );
      const target = audio.values.levels[i];
      s.levels[i] = ready
        ? approach(s.levels[i], target, 0.026)
        : clip(target * (1 - Math.exp(-5 * k) * Math.cos(6.5 * k)));
    }
    audio.measure();
    const pose = dimensions(width, height, s);
    project = pose.project;
    if (engine) engine.draw(pose, s, ratio);
    else if (fallback)
      project = fallback(ctx, width, height, ratio, s, true, pose);
    if (ready && moving) align();
    if (moving || s.playing || s.meters.some((v) => v > 0.003)) wakeIdle();
  }
  function wakeIdle() {
    if (visible && !document.hidden && !frame)
      frame = requestAnimationFrame(draw);
  }
  function feedback(kind, i) {
    clearTimeout(resetFocus);
    scene.hot = i;
    scene.control = kind === "pad" ? null : kind;
    onReadout(
      scene.control
        ? twoDigit(i) +
            " · " +
            names[kind] +
            "  " +
            valueText(kind, audio.values[kind][i])
        : "",
    );
    wake();
  }
  function twoDigit(i) {
    return "0" + (i + 1);
  }
  function release() {
    if (drag) return;
    clearTimeout(resetFocus);
    resetFocus = setTimeout(() => {
      scene.hot = -1;
      scene.control = null;
      onReadout("");
      wake();
    }, 420);
  }
  function refresh(el, i, kind) {
    el.value = Math.round(audio.values[kind][i] * 1000);
    el.setAttribute("aria-valuetext", valueText(kind, audio.values[kind][i]));
  }
  function buildControl(i, c) {
    const { kind } = c,
      pad = kind === "pad";
    const el = document.createElement(pad ? "button" : "input");
    el.className = "key " + kind;
    el.setAttribute("aria-label", headings[i] + (pad ? "" : " " + names[kind]));
    if (pad) {
      el.type = "button";
      listen(el, "click", () => onBank(i));
      listen(el, "pointerdown", (e) => {
        scene.pressed = i;
        el.setPointerCapture(e.pointerId);
        wake();
      });
      listen(el, "lostpointercapture", () => {
        scene.pressed = -1;
        wake();
      });
    } else {
      el.type = "range";
      el.min = "0";
      el.max = "1000";
      el.step = "10";
      refresh(el, i, kind);
      const set = (value) => {
        audio.set(kind, i, Math.round(value * 100) / 100);
        refresh(el, i, kind);
        feedback(kind, i);
      };
      listen(el, "input", () => set(+el.value / 1000));
      listen(el, "pointerdown", (e) => {
        if (!e.isPrimary || e.button !== 0 || !project) return;
        e.preventDefault();
        el.focus({ preventScroll: true });
        el.setPointerCapture(e.pointerId);
        const x = 64 + i * 104,
          low = project(x, 365, 15),
          high = project(x, 244, 15);
        const scale = Math.max(38, low[1] - high[1]);
        const initial = audio.values[kind][i];
        drag = {
          kind,
          x: e.clientX,
          y: e.clientY,
          scale,
          initial,
          pointer: e.pointerId,
        };
        feedback(kind, i);
      });
      listen(el, "pointermove", (e) => {
        if (!drag || drag.pointer !== e.pointerId) return;
        set(settingFromDrag(drag, e.clientX - drag.x, e.clientY - drag.y));
      });
      listen(el, "lostpointercapture", () => {
        drag = null;
        release();
        wake();
      });
      listen(el, "dblclick", () => set({ pan: 0.5, levels: 1, tone: 1 }[kind]));
    }
    listen(el, "pointerenter", () => feedback(kind, i));
    listen(el, "focus", () => feedback(kind, i));
    listen(el, "pointerleave", release);
    listen(el, "blur", release);
    surface.append(el);
    buttons.push({ el, i, ...c });
  }
  for (const kind of ["pad", "levels", "pan", "tone"]) {
    for (let i = 0; i < 4; i++)
      buildControl(
        i,
        controls.find((c) => c.kind === kind),
      );
  }
  listen(canvasHost, "pointerdown", (e) => {
    if (!ready || e.button !== 0 || scene.bank >= 0) return;
    orbit = {
      x: e.clientX,
      y: e.clientY,
      id: e.pointerId,
      spin: scene.spin,
      lift: scene.lift,
    };
    canvasHost.setPointerCapture(e.pointerId);
    wake();
  });
  listen(canvasHost, "lostpointercapture", () => {
    orbit = null;
    wake();
  });
  listen(root, "pointermove", (e) => {
    if (orbit && e.pointerId === orbit.id) {
      scene.spin = clip(
        orbit.spin + (e.clientX - orbit.x) / Math.min(width * 0.39, 273),
        -1,
        1,
      );
      scene.lift = clip(
        orbit.lift + (orbit.y - e.clientY) / Math.min(height * 0.33, 220),
        -1,
        1,
      );
    } else if (!drag && !scene.reduce && e.pointerType !== "touch") {
      const box = root.getBoundingClientRect();
      px = clip((2 * (e.clientX - box.left)) / width - 1, -1, 1);
      py = clip((2 * (e.clientY - box.top)) / height - 1, -1, 1);
    }
    wake();
  });
  listen(root, "pointerleave", () => {
    px = 0;
    py = 0;
    wake();
  });
  listen(reduced, "change", () => {
    scene.reduce = reduced.matches;
    px = 0;
    py = 0;
    wake();
  });
  listen(document, "visibilitychange", wake);
  const size = new ResizeObserver(resize);
  size.observe(root);
  const observer = new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    if (visible) wake();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
    }
  });
  observer.observe(root);
  prepare();
  return {
    wake,
    setBank(i) {
      scene.bank = i;
      scene.beat = 0.7;
      for (const b of buttons)
        if (b.kind === "pad")
          b.el.setAttribute("aria-pressed", String(i === b.i));
      wake();
    },
    replay() {
      if (ready) {
        start = null;
        ready = false;
        surface.hidden = true;
        onReady(false);
      } else start = performance.now() - 4000;
      wake();
    },
    dispose() {
      mounted = false;
      clearTimeout(resetFocus);
      cancelAnimationFrame(frame);
      cleanups.forEach((f) => f());
      observer.disconnect();
      size.disconnect();
      engine?.dispose();
      surface.replaceChildren();
      canvasHost.replaceChildren();
    },
  };
}
