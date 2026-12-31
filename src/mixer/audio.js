import { clip } from "./math.js";

// A quadratic taper gives more travel at low levels. Fully down is a true mute.
export const gainAt = (position) => clip(position) ** 2;
export const panAt = (position) => 2 * clip(position) - 1;
export const cutoffAt = (position) => 160 * 125 ** clip(position);
export const defaultValues = () => ({
  levels: [0.78, 0.55, 0.7, 0.64],
  pan: [0.5, 0.5, 0.5, 0.5],
  tone: [1, 1, 1, 1],
});
export function valueText(kind, n) {
  if (kind === "pan")
    return Math.abs(n - 0.5) < 0.005
      ? "Center"
      : Math.round(Math.abs(panAt(n)) * 100) + (n < 0.5 ? "% L" : "% R");
  if (kind === "tone")
    return cutoffAt(n) > 999
      ? (cutoffAt(n) / 1000).toFixed(1) + " kHz"
      : Math.round(cutoffAt(n)) + " Hz";
  return n < 0.001 ? "Mute" : (20 * Math.log10(gainAt(n))).toFixed(1) + " dB";
}

// Parallel returns keep the dry signal intact, including at 0% wet.
export function createEffects(ctx, source, output) {
  const echo = ctx.createDelay(1);
  echo.delayTime.value = 0.355;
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
      pan = ctx.createStereoPanner(),
      fader = ctx.createGain(),
      meter = ctx.createAnalyser();
    filter.type = "lowpass";
    filter.frequency.value = cutoffAt(settings.tone[i]);
    filter.Q.value = -3;
    pan.pan.value = panAt(settings.pan[i]);
    fader.gain.value = gainAt(settings.levels[i]);
    meter.fftSize = 512;
    input
      .connect(filter)
      .connect(pan)
      .connect(fader)
      .connect(meter)
      .connect(master);
    const samples = new Float32Array(meter.fftSize);
    return { input, filter, pan, fader, meter, samples };
  });
  function update(kind, i, value) {
    const { filter, pan, fader } = channels[i];
    const param = { levels: fader.gain, pan: pan.pan, tone: filter.frequency }[
      kind
    ];
    const target = { levels: gainAt, pan: panAt, tone: cutoffAt }[kind](value);
    param.setTargetAtTime(target, ctx.currentTime, 0.012);
  }
  const setEffect = createEffects(ctx, master, limiter);
  return { channels, update, setEffect };
}

export class MixerAudio {
  constructor() {
    this.values = defaultValues();
    this.fx = [0, 0, 0];
    this.pending = Array(4).fill(0);
    this.files = Array(4).fill(null);
    this.status = Array(4).fill(false);
    this.meters = [0, 0, 0, 0];
  }
  async enable() {
    if (!this.ctx) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) throw Error("Audio is unavailable in this browser.");
      this.ctx = new Context();
      this.bus = createBus(this.ctx, this.values);
      this.fx.forEach((v, i) => this.bus.setEffect(i, v));
    }
    if (this.ctx.state !== "running") await this.ctx.resume();
  }
  effect(i, v) {
    this.fx[i] = clip(v);
    this.bus?.setEffect(i, this.fx[i]);
  }
  set(kind, i, n) {
    const v = clip(n);
    this.values[kind][i] = v;
    this.bus?.update(kind, i, v);
  }
  attach(i, file) {
    this.clear(i);
    const el = new Audio();
    el.preload = "metadata";
    el.loop = true;
    this.files[i] = { el, name: file.name, url: URL.createObjectURL(file) };
    el.src = this.files[i].url;
  }
  async play(i) {
    const track = this.files[i];
    if (!track) return;
    const ticket = ++this.pending[i];
    await this.enable();
    if (ticket !== this.pending[i] || track !== this.files[i]) return;
    if (!track.source) {
      track.source = this.ctx.createMediaElementSource(track.el);
      track.source.connect(this.bus.channels[i].input);
    }
    await track.el.play();
    if (this.files[i] === track && ticket === this.pending[i])
      this.status[i] = true;
  }
  pause(i) {
    this.pending[i]++;
    this.files[i]?.el.pause();
    this.status[i] = false;
  }
  stop() {
    for (let i = 0; i < 4; i++) this.pause(i);
    this.stopTest();
  }
  clear(i) {
    const file = this.files[i];
    if (!file) return;
    this.pause(i);
    file.source?.disconnect();
    file.el.removeAttribute("src");
    file.el.load();
    URL.revokeObjectURL(file.url);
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
    this.files.forEach((_, i) => this.clear(i));
    this.ctx?.close();
  }
}
