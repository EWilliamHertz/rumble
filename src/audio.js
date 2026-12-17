// Small code-made sound effects. No third-party audio assets.

class Sound {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.noiseBuf = null;
  }

  unlock() {
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.18;
        this.master.connect(this.ctx.destination);
        const len = Math.floor(this.ctx.sampleRate * 0.4);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      }
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch (err) { /* sound is optional */ }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.18;
    return this.muted;
  }

  tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
    if (!this.ctx || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g); g.connect(this.master);
      osc.start(t0); osc.stop(t0 + dur + 0.03);
    } catch (err) { /* ignore */ }
  }

  noise(dur, vol = 0.4, freq = 900, delay = 0) {
    if (!this.ctx || !this.noiseBuf || this.muted) return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(freq, t0);
      filter.frequency.exponentialRampToValueAtTime(Math.max(120, freq * 0.25), t0 + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter); filter.connect(g); g.connect(this.master);
      src.start(t0); src.stop(t0 + dur + 0.03);
    } catch (err) { /* ignore */ }
  }

  ui() { this.tone(620, 0.07, 'sine', 0.25, 820); }
  jump() { this.tone(280, 0.11, 'triangle', 0.3, 500); }
  doubleJump() { this.tone(420, 0.12, 'triangle', 0.3, 760); }
  light() { this.noise(0.08, 0.25, 2400); }
  strong() { this.tone(160, 0.14, 'sawtooth', 0.18, 90); this.noise(0.12, 0.22, 1200); }
  special() { this.tone(520, 0.16, 'triangle', 0.3, 980); }
  finalCast() {
    this.tone(180, 0.6, 'sawtooth', 0.22, 720);
    this.tone(540, 0.5, 'sine', 0.3, 1080, 0.05);
    this.noise(0.5, 0.25, 2200);
  }
  dodge() { this.tone(700, 0.09, 'sine', 0.22, 300); }
  block() { this.tone(900, 0.08, 'square', 0.16, 520); this.noise(0.06, 0.2, 3000); }
  shieldBreak() { this.tone(300, 0.4, 'square', 0.25, 80); this.noise(0.35, 0.35, 1600); }
  hit(power = 1) {
    this.noise(0.09 + power * 0.04, 0.35, 900 + power * 500);
    this.tone(120 + power * 30, 0.12, 'square', 0.22, 60);
  }
  finalHit() {
    this.noise(0.4, 0.5, 900);
    this.tone(90, 0.5, 'sawtooth', 0.35, 40);
    this.tone(720, 0.3, 'sine', 0.25, 160);
  }
  ko() { this.tone(130, 0.5, 'sawtooth', 0.3, 40); this.noise(0.45, 0.5, 700); }
  orb() { this.tone(880, 0.12, 'sine', 0.3, 1320); this.tone(1320, 0.16, 'sine', 0.18, 1760, 0.06); }
  ventWarn() { this.tone(150, 0.35, 'sawtooth', 0.14, 110); this.noise(0.3, 0.12, 500); }
  ventErupt() { this.noise(0.55, 0.42, 900); this.tone(85, 0.45, 'sawtooth', 0.26, 45); }
  success() { this.tone(660, 0.12, 'triangle', 0.3); this.tone(880, 0.18, 'triangle', 0.3, null, 0.1); }
  matchEnd() { this.tone(440, 0.25, 'triangle', 0.3); this.tone(660, 0.25, 'triangle', 0.3, null, 0.16); this.tone(880, 0.5, 'triangle', 0.32, null, 0.32); }
}

export const sound = new Sound();
