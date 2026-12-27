// The music of the street, played live: a slow bass, brushes and an oud. By night it is in the Hijaz mode, and at sunrise
// the same band moves to a major key. From the street it sounds as if it comes through a wall; an open door lets it out.
import { rand } from "./city-kit.js";

const BEAT = 60 / 72;
const hz = (n) => 440 * 2 ** ((n - 69) / 12);
// eight bars each: the root of every bar, and the notes the oud may use, from D
export const NIGHT = { roots: [38, 38, 39, 38, 43, 43, 39, 38], scale: [62, 63, 66, 67, 69, 70, 72, 74, 75, 78], third: [4, 4, 4, 4, 3, 3, 4, 4] };
export const DAWN = { roots: [38, 43, 45, 38, 43, 38, 45, 38], scale: [62, 64, 66, 69, 71, 74, 76, 78, 81, 83], third: [4, 4, 4, 4, 4, 4, 4, 4] };

let wires = null;
function connect(ctx, out) {
  const r = rand(5);
  const hush = ctx.createBiquadFilter();
  hush.type = "lowpass";
  hush.frequency.value = 900;
  hush.Q.value = 0.4;
  const level = ctx.createGain();
  level.gain.value = 0.5;
  // a short, dark room
  const n = Math.floor(ctx.sampleRate * 1.6);
  const echo = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = echo.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) d[i] = low += ((r() * 2 - 1) * (1 - i / n) ** 3 - low) * 0.32;
  }
  const hall = ctx.createConvolver();
  hall.buffer = echo;
  const wet = ctx.createGain();
  wet.gain.value = 0.3;
  level.connect(hush);
  level.connect(hall).connect(wet).connect(hush);
  hush.connect(out);
  const hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const h = hiss.getChannelData(0);
  for (let i = 0; i < h.length; i++) h[i] = r() * 2 - 1;
  wires = { ctx, level, hush, hiss, strings: new Map(), r, next: 0, beat: 0, at: 4, tune: [] };
}
// a plucked string: a burst of noise going round a loop that softens it a little on every turn
function string(note) {
  const { ctx, strings, r } = wires;
  if (!strings.has(note)) {
    const rate = ctx.sampleRate;
    const n = Math.floor(rate * 1.7);
    const b = ctx.createBuffer(1, n, rate);
    const d = b.getChannelData(0);
    const loop = rate / hz(note) - 0.5;
    const p = Math.floor(loop);
    const f = loop - p;
    for (let i = 0; i <= p; i++) d[i] = (r() * 2 - 1) * 0.5;
    for (let k = 0; k < 2; k++) for (let i = 1; i <= p; i++) d[i] = (d[i] + d[i - 1]) / 2;
    for (let i = p + 2; i < n; i++) {
      const a = d[i - p] * (1 - f) + d[i - p - 1] * f;
      const c = d[i - p - 1] * (1 - f) + (d[i - p - 2] ?? 0) * f;
      d[i] = (a + c) * 0.4975;
    }
    let top = 0;
    for (const v of d) top = Math.max(top, Math.abs(v));
    for (let i = 0; i < n; i++) d[i] *= (0.8 / top) * Math.min(1, (n - i) / (rate * 0.2));
    strings.set(note, b);
  }
  return strings.get(note);
}
function pluck(note, t, vol) {
  const s = wires.ctx.createBufferSource();
  s.buffer = string(note);
  const g = wires.ctx.createGain();
  g.gain.value = vol;
  s.connect(g).connect(wires.level);
  s.start(t);
}
function voice(type, note, t, len, vol, attack, cut) {
  const { ctx, level } = wires;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.value = hz(note);
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = cut;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(f).connect(g).connect(level);
  o.start(t);
  o.stop(t + len + 0.02);
}
function brush(t, len, vol) {
  const { ctx, level, hiss, r } = wires;
  const s = ctx.createBufferSource();
  s.buffer = hiss;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 3800;
  f.Q.value = 0.5;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f).connect(g).connect(level);
  s.start(t, r() * 0.4);
  s.stop(t + len);
}
// two bars of melody: small steps along the mode, ending on a note of the chord
function phrase(key, bar) {
  const { r } = wires;
  const notes = [];
  const last = key.scale.length - 1;
  for (let at = r() < 0.5 ? 0 : 0.67; at < 6; ) {
    const len = [0.33, 0.67, 1, 1, 1.67][Math.floor(r() * 5)];
    wires.at = Math.max(0, Math.min(last, wires.at + [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)]));
    notes.push([at, key.scale[wires.at]]);
    at += len;
  }
  const root = key.roots[(bar + 1) % 8] % 12;
  let end = wires.at;
  for (let i = 0; i <= last; i++) if ([0, 7].includes((key.scale[i] - root + 120) % 12) && (Math.abs(i - wires.at) < Math.abs(end - wires.at) || (key.scale[end] - root + 120) % 7)) end = i;
  wires.at = end;
  notes.push([6, key.scale[end]]);
  return notes;
}
function beat(t, i, hour) {
  const { r } = wires;
  const key = hour > 0.5 ? DAWN : NIGHT;
  const bar = Math.floor(i / 4);
  const q = i % 4;
  const root = key.roots[bar % 8];
  const third = key.third[bar % 8];
  const to = key.roots[(bar + 1) % 8];
  // the bass walks to the next root
  const walk = [root, root + 7, root + 12, to === root ? root + 7 : to + (r() < 0.5 ? 1 : -1)][q];
  if (hour < 0.5 || q % 2 === 0) {
    voice("triangle", walk, t, BEAT * 1.05, 0.34, 0.012, 520);
    voice("sine", walk, t, BEAT * 0.9, 0.2, 0.008, 900);
  }
  brush(t, q % 2 ? 0.34 : 0.2, (q % 2 ? 0.075 : 0.035) * (1 - hour * 0.6));
  if (q % 2) brush(t + BEAT * 0.67, 0.12, 0.03 * (1 - hour * 0.6));
  if (q === 0) for (const n of [12, 12 + third, 19]) voice("sine", root + n + 12, t, BEAT * 4.3, 0.045, 0.9, 1400);
  // two bars of oud, then two bars to listen to the rain
  if (i % 16 === 8) wires.tune = phrase(key, bar);
  if (i % 16 === 8) for (const [at, n] of wires.tune) pluck(n, t + at * BEAT + r() * 0.012, 0.5 + r() * 0.2);
}
// Called on every picture; writes a little more than a second ahead.
export function play(ctx, out, { hour = 0, open = 0, until = ctx.currentTime + 1.2 } = {}) {
  if (wires?.ctx !== ctx) connect(ctx, out);
  const now = ctx.currentTime;
  // one string at a time, well before the first tune, so that no picture has to wait
  const more = [...NIGHT.scale, ...DAWN.scale].find((n) => !wires.strings.has(n));
  if (more) string(more);
  wires.hush.frequency.setTargetAtTime(900 + Math.max(hour, open) * 5200, now, 0.5);
  if (wires.next < now) wires.next = now + 0.15;
  while (wires.next < until) {
    beat(wires.next, wires.beat++, hour);
    wires.next += BEAT;
  }
}
