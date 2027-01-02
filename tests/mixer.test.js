import test from "node:test";
import assert from "node:assert/strict";
import {
  MixerAudio,
  createBus,
  defaultValues,
  valueText,
  gainAt,
  panAt,
  cutoffAt,
  highpassAt,
} from "../src/mixer/audio.js";
import {
  dimensions,
  effects,
  fxX,
  fxWidth,
  nearestTurn,
  channelX,
  sampleRotation,
  releaseRotation,
  rotationAt,
} from "../src/mixer/math.js";
import { settingFromDrag } from "../src/mixer/scene.js";

test("volume reaches silence and unity, pan centers and the filter opens", () => {
  assert.equal(gainAt(-1), 0);
  assert.equal(gainAt(0.5), 0.25);
  assert.equal(gainAt(1.1), 1);
  assert.equal(valueText("levels", 0), "Mute");
  assert.equal(valueText("levels", 0.5), "-12.0 dB");
  assert.equal(valueText("levels", 1), "0.0 dB");
  assert.deepEqual([0, 0.5, 1].map(panAt), [-1, 0, 1]);
  assert.deepEqual([0, 1].map(cutoffAt), [160, 20000]);
});
test("noon keeps every pan centered, each filter open and master FX dry", () => {
  const audio = new MixerAudio();
  assert.deepEqual(audio.values.pan, [0.5, 0.5, 0.5, 0.5]);
  assert.deepEqual(audio.values.tone, [0.5, 0.5, 0.5, 0.5]);
  assert.deepEqual(audio.values.fx, [0, 0, 0]);
  assert.equal(valueText("tone", 0.5), "Open");
  assert.deepEqual([0, 0.5, 1].map(cutoffAt), [160, 20000, 20000]);
  assert.deepEqual([0, 0.5, 1].map(highpassAt), [0, 0, 6000]);
  assert.match(valueText("tone", 0.25), /^LP /);
  assert.match(valueText("tone", 0.75), /^HP /);
});

test("fader drag ignores horizontal movement and clamps at both stops", () => {
  const fader = { kind: "levels", scale: 100, initial: 0.5 };
  assert.equal(settingFromDrag(fader, 120, 0), 0.5);
  assert.equal(settingFromDrag(fader, 0, -200), 1);
  assert.equal(settingFromDrag(fader, -5, 50), 0);
  assert.equal(settingFromDrag({ ...fader, kind: "pan" }, -25, 0), 0.25);
});
test("changing one channel updates only its post-filter gain, even before playback", () => {
  const node = () => ({
    connect(to) {
      this.output = to;
      return to;
    },
  });
  const param = () => ({
    setTargetAtTime(v) {
      this.value = v;
    },
  });
  const ctx = {
    currentTime: 0,
    destination: node(),
    createGain: () => ({ ...node(), gain: param() }),
    createStereoPanner: () => ({ ...node(), pan: param() }),
    createDynamicsCompressor: () => ({
      ...node(),
      threshold: param(),
      ratio: param(),
    }),
    createBiquadFilter: () => ({ ...node(), frequency: param(), Q: param() }),
    createAnalyser: node,
    sampleRate: 44100,
    createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
    createDelay: () => ({ ...node(), delayTime: param() }),
    createConvolver: node,
    createWaveShaper: node,
  };
  const audio = new MixerAudio();
  audio.set("levels", 0, 0);
  audio.bus = createBus(ctx, audio.values);
  const ch = audio.bus.channels;
  assert.equal(ch[0].fader.gain.value, 0);
  assert.equal(ch[0].fader.output, ch[0].meter);
  audio.set("levels", 0, 0.5);
  assert.deepEqual(
    ch.map((c) => c.fader.gain.value),
    [0.25, ...defaultValues().levels.slice(1).map(gainAt)],
  );
  audio.set("pan", 0, 0);
  audio.set("tone", 1, 0);
  assert.equal(ch[0].pan.pan.value, -1);
  assert.equal(ch[1].filter.frequency.value, 160);
  assert.equal(ch[1].filter.output, ch[1].highpass);
  assert.equal(ch[1].highpass.output, ch[1].pan);
  assert.equal(ch[1].highpass.frequency.value, 0);
  audio.set("tone", 1, 1);
  assert.equal(ch[1].filter.frequency.value, 20000);
  assert.equal(ch[1].highpass.frequency.value, 6000);
  audio.set("tone", 1, 0.5);
  assert.equal(ch[1].highpass.frequency.value, 0);
  assert.equal(ch[1].filter.frequency.value, 20000);
  assert.equal(ch[0].filter.frequency.value, 20000);
  assert.equal(ch[0].fader.gain.value, 0.25);
});

test("mixer faces forward on entry and keeps three work pads and four audio pads aligned with their channels and in bounds", () => {
  for (const [w, h] of [
    [320, 415],
    [390, 650],
    [680, 600],
    [768, 838],
    [1024, 445],
    [1280, 590],
    [1440, 745],
    [1920, 900],
  ]) {
    for (const elapsed of [0, 1.3]) {
      for (const n of [3, 4]) {
        const { front, project } = dimensions(w, h, { elapsed, deck: n === 4 });
        assert(front > 0.975);
        if (n === 4) {
          for (const y of [...effects.map((effect) => effect.y), 418]) {
            const [left] = project(fxX - fxWidth / 2 + 9, y, 32);
            const [right] = project(fxX + fxWidth / 2 - 9, y, 32);
            assert(left > project(427, y, 15)[0]);
            assert(right <= w && right - left > 44);
          }
        }
        for (let i = 0; i < n; i++) {
          const [x, y] = project(13 + ((i + 0.5) * 414) / n, 418, 15);
          assert(x > 0 && x < w && y > 60 && y < h - 15);
          const [faderX] = project(channelX(i, n), 305, 13);
          assert(Math.abs(x - faderX) < w * 0.015);
        }
      }
    }
  }
});
test("free rotation can pass the back of the case on both axes", () => {
  for (const axis of ["spin", "lift"]) {
    const face = (n) =>
      dimensions(640, 680, { elapsed: 2, [axis]: n * Math.PI }).front;
    assert(face(-1) < -0.98 && face(1) < -0.98);
    assert(face(2) > 0.98 && face(4) > 0.98);
    assert(Math.abs(nearestTurn(Math.PI * 4 + 0.44) - 0.44) < 1e-6);
  }
});

function throwFrom(points) {
  const samples = [];
  for (const [time, spin, lift = 0] of points)
    sampleRotation(samples, { spin, lift }, time);
  return releaseRotation(samples, 1000);
}

test("a slow drag, a tap, or holding still before release leaves the mixer in place", () => {
  assert.equal(
    throwFrom([
      [0, 0],
      [10, 0.02],
    ]),
    null,
  );
  assert.equal(
    throwFrom([
      [0, 0],
      [500, 1],
    ]),
    null,
  );
  assert.equal(
    throwFrom([
      [0, 0],
      [60, 1.6],
      [153, 1.6],
    ]),
    null,
  );
  const reversal = throwFrom([
    [0, 0],
    [120, 1.8],
    [170, 1.3],
    [200, 1],
  ]);
  assert.ok(reversal.yawRate < 0);
});
test("a throw carries both axes, slows smoothly and stops at a bounded angle", () => {
  const motion = throwFrom([
    [0, 0],
    [40, -0.4, 0.2],
    [80, -0.8, 0.4],
  ]);
  assert.equal(motion.yawRate, -10);
  assert.equal(motion.pitchRate, 5);
  const start = rotationAt(motion, 1000),
    first = rotationAt(motion, 1100),
    second = rotationAt(motion, 1200);
  assert.equal(start.spin, -0.8);
  assert.ok(second.spin < first.spin && second.lift > first.lift);
  assert.ok(start.spin - first.spin > first.spin - second.spin);
  const fast = throwFrom([
    [0, 0],
    [10, 3, 4],
  ]);
  assert.ok(Math.hypot(fast.yawRate, fast.pitchRate) <= 24.001);
  assert.ok(fast.duration > motion.duration && fast.duration < 2.1);
  const end = rotationAt(fast, 3200);
  assert.equal(end.done, true);
  assert.deepEqual(end, rotationAt(fast, 8500));
});
test("identical flicks travel the same distance at different sampling and refresh rates", () => {
  function flick(rate) {
    const motion = throwFrom(
      Array.from({ length: rate / 5 + 1 }, (_, i) => [
        (i * 1000) / rate,
        (i * 12) / rate,
      ]),
    );
    let pose;
    for (let frame = 0; !pose?.done; frame++) {
      assert.ok(frame < rate * 3);
      pose = rotationAt(motion, 1000 + (frame * 1000) / rate);
    }
    return pose.spin;
  }
  assert.ok(Math.abs(flick(30) - flick(120)) < 1e-6);
});
