// Tiny synthesized sounds (WebAudio oscillators, no audio files): a pluck for
// planting, a splash for watering, a chime for harvest, a coin arpeggio for a
// sale. The context is created lazily on the first user gesture; headless
// runs never touch it.
export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function note(freq, at, dur, type, gain) {
    const ac = ensure();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(0, ac.currentTime + at);
    g.gain.linearRampToValueAtTime(gain, ac.currentTime + at + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + at + dur);
    osc.connect(g);
    g.connect(ac.destination);
    osc.start(ac.currentTime + at);
    osc.stop(ac.currentTime + at + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    play(name) {
      if (name === 'plant') note(392, 0, 0.18, 'triangle', 0.12);
      else if (name === 'water') {
        note(660, 0, 0.1, 'sine', 0.08);
        note(520, 0.07, 0.12, 'sine', 0.08);
        note(440, 0.14, 0.14, 'sine', 0.08);
      } else if (name === 'harvest') {
        note(523, 0, 0.12, 'triangle', 0.12);
        note(784, 0.08, 0.2, 'triangle', 0.12);
      } else if (name === 'sell') {
        note(880, 0, 0.1, 'square', 0.06);
        note(1174, 0.08, 0.1, 'square', 0.06);
        note(1568, 0.16, 0.22, 'square', 0.06);
      } else if (name === 'fail') note(160, 0, 0.16, 'sawtooth', 0.05);
      else if (name === 'sleep') {
        note(330, 0, 0.3, 'sine', 0.08);
        note(262, 0.2, 0.4, 'sine', 0.08);
      } else if (name === 'win') {
        [523, 659, 784, 1046].forEach((f, i) => note(f, i * 0.12, 0.3, 'triangle', 0.12));
      }
    },
  };
}
