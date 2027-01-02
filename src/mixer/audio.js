import { clip } from "./math.js";
import { audioPath, records, cycle, bpm } from "./library.js";

// A quadratic taper gives more travel at low levels. Fully down is a true mute.
export const gainAt = (position) => clip(position) ** 2;
export const panAt = (position) => 2 * clip(position) - 1;
// A DJ filter sweeps from low-pass through neutral at noon to high-pass.
// Keep both filters connected so crossing noon never switches audio nodes.
export const cutoffAt = (position) => 160 * 125 ** clip(2 * position);
export const highpassAt = (position) =>
  20 * (301 ** clip(2 * position - 1) - 1);
export const defaultValues = () => ({
  levels: [0.78, 0.55, 0.7, 0.64],
  pan: [0.5, 0.5, 0.5, 0.5],
  tone: [0.5, 0.5, 0.5, 0.5],
  fx: [0, 0, 0],
});
export function valueText(kind, n) {
  if (kind === "fx") return Math.round(n * 100) + "%";
  if (kind === "pan")
    return Math.abs(n - 0.5) < 0.005
      ? "Center"
      : Math.round(Math.abs(panAt(n)) * 100) + (n < 0.5 ? "% L" : "% R");
  if (kind === "tone") {
    if (n === 0.5) return "Open";
    const low = n < 0.5;
    const hz = low ? cutoffAt(n) : highpassAt(n);
    return (
      (low ? "LP " : "HP ") +
      (hz >= 1000
        ? (hz / 1000).toFixed(1) + " kHz"
        : Math.max(1, Math.round(hz)) + " Hz")
    );
  }
  return n < 0.001 ? "Mute" : (20 * Math.log10(gainAt(n))).toFixed(1) + " dB";
}

// Parallel returns keep the dry signal intact, including at 0% wet.
export function createEffects(ctx, source, output) {
  const echo = ctx.createDelay(1);
  echo.delayTime.value = 45 / bpm; // Dotted eighth at the library tempo
  const feedback = ctx.createGain();
  feedback.gain.value = 0.38;
  echo.connect(feedback).connect(echo);
  const room = ctx.createConvolver();
  const impulse = ctx.createBuffer(
    2,
    Math.round(1.35 * ctx.sampleRate),
    ctx.sampleRate,
  );
  for (let k = 0; k < 2; k++) {
    const channel = impulse.getChannelData(k);
    for (let j = 0; j < channel.length; j++)
      channel[j] = (2 * Math.random() - 1) * (1 - j / channel.length) ** 3;
  }
  room.buffer = impulse;
  const drive = ctx.createWaveShaper();
  drive.curve = Float32Array.from(
    { length: 4097 },
    (_, i) => Math.tanh((i / 2048 - 1) * 7) * 0.26,
  );
  drive.oversample = "2x";
  const sends = [echo, room, drive].map((fx) => {
    const wet = ctx.createGain();
    wet.gain.value = 0;
    source.connect(fx).connect(wet).connect(output);
    return wet;
  });
  return (i, level) =>
    sends[i].gain.setTargetAtTime(clip(level), ctx.currentTime, 0.02);
}
export function createBus(ctx, settings) {
  const master = ctx.createGain();
  master.gain.value = 0.45;
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -8;
  limiter.ratio.value = 12;
  master.connect(limiter).connect(ctx.destination);
  const channels = settings.levels.map((_, i) => {
    const input = ctx.createGain(),
      filter = ctx.createBiquadFilter(),
      highpass = ctx.createBiquadFilter(),
      pan = ctx.createStereoPanner(),
      fader = ctx.createGain(),
      meter = ctx.createAnalyser();
    filter.type = "lowpass";
    filter.frequency.value = cutoffAt(settings.tone[i]);
    filter.Q.value = -3;
    highpass.type = "highpass";
    highpass.frequency.value = highpassAt(settings.tone[i]);
    highpass.Q.value = -3;
    pan.pan.value = panAt(settings.pan[i]);
    fader.gain.value = gainAt(settings.levels[i]);
    meter.fftSize = 512;
    input
      .connect(filter)
      .connect(highpass)
      .connect(pan)
      .connect(fader)
      .connect(meter)
      .connect(master);
    const samples = new Float32Array(meter.fftSize);
    return { input, filter, highpass, pan, fader, meter, samples };
  });
  function update(kind, i, value) {
    const { filter, highpass, pan, fader } = channels[i];
    const set = (param, target) =>
      param.setTargetAtTime(target, ctx.currentTime, 0.012);
    if (kind === "tone") {
      set(filter.frequency, cutoffAt(value));
      set(highpass.frequency, highpassAt(value));
    } else if (kind === "pan") set(pan.pan, panAt(value));
    else set(fader.gain, gainAt(value));
  }
  const setEffect = createEffects(ctx, master, limiter);
  return { channels, update, setEffect };
}

export class MixerAudio {
  constructor() {
    this.values = defaultValues();
    this.pending = Array(4).fill(0);
    this.files = [...records];
    this.loading = Array(4).fill(false);
    this.library = new Map();
    this.cues = Array(4).fill(null);
    this.origin = null;
    this.offset = 0;
    this.abort = new AbortController();

    this.status = Array(4).fill(false);
    this.meters = [0, 0, 0, 0];
  }
  // Ask supporting browsers to treat intentional playback as music. Leave the
  // system's audio policy alone during preload and after the last voice stops.
  playbackSession(active) {
    try {
      const session = globalThis.window?.navigator?.audioSession;
      if (!session) return;
      if (active && this.previousType === undefined) {
        const previous = session.type;
        session.type = "playback";
        this.previousType = previous;
      } else if (!active && this.previousType !== undefined) {
        const previous = this.previousType;
        this.previousType = undefined;
        if (session.type === "playback") session.type = previous;
      }
    } catch {
      // Some browsers expose the API but restrict changes to the session.
    }
  }
  releaseIfIdle() {
    if (!this.loading.some(Boolean) && !this.status.some(Boolean) && !this.test)
      this.playbackSession(false);
  }
  async enable() {
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) throw Error("Audio is unavailable in this browser.");
      this.ctx = new Context();
      this.bus = createBus(this.ctx, this.values);
      this.values.fx.forEach((v, i) => this.bus.setEffect(i, v));
    }
    if (this.ctx.state !== "running") await this.ctx.resume();
  }
  set(kind, i, n) {
    const v = clip(n);
    this.values[kind][i] = v;
    if (kind === "fx") this.bus?.setEffect(i, v);
    else this.bus?.update(kind, i, v);
  }
  reset() {
    this.stop();
    this.offset = 0;
    this.meters.fill(0);
    for (const file of this.files) {
      if (file.el) file.el.currentTime = 0;
    }
    for (const [kind, defaults] of Object.entries(defaultValues()))
      defaults.forEach((v, i) => this.set(kind, i, v));
  }
  attach(i, file) {
    this.clear(i);
    const el = new Audio();
    el.preload = "metadata";
    el.loop = true;
    this.files[i] = { el, name: file.name, url: URL.createObjectURL(file) };
    el.src = this.files[i].url;
  }
  // Warm compressed audio only. Nothing opens the speakers until the user taps Play.
  preload() {
    if (typeof globalThis.window?.fetch !== "function") return;
    for (const record of records) this.read(record).catch(() => {});
  }
  read(record) {
    if (!this.library.has(record)) {
      const pending = window
        .fetch(audioPath(record), { signal: this.abort.signal })
        .then(async (response) => {
          if (!response.ok) throw Error("Recording not available");
          const data = await response.arrayBuffer();
          if (data.byteLength !== record.bytes)
            throw Error("Incomplete recording");
          return data;
        })
        .catch((error) => {
          this.library.delete(record);
          throw error;
        });
      this.library.set(record, pending);
    }
    return this.library.get(record);
  }
  position(time) {
    return this.origin === null
      ? this.offset
      : Math.max(0, time - this.origin) % cycle;
  }
  startRecord(i, record, buffer) {
    const ctx = this.ctx;
    if (buffer.duration < record.start + record.seconds)
      throw Error("Incomplete loop");
    const source = ctx.createBufferSource(),
      fade = ctx.createGain();
    const time = ctx.currentTime + 0.022;
    // Every record is 32 bars. Joining at the current phrase keeps decks locked,
    // even when fetching or decoding completes at different times.
    const rate = record.seconds / cycle;
    const phase = this.position(time);
    if (this.origin === null) this.origin = time - phase;
    source.buffer = buffer;
    source.loop = true;
    source.loopStart = record.start;
    source.loopEnd = record.start + record.seconds;
    source.playbackRate.value = rate;
    fade.gain.setValueAtTime(0, time);
    fade.gain.linearRampToValueAtTime(1, time + 0.014);
    source.connect(fade).connect(this.bus.channels[i].input);
    source.onended = () => {
      source.disconnect();
      fade.disconnect();
    };
    source.start(time, record.start + phase * rate);
    this.cues[i] = { source, fade };
  }
  async play(i) {
    const track = this.files[i];
    if (!track || this.loading[i] || this.status[i]) return;
    const ticket = ++this.pending[i];
    const valid = () => ticket === this.pending[i] && track === this.files[i];
    this.loading[i] = true;
    this.playbackSession(true);
    this.onChange?.();
    try {
      await this.enable();
      if (!valid()) return;
      if (track.id) {
        const bytes = await this.read(track);
        if (!valid()) return;
        // decodeAudioData takes ownership of its input. Keep the compressed copy for replays.
        const buffer = await this.ctx.decodeAudioData(bytes.slice(0));
        if (!valid()) return;
        this.startRecord(i, track, buffer);
      } else {
        if (!track.source) {
          track.source = this.ctx.createMediaElementSource(track.el);
          track.source.connect(this.bus.channels[i].input);
        }
        await track.el.play();
      }
      if (valid()) this.status[i] = true;
    } catch (error) {
      if (valid()) throw error;
    } finally {
      if (valid()) {
        this.loading[i] = false;
        this.releaseIfIdle();
        this.onChange?.();
      }
    }
  }
  pause(i) {
    this.pending[i]++;
    this.loading[i] = false;
    const voice = this.cues[i];
    if (voice) {
      const t = this.ctx.currentTime;
      voice.fade.gain.cancelScheduledValues(t);
      voice.fade.gain.setTargetAtTime(0, t, 0.005);
      voice.source.stop(t + 0.035);
      this.cues[i] = null;
      if (!this.cues.some(Boolean)) {
        this.offset = this.position(t);
        this.origin = null;
      }
    }
    this.files[i]?.el?.pause();
    this.status[i] = false;
    this.releaseIfIdle();
  }
  stop() {
    for (let i = 0; i < 4; i++) this.pause(i);
    this.stopTest();
    this.releaseIfIdle();
  }
  restore(i) {
    this.clear(i);
    this.files[i] = records[i];
  }
  clear(i) {
    const file = this.files[i];
    this.pause(i);
    if (file?.el) {
      file.source?.disconnect();
      file.el.removeAttribute("src");
      file.el.load();
      URL.revokeObjectURL(file.url);
    }
    this.files[i] = null;
  }
  stopTest() {
    if (this.test) {
      this.test.disconnect();
      this.test = null;
    }
  }
  // A short, quiet reference tone for checking one channel without a file.
  async check(i) {
    await this.enable();
    const t = this.ctx.currentTime;
    this.stopTest();
    const osc = this.ctx.createOscillator(),
      gain = this.ctx.createGain();
    osc.frequency.value = 440;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.1, t + 0.03);
    gain.gain.setValueAtTime(0.1, t + 2.92);
    gain.gain.linearRampToValueAtTime(0, t + 3);
    osc.connect(gain).connect(this.bus.channels[i].input);
    this.test = gain;
    osc.onended = () => {
      gain.disconnect();
      if (gain === this.test) {
        this.test = null;
        this.onChange?.();
      }
    };
    osc.start(t);
    osc.stop(t + 3);
  }
  measure() {
    this.bus?.channels.forEach(({ samples, meter }, i) => {
      meter.getFloatTimeDomainData(samples);
      let peak = 0;
      for (const v of samples) peak = Math.max(peak, Math.abs(v));
      const vu = clip(1 + Math.log10(Math.max(0.0001, peak)) / 3);
      this.meters[i] = Math.max(vu, this.meters[i] * 0.77);
    });
    return this.meters;
  }
  dispose() {
    this.stop();
    this.abort.abort();
    this.library.clear();
    this.files.forEach((_, i) => this.clear(i));
    this.ctx?.close();
  }
}
