// Synthesised sound only: every effect is built with WebAudio oscillators
// and filtered noise, so the game ships no audio files and needs no
// network. The context is created lazily on the first user gesture.
export function createSound() {
  let ctx = null;
  let muted = false;
  let crowdGain = null;
  let crowdLevel = 0.015;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    const bufferSize = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = crowdLevel;
    source.connect(filter).connect(crowdGain).connect(ctx.destination);
    source.start();
    return ctx;
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + seconds);
    gain.gain.setValueAtTime(volume, c.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + seconds);
    osc.connect(gain).connect(c.destination);
    osc.start();
    osc.stop(c.currentTime + seconds);
  }

  function noiseBurst(seconds, volume) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const len = Math.floor(c.sampleRate * seconds);
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const source = c.createBufferSource();
    source.buffer = buffer;
    const gain = c.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(c.destination);
    source.start();
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    kick(power) { tone(95, 0.12, 'sine', 0.35 + power * 0.3, 45); },
    pass() { tone(220, 0.07, 'triangle', 0.18, 160); },
    whistle(long) {
      tone(2350, long ? 0.55 : 0.22, 'square', 0.12);
      tone(2380, long ? 0.55 : 0.22, 'square', 0.08);
    },
    tackle() { noiseBurst(0.08, 0.2); },
    goalCheer() {
      crowdLevel = 0.22;
      if (crowdGain && ctx) crowdGain.gain.setTargetAtTime(crowdLevel, ctx.currentTime, 0.15);
      noiseBurst(1.4, 0.5);
      tone(523, 0.5, 'triangle', 0.12);
      tone(659, 0.5, 'triangle', 0.12);
      tone(784, 0.7, 'triangle', 0.12);
    },
    settleCrowd() {
      crowdLevel = 0.015;
      if (crowdGain && ctx) crowdGain.gain.setTargetAtTime(crowdLevel, ctx.currentTime, 1.2);
    },
    setExcitement(level) {
      if (crowdGain && ctx && !muted) {
        const target = 0.015 + Math.max(0, Math.min(1, level)) * 0.05;
        crowdGain.gain.setTargetAtTime(target, ctx.currentTime, 0.4);
      }
    },
  };
}
