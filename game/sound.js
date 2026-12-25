// Small synthesised sounds. Nothing plays until the visitor turns sound on.
let ctx = null;
let out = null;
let noise = null;
let rain = null;

function boot(C) {
  ctx = C;
  out = ctx.createGain();
  out.gain.value = 0.9;
  out.connect(ctx.destination);
  noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}
function burst(freq, q, vol, len, type = "bandpass") {
  if (!ctx) return;
  const t = ctx.currentTime;
  const s = ctx.createBufferSource();
  s.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(out);
  s.start(t, Math.random());
  s.stop(t + len);
}
function tone(freq, vol, len, type = "sine", to = freq, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + len);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}
export const sfx = {
  on: false,
  // Must be called from a click.
  set(v, C = null) {
    this.on = v;
    if (v && !ctx) boot(C ?? new AudioContext());
    if (ctx?.resume) v ? ctx.resume() : ctx.suspend?.();
  },
  rain(level) {
    if (!ctx) return;
    if (!rain) {
      const s = ctx.createBufferSource();
      s.buffer = noise;
      s.loop = true;
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = 1500;
      const h = ctx.createBiquadFilter();
      h.type = "highpass";
      h.frequency.value = 260;
      rain = ctx.createGain();
      rain.gain.value = 0;
      s.connect(f).connect(h).connect(rain).connect(out);
      s.start();
    }
    rain.gain.setTargetAtTime(level, ctx.currentTime, 0.5);
  },
  step() {
    if (this.on) burst(300 + Math.random() * 160, 0.8, 0.2, 0.08);
    if (this.on) burst(2600, 0.7, 0.035, 0.12);
  },
  voice() {
    if (this.on) tone(104 + Math.random() * 34, 0.07, 0.055, "triangle");
  },
  paper() {
    if (this.on) burst(2400, 0.6, 0.12, 0.26);
  },
  stamp() {
    if (this.on) tone(130, 0.34, 0.16, "sine", 48);
    if (this.on) burst(700, 0.8, 0.16, 0.07);
  },
  clunk() {
    if (this.on) tone(210, 0.24, 0.1, "square", 70);
    if (this.on) burst(1700, 1.2, 0.2, 0.05);
  },
  thunder() {
    if (!this.on || !ctx) return;
    // a low roll that comes and goes
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(240, t);
    f.frequency.exponentialRampToValueAtTime(60, t + 5);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.5, t + 0.25);
    g.gain.linearRampToValueAtTime(0.2, t + 0.9);
    g.gain.linearRampToValueAtTime(0.42, t + 1.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 5.2);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random());
    s.stop(t + 5.3);
  },
  jump() {
    if (this.on) tone(190, 0.09, 0.16, "triangle", 380);
  },
  land() {
    if (this.on) burst(900, 0.6, 0.16, 0.18);
    if (this.on) tone(110, 0.16, 0.09, "sine", 60);
  },
  pick() {
    if (this.on) [784, 988, 1319].forEach((f, i) => tone(f, 0.07, 0.16, "triangle", f, i * 0.07));
  },
  ring() {
    if (!this.on) return;
    for (let i = 0; i < 9; i++) tone(i % 2 ? 1180 : 1420, 0.05, 0.05, "triangle", i % 2 ? 1180 : 1420, i * 0.045);
  },
};
