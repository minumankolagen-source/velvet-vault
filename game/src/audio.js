// Synthesized WebAudio only — no audio files, fully offline. A low
// museum hum, soft ticks, pickup chime, suspicion sting, alarm, and a
// quiet success arpeggio. Created on the first user gesture.
export function createAudio() {
  let ctx = null, master = null, muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.5;
      master.connect(ctx.destination);
      // Room tone: two detuned low sines through a slow breathing gain.
      const humGain = ctx.createGain(); humGain.gain.value = 0.035;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.015;
      lfo.connect(lfoGain); lfoGain.connect(humGain.gain); lfo.start();
      for (const f of [55, 82.5]) {
        const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
        o.connect(humGain); o.start();
      }
      humGain.connect(master);
      return true;
    } catch { return false; }
  }

  function tone(freq, dur, type = 'sine', vol = 0.16, slideTo = null, delay = 0) {
    if (!ensure()) return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }

  return {
    unlock: ensure,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },
    step(sneak) { tone(sneak ? 90 : 70, 0.07, 'triangle', sneak ? 0.02 : 0.045, 50); },
    pebble() { tone(1400, 0.06, 'square', 0.05, 700); tone(2100, 0.09, 'sine', 0.06, 1200, 0.05); },
    pickup() { [880, 1174, 1568].forEach((f, i) => tone(f, 0.22, 'sine', 0.13, null, i * 0.07)); },
    suspicious() { tone(392, 0.18, 'triangle', 0.1, 466); },
    alarm() { for (let i = 0; i < 3; i++) tone(740, 0.22, 'sawtooth', 0.09, 520, i * 0.24); },
    levelClear() { [523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.12, null, i * 0.1)); },
    win() { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.45, 'triangle', 0.13, null, i * 0.13)); },
    denied() { tone(196, 0.16, 'square', 0.06, 147); },
  };
}
