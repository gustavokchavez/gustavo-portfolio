import test from "node:test";
import assert from "node:assert/strict";
import { MixerAudio, defaultValues } from "../src/mixer/audio.js";
import { records, cycle, audioPath } from "../src/mixer/library.js";

function rig() {
  const audio = new MixerAudio();
  const node = () => ({
    connect(to) {
      return to;
    },
    disconnect() {},
  });
  audio.enable = async () => {};
  audio.read = async (record) => new ArrayBuffer(record.bytes);
  audio.ctx = {
    currentTime: 0,
    createBufferSource: () => ({
      ...node(),
      playbackRate: {},
      start(time, offset) {
        Object.assign(this, { time, offset });
      },
      stop() {
        this.onended();
      },
    }),
    createGain: () => ({
      ...node(),
      gain: {
        setValueAtTime() {},
        linearRampToValueAtTime() {},
        cancelScheduledValues() {},
        setTargetAtTime() {},
      },
    }),
    decodeAudioData: async () => ({ duration: 64 }),
  };
  audio.bus = {
    channels: records.map(() => ({ input: node() })),
    update() {},
    setEffect() {},
  };
  return audio;
}
test("opening the mixer warms each asset once without creating an audio context", async (t) => {
  const audio = new MixerAudio(),
    calls = [];
  globalThis.window = {
    fetch: async (url) => {
      calls.push(url);
      const track = records.find((r) => audioPath(r) === url);
      return {
        ok: true,
        arrayBuffer: async () => new ArrayBuffer(track.bytes),
      };
    },
  };
  t.after(() => {
    delete globalThis.window;
  });
  audio.preload();
  audio.preload();
  await Promise.all(records.map((r) => audio.read(r)));
  assert.equal(audio.ctx, undefined);
  assert.deepEqual(calls, records.map(audioPath));
  assert.deepEqual(audio.status, [false, false, false, false]);
  audio.dispose();
});
test("all four loops start at the current phase and keep time across wraps and pauses", async () => {
  const audio = rig();
  for (const [i, record] of records.entries()) {
    audio.ctx.currentTime = i * (cycle + 2.5);
    await audio.play(i);
    const { source } = audio.cues[i];
    assert(source.loop);
    assert.equal(source.loopStart, record.start);
    assert(
      Math.abs(
        (source.loopEnd - source.loopStart) / source.playbackRate.value - cycle,
      ) < 1e-7,
    );
    assert(
      Math.abs(
        (source.offset - source.loopStart) / source.playbackRate.value -
          i * 2.5,
      ) < 1e-6,
    );
  }
  audio.ctx.currentTime += 3;
  audio.stop();
  const position = audio.offset;
  assert.equal(audio.status.some(Boolean), false);
  audio.ctx.currentTime += 80;
  await audio.play(2);
  const { source } = audio.cues[2];
  assert(
    Math.abs(
      (source.offset - source.loopStart) / source.playbackRate.value - position,
    ) < 1e-6,
  );
});
test("media playback is requested on play and released after the last channel stops", async (t) => {
  const audio = rig();
  const session = { type: "auto" };
  globalThis.window = { navigator: { audioSession: session } };
  t.after(() => {
    delete globalThis.window;
  });
  audio.preload();
  assert.equal(session.type, "auto");
  audio.enable = async () => assert.equal(session.type, "playback");
  await audio.play(0);
  await audio.play(1);
  audio.pause(0);
  assert.equal(session.type, "playback");
  audio.stop();
  assert.equal(session.type, "auto");
  audio.enable = async () => {
    throw Error("Audio unavailable");
  };
  await assert.rejects(audio.play(2), /Audio unavailable/);
  assert.equal(session.type, "auto");
  // A read-only session must not prevent a normal playback attempt.
  Object.freeze(session);
  audio.enable = async () => {};
  await audio.play(0);
  assert.equal(audio.status[0], true);
});
test("reset stops channels, restores controls and starts playback from the beginning", async () => {
  const audio = rig();
  await audio.play(0);
  audio.ctx.currentTime = 9;
  audio.set("fx", 1, 0.8);
  audio.set("levels", 2, 0);
  audio.set("tone", 1, 0.2);
  audio.set("pan", 0, 0);
  audio.reset();
  assert.deepEqual(audio.values, defaultValues());
  assert.equal(audio.status.some(Boolean), false);
  assert.equal(audio.origin, null);
  assert.equal(audio.offset, 0);
  await audio.play(0);
  assert.equal(audio.cues[0].source.offset, records[0].start);
});
test("pause while decoding prevents an unexpected delayed start", async () => {
  const audio = rig();
  let release;
  audio.ctx.decodeAudioData = () =>
    new Promise((r) => {
      release = r;
    });
  const pending = audio.play(0);
  await new Promise((r) => setImmediate(r));
  assert.equal(audio.loading[0], true);
  audio.stop();
  release({ duration: 64 });
  await pending;
  assert.equal(audio.loading[0], false);
  assert.equal(audio.cues[0], null);
  assert.equal(audio.status[0], false);
});
test("local audio files replace the preset and can be released and restored", (t) => {
  const audio = rig();
  const url = URL.createObjectURL,
    revoke = URL.revokeObjectURL;
  let removed = false;
  globalThis.Audio = class {
    pause() {}
    removeAttribute() {}
    load() {}
  };
  URL.createObjectURL = () => "blob:test";
  URL.revokeObjectURL = () => {
    removed = true;
  };
  t.after(() => {
    URL.createObjectURL = url;
    URL.revokeObjectURL = revoke;
    delete globalThis.Audio;
  });
  audio.attach(2, { name: "mine.wav" });
  assert.equal(audio.files[2].name, "mine.wav");
  assert.equal(audio.files[2].el.loop, true);
  audio.files[2].el.currentTime = 16;
  audio.reset();
  assert.equal(audio.files[2].name, "mine.wav");
  assert.equal(audio.files[2].el.currentTime, 0);
  assert.equal(removed, false);
  audio.restore(2);
  assert.equal(audio.files[2], records[2]);
  assert.equal(removed, true);
});
test("failed requests can be retried without permanently caching a bad response", async (t) => {
  const audio = new MixerAudio();
  let n = 0;
  globalThis.window = {
    fetch: async () => ({
      ok: true,
      arrayBuffer: async () =>
        new ArrayBuffer(++n === 1 ? 5 : records[0].bytes),
    }),
  };
  t.after(() => {
    delete globalThis.window;
  });
  await assert.rejects(audio.read(records[0]), /Incomplete recording/);
  const buffer = await audio.read(records[0]);
  assert.equal(buffer.byteLength, records[0].bytes);
});
