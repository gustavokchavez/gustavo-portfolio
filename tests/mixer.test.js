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
} from "../src/mixer/audio.js";
import { dimensions, nearestTurn } from "../src/mixer/math.js";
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
  assert.equal(ch[0].filter.frequency.value, 20000);
  assert.equal(ch[0].fader.gain.value, 0.25);
});

test("mixer faces forward on entry and keeps three navigation pads or four play pads in bounds", () => {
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
      const { front, project } = dimensions(w, h, { elapsed });
      assert(front > 0.975);
      for (const n of [3, 4])
        for (let i = 0; i < n; i++) {
          const [x, y] = project(13 + ((i + 0.5) * 414) / n, 418, 15);
          assert(x > 0 && x < w && y > 60 && y < h - 15);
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
