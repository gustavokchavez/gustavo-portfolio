import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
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
  two,
} from "./math.js";
import { drawDisplay, drawFXPanel, drawPadLabel } from "./display.js";
export function hardware(canvas, black) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
    premultipliedAlpha: true,
  });
  if (!gl) return null;
  const r = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  const world = new T.Scene(),
    cam = new T.PerspectiveCamera(34, 1, 10, 3000);
  const pivot = new T.Group(),
    rig = new T.Group();
  world.add(pivot);
  pivot.add(rig);
  const inks = black ? graphite : nearWhite;
  const material = (color, metalness = 0.08, roughness = 0.43) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
  const flat = (color) => new T.MeshBasicMaterial({ color });
  const resin = material(0x202125, 0.17, 0.42),
    groove = material(0x0b0e10, 0.06, 0.49),
    chrome = material(black ? 0x9497a5 : 0xe4e6e6, 0.54, 0.28);
  const alloy = material(black ? 0x3b3e46 : 0xd4d6d5, 0.35, 0.32),
    seam = material(black ? 0x18191d : 0x555960, 0.45, 0.31);
  const shell = material(black ? 0x4d5058 : 0xf2f0e8, 0.17, 0.36),
    cap = material(black ? 0x373940 : 0xf3f1ec, 0.05, 0.38);
  const padGlow = material(black ? 0x525461 : 0xfffdf6, 0.04, 0.37);
  const electric = inks.map((v) => flat(v));
  const textured = (w, h, draw, opaque = true) => {
    const surface = document.createElement("canvas");
    surface.width = w;
    surface.height = h;
    const c = surface.getContext("2d");
    draw(c);
    const texture = new T.CanvasTexture(surface);
    texture.colorSpace = T.SRGBColorSpace;
    texture.anisotropy = Math.min(8, r.capabilities.getMaxAnisotropy());
    const m = new T.MeshBasicMaterial({
      map: texture,
      transparent: !opaque,
      depthWrite: opaque,
    });
    return { m, c, texture };
  };
  const put = (parent, geometry, m, x, y, z, cast = true) => {
    const mesh = new T.Mesh(geometry, m);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  const box = (p, x, y, z, w, h, d, radius, m, cast = true) =>
    put(p, new RoundedBoxGeometry(w, h, d, 3, radius), m, x, y, z, cast);
  const plane = (p, x, y, z, w, h, m) =>
    put(p, new T.PlaneGeometry(w, h), m, x, y, z, false);
  const cyl = (p, x, y, z, rad, d, m, n = 48) => {
    const el = put(p, new T.CylinderGeometry(rad, rad, d, n), m, x, y, z);
    el.rotation.x = Math.PI * 0.5;
    return el;
  };
  const group = (parent, x, y, z) => {
    const o = new T.Group();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  };
  const padLabel = (pad, width, label, accent) => {
    const height = 33;
    const t = textured(
      Math.ceil(width * 3),
      height * 3,
      (c) => {
        c.scale(3, 3);
        drawPadLabel(c, width / 2, height / 2, width - 4, label, accent);
      },
      false,
    );
    return plane(pad, 0, -4, 12.85, width, height, t.m);
  };
  const keyLight = new T.DirectionalLight(0xfff9ee, 2.38);
  keyLight.position.set(-440, 530, 710);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1536, 1536);
  Object.assign(keyLight.shadow.camera, {
    left: -414,
    right: 414,
    top: 414,
    bottom: -414,
    near: 70,
    far: 2000,
  });
  keyLight.shadow.normalBias = 0.24;
  keyLight.shadow.bias = -0.00017;
  keyLight.shadow.camera.updateProjectionMatrix();
  world.add(keyLight);
  const strip = new T.DirectionalLight(0xc3d5ff, 2.05);
  strip.position.set(660, 240, 240);
  world.add(strip);
  const fill = new T.DirectionalLight(0xffd7ad, 0.65);
  fill.position.set(-300, -540, 220);
  world.add(fill);
  world.add(new T.HemisphereLight(0xf4f7ff, 0x9999a6, 1.18));
  const shadow = textured(
    640,
    650,
    (c) => {
      c.shadowColor = "#000";
      c.shadowBlur = 45;
      c.fillStyle = "rgba(0,0,0,.70)";
      c.beginPath();
      c.roundRect(86, 95, 465, 475, 38);
      c.fill();
      c.shadowBlur = 22;
      c.fillStyle = "#0007";
      c.fill();
    },
    false,
  );
  shadow.m.opacity = black ? 0.93 : 0.5;
  const softShadow = plane(rig, 15, -10, -58, 615, 624, shadow.m);
  const floor = plane(
    rig,
    0,
    0,
    -56,
    1180,
    1170,
    new T.ShadowMaterial({
      opacity: black ? 0.42 : 0.19,
      transparent: true,
      depthWrite: false,
    }),
  );
  floor.receiveShadow = true;
  for (const x of [-175, 175])
    for (const y of [-188, 188]) cyl(rig, x, y, -48, 18, 14, groove);
  box(rig, 0, 0, -28, 437, 467, 32, 14, alloy);
  box(rig, 0, 0, -15, 439, 470, 8, 3, seam);
  box(rig, 0, 0, -8, 440, 472, 15, 7, shell);
  box(rig, 0, 0, -1.1, 434, 466, 2, 1, shell);
  // A full turn reveals a vented rear plate and a printed product tag.
  const rear = group(rig, 0, 0, -44.5);
  rear.rotation.y = Math.PI;
  box(rear, 0, 0, 0, 412, 442, 3, 12, seam);
  for (const sign of [-1, 1]) {
    for (let i = -7; i <= 7; i++)
      box(rear, i * 14, sign * 146, 1.6, 5, 39, 1.5, 0.74, groove, false);
    for (const side of [-1, 1]) {
      cyl(rear, side * 175, sign * 188, 3, 18, 9, groove);
      cyl(rear, side * 175, sign * 188, 7, 7, 1.1, resin);
    }
  }
  for (const x of [-203, 203])
    for (const y of [-219, 219]) {
      cyl(rig, x, y, 0.73, 4.8, 1.22, seam, 20);
      cyl(rig, x, y, 1.33, 3.9, 1.2, chrome, 24);
      box(rig, x, y, 2, 5.4, 0.9, 0.43, 0.16, seam).rotation.z = 0.66;
    }
  const side = group(rig, 102, -233.6, -28);
  side.rotation.x = Math.PI / 2;
  box(side, 0, 0, 0, 45, 12, 5, 2, groove);
  box(side, 0, 0, 3, 33, 2, 2, 1, chrome);
  for (let i = 0; i < 5; i++)
    box(side, 46 + i * 6, 0, 0.7, 2.8, 12, 2.8, 1, seam);
  box(rig, 14, 186, 1.2, 226, 63, 5, 2.45, seam);
  box(rig, 14, 186, 3.7, 222, 60, 3, 1.46, groove);
  const lcd = textured(642, 156, () => {});
  lcd.texture.generateMipmaps = false;
  lcd.texture.minFilter = T.LinearFilter;
  plane(rig, 14, 186, 5.31, 214, 52, lcd.m);
  const rib = (p, r, h, n) => {
    const geometry = new T.CylinderGeometry(r, r, h, n * 4, 1, true);
    const points = geometry.attributes.position;
    for (let i = 0; i < points.count; i++) {
      const scale = (i % (n * 4 + 1)) % 4 === 0 ? 0.945 : 1;
      points.setXYZ(
        i,
        points.getX(i) * scale,
        points.getY(i),
        points.getZ(i) * scale,
      );
    }
    geometry.computeVertexNormals();
    const el = put(p, geometry, resin, 0, 0, h * 0.5);
    el.rotation.x = Math.PI / 2;
  };
  function makeKnob(parent, x, y, r, h, col, i, marker) {
    cyl(parent, x, y, 1, r + 4, 1.85, groove, 64);
    cyl(parent, x, y, 2.5, r + 1, 1.8, chrome, 64);
    const p = group(parent, x, y, 3.4);
    rib(p, r, h, 48);
    cyl(p, 0, 0, h - 1, r, 2.1, resin, 72);
    const top = material(col, 0.07, 0.36);
    const contour = [
      [0, h - 2],
      [r - 0.7, h - 2],
      [r - 0.7, h - 0.2],
      [r - 1, h + 1.25],
      [r - 2, h + 2],
      [r - 4, h + 2.45],
      [0, h + 2.45],
    ];
    const cover = put(
      p,
      new T.LatheGeometry(
        contour.map((v) => new T.Vector2(...v)),
        72,
      ),
      top,
      0,
      0,
      0,
    );
    cover.rotation.x = Math.PI / 2;
    box(
      p,
      0,
      r * 0.64,
      h + 2.55,
      r * 0.152,
      r * 0.53,
      0.9,
      0.44,
      marker ?? (i === 3 ? groove : flat(0xf6f4e9)),
      false,
    );
    return p;
  }
  const lanes = inks.map((tone, i) => {
    const lane = group(rig, 0, 0, 0);
    const top = makeKnob(lane, 0, 104, 27, 33, tone, i);
    const low = makeKnob(lane, 0, 34, 19.8, 24, black ? 0x51545d : 0x383a3e, 5);
    const status = cyl(lane, 32, 14, 1.1, 3.35, 2.3, electric[i], 24);
    box(lane, 0, -70, 0.6, 11, 137, 2, 1, seam);
    box(lane, 0, -70, 1.3, 7.1, 134, 2, 1, groove);
    const lights = Array.from({ length: 16 }, (_, k) =>
      box(lane, 28, -130 + k * 7.95, 1.26, 7.7, 4.65, 1.7, 0.7, seam, false),
    );
    const slider = group(lane, 0, -120, 2);
    box(slider, 0, 0, 6, 50, 26, 13, 3, resin);
    box(slider, 0, 0, 12, 49, 24, 5, 2, material(0x343638, 0.18, 0.34));
    for (const off of [-9, -5, 5, 9])
      box(slider, 0, off, 14.4, 42, 1.18, 1.28, 0.55, groove, false);
    const mark = box(
      slider,
      0,
      0,
      14.9,
      48,
      3.1,
      1.16,
      0.48,
      flat(0xf4f4f2),
      false,
    );
    return { lane, status, slider, mark, top, low, lights };
  });
  function printPanel(parent, count) {
    const model = mixer.name;
    const badge = textured(760, 456, (c) => {
      c.fillStyle = "#25262a";
      c.fillRect(0, 0, 760, 456);
      c.fillStyle = "#deddda";
      c.font = 'bold 108px "Familjen Grotesk Variable", sans-serif';
      c.fillText(model, 44, 132);
      c.font = "26px monospace";
      c.fillText(
        count === 3 ? "THREE CHANNEL MIXER" : "FOUR CHANNEL MIXER",
        48,
        190,
      );
      c.fillStyle = "#96979b";
      c.fillText("Designed by Gustavo Chavez", 48, 313);
      c.fillText("Austin, Texas   /   Nº 0001", 48, 364);
      inks.slice(0, count).forEach((color, i) => {
        c.fillStyle = color;
        c.fillRect(530 + 36 * i, 68, 24, 60);
      });
    });
    plane(parent, 0, 0, -46.2, 260, 156, badge.m).rotation.y = Math.PI;
    const face = textured(1284, 1380, (c) => {
      c.scale(3, 3);
      c.translate(-6, -6);
      c.fillStyle = black ? "#363940" : "#e9e8e1";
      c.fillRect(6, 6, 428, 460);
      for (let j = 8; j < 465; j += 1.4) {
        c.fillStyle = "rgba(0,0,0," + (0.013 + 0.012 * Math.sin(j * 9)) + ")";
        c.fillRect(6, j, 428, 0.5);
      }
      const fg = black ? "#eaebee" : "#272a2d";
      const stamp = (s, x, y, size, bold = 600) => {
        c.font =
          bold + " " + size + 'px "Familjen Grotesk Variable",Arial,sans-serif';
        c.fillStyle = fg;
        c.fillText(s, x, y);
      };
      const line = (x, y, u, v, w, col) => {
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(u, v);
        c.lineWidth = w;
        c.strokeStyle = col;
        c.stroke();
      };
      const disk = (x, y, r, col) => {
        c.beginPath();
        c.arc(x, y, r, 0, 6.284);
        c.fillStyle = col;
        c.fill();
      };
      stamp(model, 26, 42, 24, 700);
      stamp("MIX", 28, 61, 12);
      for (let i = 0; i < 6; i++) disk(80 + i * 5, 57, 1.35, fg);
      for (let i = 0; i < 6; i++)
        for (let j = 0; j < 6; j++) {
          const x = 362 + i * 8.5,
            y = 29 + j * 8;
          disk(x, y + 1, 2.9, black ? "#666975" : "#fcfcf9");
          disk(x, y, 2.65, "#111217");
        }
      for (let i = 0; i < count; i++) {
        const x = channelX(i, count);
        const ao = (y, r) => {
          const g = c.createRadialGradient(x, y, r * 0.65, x, y, r * 1.5);
          g.addColorStop(0, "#0009");
          g.addColorStop(1, "#0000");
          disk(x, y, r * 1.5, g);
        };
        ao(132, 29);
        ao(204, 21);
        for (let k = 0; k <= 20; k++) {
          const th = -2.54 + k * 0.254,
            s = Math.sin(th),
            co = Math.cos(th);
          const a = k % 5 ? 38 : 41;
          line(
            x + s * 34,
            132 - co * 34,
            x + s * a,
            132 - co * a,
            k % 5 ? 0.97 : 1.8,
            fg,
          );
        }
        stamp(two(i + 1), x - 42, 226, 11);
        line(x - 5, 303, x - 5, 308, 1, fg);
        for (let k = 0; k <= 16; k++) {
          const y = 243 + k * 7.6;
          line(x - 11, y, x - (k % 4 ? 19 : 27), y, k % 4 ? 0.86 : 1.6, fg);
        }
        line(x + 41, 237, x + 41, 373, 0.7, black ? "#62646b" : "#b6b6b0");
      }
    });
    const skin = material(0xffffff, 0.16, 0.55);
    skin.map = face.texture;
    plane(parent, 0, 0, 0.04, 428, 460, skin);
    for (let i = 0; i < count; i++) {
      const port = group(parent, -167 + 38 * i, -233.5, -28);
      port.rotation.x = Math.PI / 2;
      cyl(port, 0, 0, 1, 10, 4, groove);
      cyl(port, 0, 0, 3, 8.6, 3, chrome);
      cyl(port, 0, 0, 5, 5.65, 1.7, groove);
    }
  }
  function panel(deck) {
    const count = deck ? inks.length : headings.length;
    const parent = group(rig, 0, 0, 0);
    printPanel(parent, count);
    const span = channelWidth(count);
    const pads = Array.from({ length: count }, (_, i) => {
      const x = channelX(i, count) - 220;
      const pad = group(parent, x, -182, 2);
      box(parent, x, -182, 1.2, span - 8, 64, 3.3, 1.6, groove);
      const key = box(pad, 0, 0, 6, span - 13, 59, 13, 4, cap);
      box(pad, 0, 19, 12.84, 23, 3.5, 1.3, 0.58, electric[i], false);
      const width = span - 21;
      const label = deck
        ? padLabel(pad, width, "▶  " + two(i + 1))
        : padLabel(pad, width, headings[i], inks[i]);
      const pause = deck ? padLabel(pad, width, "Ⅱ  " + two(i + 1)) : null;
      return { key, pad, label, pause };
    });
    return { parent, pads };
  }
  const workPanel = panel(false),
    audioPanel = panel(true);
  const fx = group(audioPanel.parent, fxX - 220, 0, 0);
  box(fx, -3, 0, -28, fxWidth + 4, 467, 32, 12, alloy);
  box(fx, -3, 0, -15, fxWidth + 5, 470, 8, 3, seam);
  box(fx, -3, 0, -8, fxWidth + 6, 472, 15, 7, shell);
  const print = textured(fxWidth * 3, 472 * 3, (c) => {
    c.scale(3, 3);
    drawFXPanel(c);
  });
  plane(fx, -2, 0, 0.05, fxWidth - 4, 462, print.m);
  const marker = flat(0xff935e);
  const sends = effects.map(({ y }) =>
    makeKnob(fx, 0, 236 - y, 25, 28, 0x484b52, -1, marker),
  );
  for (const y of [-219, 219]) {
    cyl(fx, fxWidth / 2 - 14, y, 1, 3.8, 1.6, chrome, 20);
    box(fx, fxWidth / 2 - 14, y, 2, 5, 1, 0.5, 0.15, seam).rotation.z = 0.66;
  }
  const reset = group(fx, 0, -182, 2);
  box(fx, 0, -182, 1.2, 99, 64, 3, 1.5, groove);
  const resetKey = box(reset, 0, 0, 6, 94, 59, 13, 4, cap);
  box(reset, 0, 19, 12.84, 23, 3.5, 1.3, 0.58, marker, false);
  padLabel(reset, 84, "Reset FX");
  const green = flat(0x9ff9b8),
    orange = flat(0xff7943),
    gold = flat(0xfbef82),
    off = material(black ? 0x14151a : 0x9b9c99),
    white = flat(0xfaf9f5);
  function draw(p, state, ratio) {
    const { cx, cy, w, h, zoom, roll, yaw, pitch, distance } = p;
    if (
      canvas.width !== Math.floor(w * ratio) ||
      canvas.height !== Math.floor(h * ratio)
    ) {
      r.setPixelRatio(ratio);
      r.setSize(w, h, false);
    }
    cam.aspect = w / h;
    cam.position.z = distance;
    cam.fov = (Math.atan(h / (2 * distance * zoom)) * 360) / Math.PI;
    cam.updateProjectionMatrix();
    cam.projectionMatrix.elements[8] = 1 - (2 * cx) / w;
    cam.projectionMatrix.elements[9] = (2 * cy) / h - 1;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    pivot.rotation.set(-pitch, yaw, -roll, "ZXY");
    rig.position.x = state.deck ? -fxWidth / 2 : 0;
    softShadow.position.x = 15 - rig.position.x;
    softShadow.scale.x = p.panelWidth / 440;
    const { elapsed: t, levels, pressed, engage } = state;
    const hot = state.control === "fx" ? -1 : state.hot;
    const faceOn = Math.max(0, Math.cos(pitch) * Math.cos(yaw));
    softShadow.visible = floor.visible = faceOn > 0.55;
    floor.material.opacity = 0.42 * smooth((faceOn - 0.55) / 0.36);
    shadow.m.opacity = 0.93 * smooth((faceOn - 0.55) / 0.36);
    workPanel.parent.visible = !state.deck;
    audioPanel.parent.visible = !!state.deck;
    if (state.deck) {
      sends.forEach((knob, i) => {
        knob.rotation.z = -state.fx[i] * 2.44;
        knob.position.z = 3.4 + (1 - smooth((t - 0.18 - i * 0.06) / 0.65)) * 60;
      });
      reset.position.z = pressed === "resetFX" ? -4 : 2;
      resetKey.material = state.control === "resetFX" ? padGlow : cap;
    }
    for (const [i, obj] of (state.deck
      ? audioPanel
      : workPanel
    ).pads.entries()) {
      const active = !!(state.deck && state.status?.[i]);
      obj.pad.position.z =
        (pressed === i ? -4 : 2 + (state.control ? 0 : engage[i] * 2)) +
        (1 - smooth((t - 0.21 - i * 0.055) / 0.6)) * 18;
      obj.key.material =
        active || (!state.control && hot === i) ? padGlow : cap;
      obj.label.visible = !active;
      if (obj.pause) obj.pause.visible = active;
    }
    for (const [i, v] of lanes.entries()) {
      v.lane.visible = i < levels.length;
      if (!v.lane.visible) continue;
      v.lane.position.x = channelX(i, levels.length) - 220;
      const value = levels[i],
        settle = 1 - smooth((t - 0.12 - i * 0.066) / 0.65);
      v.top.rotation.z = 2.42 - 4.84 * state.pan[i];
      v.top.position.z = 3.4 + settle * 84;
      v.low.position.z = 3.4 + settle * 52;
      v.low.rotation.z = 2.42 - 4.84 * state.tone[i];
      v.slider.position.y = -129 + value * 121;
      v.slider.position.z = 2 + settle * 38;
      const active = state.status?.[i] || (state.control && hot === i);
      v.mark.material = active ? electric[i] : white;
      v.status.material = active || t < 1 ? electric[i] : off;
      v.lights.forEach(
        (q, k) =>
          (q.material =
            k / 16 < state.meters[i]
              ? k > 13
                ? orange
                : k > 10
                  ? gold
                  : green
              : off),
      );
    }
    const ctx = lcd.c;
    ctx.fillStyle = "#0b0e11";
    ctx.fillRect(0, 0, 642, 156);
    ctx.save();
    ctx.scale(3, 3);
    ctx.globalAlpha = smooth((t - 0.45) / 0.56);
    drawDisplay(ctx, state);
    ctx.restore();
    lcd.texture.needsUpdate = true;
    r.render(world, cam);
  }
  function dispose() {
    const materials = new Set([
      ...electric,
      white,
      green,
      orange,
      gold,
      off,
      padGlow,
      cap,
    ]);
    rig.traverse((o) => {
      if (o.isMesh) {
        o.geometry.dispose();
        materials.add(o.material);
      }
    });
    materials.forEach((m) => {
      m.map?.dispose();
      m.dispose();
    });
    keyLight.shadow.dispose();
    r.dispose();
  }
  return { draw, dispose };
}
