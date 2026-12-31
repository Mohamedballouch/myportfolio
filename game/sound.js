// Small synthesised sounds. Nothing plays until the visitor turns sound on.
import { play } from "./music.js";

let ctx = null;
let out = null;
let noise = null;
let rain = null;
let motor = null;
let tram = null;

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
  music(state) {
    if (this.on && ctx) play(ctx, out, state);
  },
  // an old door on its hinges
  door() {
    if (!this.on) return;
    burst(1300, 2, 0.16, 0.05);
    for (let i = 0; i < 7; i++) tone(210 + i * 17 + Math.random() * 30, 0.012, 0.16, "sawtooth", 250 + i * 20, 0.16 + i * 0.1);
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
  // the taxi: revs and load from 0 to 1, slide for the tyres. Call with null to switch off.
  engine(revs, load = 0, slide = 0) {
    if (!ctx || (revs === null && !motor)) return;
    if (!motor) {
      const level = ctx.createGain();
      level.gain.value = 0;
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.Q.value = 1.2;
      const parts = [["sawtooth", 1, 0.5], ["square", 0.5, 0.5], ["triangle", 2.01, 0.25]].map(([type, by, vol]) => {
        const o = ctx.createOscillator();
        o.type = type;
        const g = ctx.createGain();
        g.gain.value = vol;
        o.connect(g).connect(f);
        o.start();
        return [o, by];
      });
      f.connect(level).connect(out);
      const s = ctx.createBufferSource();
      s.buffer = noise;
      s.loop = true;
      const band = ctx.createBiquadFilter();
      band.type = "bandpass";
      band.frequency.value = 1900;
      band.Q.value = 0.8;
      const wet = ctx.createGain();
      wet.gain.value = 0;
      s.connect(band).connect(wet).connect(out);
      s.start();
      motor = { level, f, parts, wet };
    }
    const t = ctx.currentTime;
    const on = revs !== null && this.on;
    for (const [o, by] of motor.parts) o.frequency.setTargetAtTime((38 + (revs ?? 0) * 92) * by, t, 0.07);
    motor.f.frequency.setTargetAtTime(170 + (revs ?? 0) * 420 + load * 260, t, 0.08);
    motor.level.gain.setTargetAtTime(on ? 0.05 + load * 0.05 : 0, t, on ? 0.08 : 0.2);
    motor.wet.gain.setTargetAtTime(on ? revs * 0.03 + slide * 0.09 : 0, t, 0.08);
  },
  // a foot, a pair of gloves, a net
  ball(what) {
    if (!this.on) return;
    if (what === "kick") {
      tone(150, 0.3, 0.12, "sine", 55);
      burst(420, 0.8, 0.22, 0.07);
    } else if (what === "save") {
      tone(120, 0.2, 0.1, "sine", 70);
      burst(700, 1.4, 0.3, 0.09);
    } else {
      burst(2400, 0.6, 0.16, 0.34);
      tone(659, 0.05, 0.5, "triangle", 659, 0.16);
      tone(988, 0.05, 0.7, "triangle", 988, 0.3);
    }
  },
  // a flock going up
  wings() {
    if (!this.on) return;
    for (let i = 0; i < 9; i++) setTimeout(() => burst(620 + (i % 3) * 240, 0.9, 0.12 * (1 - i / 11), 0.07), i * 58 + (i % 2) * 14);
  },
  // two notes, and the doors slide
  doors() {
    if (!this.on) return;
    tone(988, 0.05, 0.5, "sine", 984);
    tone(784, 0.05, 0.7, "sine", 780, 0.26);
    burst(900, 0.6, 0.05, 0.7);
  },
  // the tram: a hum that climbs with the speed, and a knock at every joint in the rail
  rails(v, way) {
    if (!ctx || (!tram && !v)) return;
    if (!tram) {
      const level = ctx.createGain();
      level.gain.value = 0;
      const parts = [1, 2.02, 3.01].map((by, i) => {
        const o = ctx.createOscillator();
        o.type = "sine";
        const g = ctx.createGain();
        g.gain.value = [0.6, 0.25, 0.12][i];
        o.connect(g).connect(level);
        o.start();
        return [o, by];
      });
      level.connect(out);
      tram = { level, parts, joint: 0 };
    }
    const t = ctx.currentTime;
    for (const [o, by] of tram.parts) o.frequency.setTargetAtTime((62 + v * 150) * by, t, 0.1);
    tram.level.gain.setTargetAtTime(this.on ? Math.min(1, v * 3) * 0.05 : 0, t, 0.15);
    const joint = Math.floor(way / 12);
    if (joint !== tram.joint && v > 0.1) {
      burst(240, 1, 0.13, 0.08);
      setTimeout(() => this.on && burst(210, 1, 0.1, 0.08), 130);
    }
    tram.joint = joint;
  },
  horn(short = false) {
    if (!this.on) return;
    for (const d of short ? [0, 0.17] : [0]) for (const f of [392, 494]) tone(f, 0.055, short ? 0.11 : 0.42, "square", f, d);
  },
  // a firework opening far away: the thump, then the crackle
  bang(near = 1) {
    if (!this.on) return;
    tone(78, 0.16 * near, 0.6, "sine", 34);
    burst(420, 0.6, 0.12 * near, 0.5, "lowpass");
    for (let i = 0; i < 5; i++) setTimeout(() => this.on && burst(3400 + i * 350, 1.6, 0.018 * near, 0.09), 520 + i * 95);
  },
  bump(hard) {
    if (!this.on) return;
    tone(92, 0.12 + hard * 0.2, 0.18, "sine", 40);
    burst(900, 0.7, 0.08 + hard * 0.16, 0.12);
  },
  bell() {
    if (!this.on) return;
    for (const d of [0, 0.24]) {
      tone(1568, 0.09, 0.5, "sine", 1560, d);
      tone(3140, 0.03, 0.22, "sine", 3130, d);
    }
  },
  // the water seller's hand bell
  brass() {
    if (!this.on) return;
    for (let i = 0; i < 9; i++) {
      tone(2093 + (i % 2) * 60, 0.028, 0.16, "sine", 2080, i * 0.14);
      tone(5230, 0.01, 0.08, "sine", 5200, i * 0.14);
    }
  },
  // something for the bag
  find() {
    if (!this.on) return;
    [587, 740, 880, 1175].forEach((f, i) => tone(f, 0.06, 0.34, "triangle", f, i * 0.085));
  },
  gulls() {
    if (!this.on) return;
    for (let i = 0; i < 5; i++) tone(900 + (i % 2) * 180, 0.045, 0.2, "sawtooth", 620, 0.05 + i * 0.23);
  },
  ring() {
    if (!this.on) return;
    for (let i = 0; i < 9; i++) tone(i % 2 ? 1180 : 1420, 0.05, 0.05, "triangle", i % 2 ? 1180 : 1420, i * 0.045);
  },
};
