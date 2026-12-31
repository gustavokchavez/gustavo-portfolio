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
import { dimensions } from "../src/mixer/math.js";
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
test("all pad centers remain on screen and clear of stories in portrait and landscape", () => {
  for (const [w, h] of [
    [320, 730],
    [390, 844],
    [680, 730],
    [768, 1024],
    [1024, 600],
    [1280, 720],
    [1440, 900],
    [1920, 1080],
  ]) {
    for (const mix of [0, 1])
      for (const px of [-1, 0, 1])
        for (const py of [-1, 0, 1]) {
          const { project } = dimensions(w, h, {
            mix,
            px,
            py,
            elapsed: 4,
            beat: 0,
          });
          for (let i = 0; i < 4; i++) {
            const [x, y] = project(64 + 104 * i, 418, 15);
            assert(
              x > 0 && x < w && y > 60 && y < h - 40,
              `${w}×${h} pad ${i} at ${x},${y}`,
            );
            if (mix) assert(w <= 680 ? y > 320 : x > 0.42 * w);
          }
        }
  }
});
