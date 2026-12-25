// Small synthesised sounds for Hands Off. Silent until the player turns them
// on, and the audio engine is not even created before that.
export function createSound() {
  let context = null,
    on = false;
  function tone(
    frequency,
    { at = 0, length = 0.07, volume = 0.05, type } = {},
  ) {
    if (!on || !context) return;
    const start = context.currentTime + at;
    const oscillator = context.createOscillator(),
      gain = context.createGain();
    oscillator.type = type ?? "square";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length);
  }
  const tune = (notes, step, options) =>
    notes.forEach((note, index) =>
      tone(note, { ...options, at: index * step }),
    );
  return {
    get on() {
      return on;
    },
    toggle() {
      on = !on;
      if (on) {
        context ??= new (window.AudioContext ?? window.webkitAudioContext)();
        context.resume();
        tune([523, 784], 0.08);
      }
      return on;
    },
    // Keys further right sound higher, so the walk can be followed by ear.
    step: (key) => tone(190 + (key % 10) * 24, { length: 0.04, volume: 0.03 }),
    yes: () => tune([659, 988], 0.06, { length: 0.1 }),
    bump: () => tone(90, { length: 0.16, type: "sawtooth" }),
    sleep: (waves) =>
      tune(
        Array.from({ length: Math.min(waves, 14) }, (_, i) => 880 - i * 40),
        0.07,
        { type: "sine", length: 0.12 },
      ),
    refuse: () => tone(140, { length: 0.12 }),
    lost: () => tune([330, 262, 196], 0.12, { length: 0.14 }),
    home: () => tune([523, 659, 784, 1047], 0.09, { length: 0.14 }),
  };
}
