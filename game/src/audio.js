// Emberfall Vale — audio.js
// One job: all sound is synthesized with WebAudio. No audio files, no
// network. Everything is guarded so the game runs silently when audio is
// unavailable (headless screenshots) or muted.
'use strict';

const AudioSys = {
  ctx: null,
  master: null,

  ensure() {
    if (this.ctx || G.muted) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
    } catch (e) { this.ctx = null; }
  },

  resume() {
    this.ensure();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || G.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const o = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, t0);
      if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      g.gain.setValueAtTime(vol || 0.5, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      o.connect(g); g.connect(this.master);
      o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) { /* silent */ }
  },

  noise(dur, vol, low) {
    if (!this.ctx || G.muted) return;
    try {
      const t0 = this.ctx.currentTime;
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const f = this.ctx.createBiquadFilter();
      f.type = 'lowpass'; f.frequency.value = low || 900;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol || 0.4, t0);
      g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(f); f.connect(g); g.connect(this.master);
      src.start(t0);
    } catch (e) { /* silent */ }
  },

  pickup() { this.tone(520, 0.09, 'sine', 0.5, 880); },
  craft() { this.tone(330, 0.12, 'triangle', 0.5, 495); this.tone(660, 0.16, 'sine', 0.3, 990); },
  swing() { this.noise(0.14, 0.35, 2400); },
  hit() { this.tone(160, 0.12, 'square', 0.4, 90); this.noise(0.1, 0.3, 700); },
  hurt() { this.tone(140, 0.25, 'sawtooth', 0.45, 70); },
  growl() { this.tone(70, 0.7, 'sawtooth', 0.4, 48); this.tone(93, 0.7, 'square', 0.16, 55); },
  eat() { this.tone(300, 0.08, 'sine', 0.4, 420); this.tone(420, 0.1, 'sine', 0.35, 560); },
  win() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => this.tone(f, 0.35, 'triangle', 0.45), i * 140)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => setTimeout(() => this.tone(f, 0.4, 'triangle', 0.4), i * 160)); },
  dawn() { this.tone(440, 0.3, 'sine', 0.3, 660); },
};
