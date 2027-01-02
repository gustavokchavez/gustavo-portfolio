import {
  channelWidth,
  channelX,
  effects,
  fxWidth,
  fxX,
  clip,
  blend,
  dimensions,
  nearestTurn,
  sampleRotation,
  releaseRotation,
  rotationAt,
  two,
} from "./math.js";
import { headings, personalMix, personalSettings } from "../portfolio.js";
import { valueText } from "./audio.js";
import { names } from "./display.js";

export const controls = [
  { kind: "pan", start: 89, end: 166, z: 37 },
  { kind: "tone", start: 175, end: 226, z: 25 },
  { kind: "levels", start: 231, end: 380, z: 13 },
  { kind: "pad", start: 381, end: 459, z: 15 },
];

export function settingFromDrag({ kind, initial, scale }, dx, dy) {
  if (kind === "levels") return clip(initial - dy / scale);
  const travel = Math.abs(dx) > Math.abs(dy) ? dx : -dy;
  return clip(initial + travel / scale);
}

// One animation clock for WebGL and the low-power 2D renderer.
// Both modes use the same geometry. Only the playable mode writes to audio.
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
    coast = null,
    resetting = false,
    floating = true,
    idleTime = 0,
    paused = false,
    rotateOnly = false,
    dirty = true,
    resetFocus;
  const buttons = [],
    cleanups = [];
  const scene = {
    elapsed: 0,
    deck: false,
    status: [],
    hot: -1,
    levels: [...personalSettings.levels],
    engage: headings.map(() => 0),
    pressed: -1,
    reduce: reduced.matches,
    spin: 0,
    lift: 0,
    control: null,
    pan: personalSettings.pan,
    tone: personalSettings.tone,
    fx: audio.values.fx,
    meters: headings.map(() => 0),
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
    width = root.clientWidth || box.width;
    height = root.clientHeight || box.height;
    // Anchor the transition on the display even when the mixer is width-limited.
    const [x, y] = dimensions(width, height, { elapsed: 2 }).project(
      234,
      50,
      5,
    );
    root.style.setProperty("--screen-x", x + "px");
    root.style.setProperty("--screen-y", y + "px");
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
      !paused &&
      !frame &&
      visible &&
      mounted &&
      !document.hidden &&
      (engine || fallback)
    )
      frame = requestAnimationFrame(draw);
  }
  function align() {
    if (surface.hidden) return;
    const count = scene.levels.length;
    for (const { el, start, end, z, i, kind } of buttons) {
      if (el.hidden) continue;
      const side = kind === "fx" || kind === "resetFX";
      const w = side
        ? fxWidth - 18
        : kind === "pad"
          ? channelWidth(count)
          : kind === "levels"
            ? 78
            : kind === "pan"
              ? 77
              : 65;
      const x = (side ? fxX : channelX(i, count)) - w / 2;
      const corners = [
        [x, start],
        [x + w, start],
        [x + w, end],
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
    if (paused || !mounted || !visible || !width || !height) return;
    if (start === null) start = time;
    const s = scene,
      dt = clip((time - prior) * 0.001, 0.001, 0.08);
    const speed = (seconds) => (s.reduce ? 1 : 1 - Math.exp(-dt / seconds));
    const approach = (x, y, secs) =>
      Math.abs(x - y) < 0.001 ? y : blend(x, y, speed(secs));
    s.synced = audio.files.some((t) => t?.id);
    s.playing = s.deck && (audio.status.some(Boolean) || !!audio.test);
    const targets = s.deck ? audio.values.levels : personalSettings.levels;
    const idle =
      floating &&
      !s.deck &&
      !s.reduce &&
      !rotateOnly &&
      !resetting &&
      !orbit &&
      !coast &&
      s.hot === -1;
    const moving =
      dirty ||
      s.elapsed < 1.7 ||
      resetting ||
      !!coast ||
      s.engage.some((v, i) => v !== Number(i === s.hot)) ||
      s.levels.some((v, i) => v !== targets[i]);
    if (!moving && dt < (idle ? 0.04 : 0.033)) {
      wakeIdle();
      return;
    }
    dirty = false;
    prior = time;
    // Let the entrance finish around the controls without locking the pads.
    s.elapsed = s.reduce ? 4 : Math.max(s.elapsed, (time - start) / 360);
    if (!ready) {
      ready = true;
      onReady(true);
    }
    if (idle) {
      // Only the untouched portfolio floats. Freeze its exact pose on contact.
      idleTime += dt;
      const easeIn = Math.min(1, idleTime / 0.8);
      s.spin = Math.sin(idleTime * 1.13) * easeIn * 0.074;
      s.lift = Math.sin(idleTime * 1.57) * easeIn * 0.034;
    }
    if (coast) {
      const next = rotationAt(coast, time);
      s.spin = next.spin;
      s.lift = next.lift;
      if (next.done) coast = null;
    }
    if (resetting) {
      s.spin = approach(s.spin, 0, 0.138);
      s.lift = approach(s.lift, 0, 0.138);
      if (s.spin === 0 && s.lift === 0) resetting = false;
    }
    for (let i = 0; i < targets.length; i++) {
      s.engage[i] = approach(s.engage[i], Number(i === s.hot), 0.085);
      const target = targets[i];
      s.levels[i] = approach(s.levels[i], target, 0.026);
    }
    if (s.deck) audio.measure();
    const pose = dimensions(width, height, s);
    project = pose.project;
    if (engine) engine.draw(pose, s, ratio);
    else if (fallback)
      project = fallback(ctx, width, height, ratio, s, true, pose);
    // Avoid invisible hit areas when the panel turns away.
    surface.hidden =
      !ready ||
      pose.front < 0.48 ||
      rotateOnly ||
      !!orbit ||
      !!coast ||
      (resetting && pose.front < 0.94);
    if (ready && (moving || idle)) align();
    if (moving || idle || s.playing || s.meters.some((v) => v > 0.003))
      wakeIdle();
  }
  function wakeIdle() {
    if (!paused && visible && !document.hidden && !frame)
      frame = requestAnimationFrame(draw);
  }
  function feedback(kind, i) {
    clearTimeout(resetFocus);
    scene.hot = i;
    scene.control = kind === "pad" ? null : kind;
    let label = "";
    if (kind === "resetFX") label = "Reset master effects";
    else if (scene.deck && scene.control) {
      const name =
        kind === "fx" ? effects[i].name : two(i + 1) + " · " + names[kind];
      label = name + "  " + valueText(kind, audio.values[kind][i]);
    }
    onReadout(label);
    wake();
  }
  function release(event) {
    if (drag) return;
    clearTimeout(resetFocus);
    resetFocus = setTimeout(
      () => {
        scene.hot = -1;
        scene.control = null;
        onReadout("");
        wake();
      },
      event?.pointerType === "touch" ? 2800 : 420,
    );
  }
  function refresh(el, i, kind) {
    el.value = Math.round(audio.values[kind][i] * 1000);
    el.setAttribute("aria-valuetext", valueText(kind, audio.values[kind][i]));
  }
  function buildControl(i, c, inspect = false) {
    const { kind } = c,
      pad = kind === "pad",
      reset = kind === "resetFX",
      fx = kind === "fx";
    const el = document.createElement(
      pad || reset || inspect ? "button" : "input",
    );
    el.className = "key " + kind + (inspect ? " inspect" : "");
    if (inspect) {
      const [name, value] = personalMix[i][kind];
      el.type = "button";
      el.setAttribute("aria-label", `${headings[i]}, ${name} ${value}%, fixed`);
      listen(el, "click", (event) => {
        feedback(kind, i);
        if (event.pointerType === "touch") release(event);
      });
    } else if (pad || reset) {
      el.type = "button";
      el.hidden = reset || i >= headings.length;
      if (reset) el.setAttribute("aria-label", "Reset FX");
      listen(el, "click", () => {
        if (!reset) return onBank(i, scene.deck);
        effects.forEach((_, j) => audio.set("fx", j, 0));
        resetControls();
      });
      listen(el, "pointerdown", (e) => {
        scene.pressed = reset ? kind : i;
        el.setPointerCapture(e.pointerId);
        wake();
      });
      listen(el, "lostpointercapture", () => {
        scene.pressed = -1;
        wake();
      });
    } else {
      el.type = "range";
      el.hidden = true;
      el.setAttribute(
        "aria-label",
        fx ? effects[i].name : "Channel " + (i + 1) + " " + names[kind],
      );
      if (fx)
        el.title =
          effects[i].name + " · Drag up or right. Double-click to reset.";
      el.min = "0";
      el.max = "1000";
      el.step = "10";
      refresh(el, i, kind);
      const set = (value) => {
        if (!scene.deck) return;
        audio.set(kind, i, Math.round(value * 100) / 100);
        refresh(el, i, kind);
        feedback(kind, i);
      };
      listen(el, "input", () => set(+el.value / 1000));
      listen(el, "pointerdown", (e) => {
        if (!scene.deck || !e.isPrimary || e.button !== 0 || !project) return;
        e.preventDefault();
        el.focus({ preventScroll: true });
        el.setPointerCapture(e.pointerId);
        const x = fx ? fxX : channelX(i, scene.levels.length),
          low = project(x, 365, 15),
          high = project(x, 244, 15);
        const scale = Math.max(38, Math.abs(low[1] - high[1]));
        const initial = audio.values[kind][i];
        drag = {
          direction: Math.sign(low[1] - high[1]) || 1,
          kind,
          x: e.clientX,
          y: e.clientY,
          scale: fx ? 140 : scale,
          initial,
          pointer: e.pointerId,
        };
        feedback(kind, i);
      });
      listen(el, "pointermove", (e) => {
        if (!drag || drag.pointer !== e.pointerId) return;
        set(
          settingFromDrag(
            drag,
            e.clientX - drag.x,
            (e.clientY - drag.y) * drag.direction,
          ),
        );
      });
      listen(el, "lostpointercapture", () => {
        drag = null;
        release();
        wake();
      });
      listen(el, "dblclick", () =>
        set({ pan: 0.5, levels: 1, tone: 0.5, fx: 0 }[kind]),
      );
    }
    listen(el, "pointerenter", () => feedback(kind, i));
    listen(el, "focus", () => feedback(kind, i));
    listen(el, "pointerleave", release);
    listen(el, "blur", release);
    surface.append(el);
    buttons.push({ el, i, inspect, ...c });
  }
  for (const kind of ["pad", "levels", "pan", "tone"]) {
    const control = controls.find((c) => c.kind === kind);
    for (let i = 0; i < audio.values.levels.length; i++) {
      buildControl(i, control);
      if (kind !== "pad" && i < headings.length) buildControl(i, control, true);
    }
  }
  effects.forEach(({ y }, i) => {
    buildControl(i, { kind: "fx", start: y - 51, end: y + 51, z: 32 });
  });
  buildControl(-1, { kind: "resetFX", start: 381, end: 459, z: 15 });

  function resetControls() {
    drag = null;
    for (const { el, i, kind } of buttons)
      if (el.type === "range") refresh(el, i, kind);
    scene.hot = -1;
    scene.control = null;
    onReadout("");
    wake();
  }

  function mode(deck, free, hidden) {
    if (scene.deck !== deck) {
      drag = null;
      start = null;
      scene.elapsed = 0;
      scene.deck = deck;
      const values = deck ? audio.values : personalSettings;
      scene.pan = values.pan;
      scene.tone = values.tone;
      scene.levels = [...values.levels];
      scene.status = deck ? audio.status : [];
      scene.meters = deck ? audio.meters : headings.map(() => 0);
      scene.engage = values.levels.map(() => 0);
      scene.pressed = -1;
    }
    if (hidden || deck || (rotateOnly && !free)) {
      orbit = null;
      coast = null;
    }
    rotateOnly = free;
    paused = hidden;
    if (hidden) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    for (const { el, i, kind, inspect } of buttons) {
      if (kind === "pad") {
        el.hidden = i >= scene.levels.length;
        if (el.hidden) continue;
        el.setAttribute(
          "aria-label",
          deck ? "Play or pause channel " + (i + 1) : headings[i],
        );
      } else {
        el.hidden = deck === inspect;
      }
    }
    clearTimeout(resetFocus);
    scene.hot = -1;
    scene.control = null;
    onReadout("");
    wake();
  }
  function center() {
    orbit = null;
    coast = null;
    floating = true;
    idleTime = 0;
    resetting = true;
    scene.spin = nearestTurn(scene.spin);
    scene.lift = nearestTurn(scene.lift);
    wake();
  }
  listen(canvasHost, "pointerdown", (e) => {
    if (!ready || e.button !== 0 || orbit || drag || scene.deck) return;
    // Catch a throw exactly where the last frame was drawn.
    floating = false;
    coast = null;
    resetting = false;
    orbit = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      spin: scene.spin,
      lift: scene.lift,
      scale: Math.PI / Math.max(1, Math.min(width * 0.74, height * 0.68, 435)),
      samples: [],
    };
    sampleRotation(orbit.samples, scene, e.timeStamp);
    canvasHost.setPointerCapture(e.pointerId);
    wake();
  });
  function trackOrbit(e) {
    scene.spin = orbit.spin + (e.clientX - orbit.x) * orbit.scale;
    scene.lift = orbit.lift + (orbit.y - e.clientY) * orbit.scale;
    sampleRotation(orbit.samples, scene, e.timeStamp);
  }
  listen(canvasHost, "pointermove", (e) => {
    if (orbit?.id !== e.pointerId) return;
    trackOrbit(e);
    wake();
  });
  function endOrbit(e) {
    if (orbit?.id !== e.pointerId) return;
    if (e.type === "pointerup") {
      trackOrbit(e);
      if (!scene.reduce)
        coast = releaseRotation(orbit.samples, performance.now());
    }
    orbit = null;
    wake();
  }
  for (const event of ["lostpointercapture", "pointercancel", "pointerup"])
    listen(canvasHost, event, endOrbit);
  listen(reduced, "change", () => {
    scene.reduce = reduced.matches;
    if (scene.reduce) {
      coast = null;
      if (floating) scene.spin = scene.lift = idleTime = 0;
    }
    wake();
  });
  listen(document, "visibilitychange", () => {
    if (document.hidden) {
      orbit = null;
      coast = null;
    }
    wake();
  });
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
    mode,
    center,
    resetControls,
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
