/**
 * Zero-asset procedural soundscape.
 *
 * A low drone and filtered surf loop under the whole game; clicks, footsteps,
 * paper, doors and puzzle chimes are synthesised on demand. The AudioContext
 * is created only after a real gesture, so the page is silent until the player
 * touches it, and the mute toggle fades the master bus without stopping time.
 */

export class AudioSynth {
  constructor({ muted = false } = {}) {
    this.muted = muted;
    this.ctx = null;
    this.master = null;
    this.droneGain = null;
    this.surfGain = null;
    this.filter = null;
    this.oscillators = [];
    this.noise = null;
    this.scene = 'harbor';
    this.stepTimer = 0;
  }

  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
      return;
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    try {
      this.ctx = new Ctx();
      this.build();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    } catch {
      this.ctx = null;
    }
  }

  build() {
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.52;
    this.master.connect(ctx.destination);

    this.filter = ctx.createBiquadFilter();
    this.filter.type = 'lowpass';
    this.filter.frequency.value = 420;
    this.filter.Q.value = 0.7;
    this.filter.connect(this.master);

    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0.12;
    this.droneGain.connect(this.filter);

    const voicings = [
      { type: 'sine', freq: 55, gain: 0.5, detune: 0 },
      { type: 'triangle', freq: 82.41, gain: 0.16, detune: 3 },
      { type: 'sine', freq: 110, gain: 0.13, detune: -4 },
    ];
    for (const voice of voicings) {
      const osc = ctx.createOscillator();
      osc.type = voice.type;
      osc.frequency.value = voice.freq;
      osc.detune.value = voice.detune;
      const gain = ctx.createGain();
      gain.gain.value = voice.gain;
      osc.connect(gain).connect(this.droneGain);
      osc.start();
      this.oscillators.push(osc);
    }

    // slow breathing LFO on the drone bus
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.06;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 0.035;
    lfo.connect(lfoGain).connect(this.droneGain.gain);
    lfo.start();

    // filtered surf / wind loop
    const seconds = 2.4;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.985 + white * 0.015;
      data[i] = last * 4.2;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const surfFilter = ctx.createBiquadFilter();
    surfFilter.type = 'bandpass';
    surfFilter.frequency.value = 520;
    surfFilter.Q.value = 0.55;
    this.surfGain = ctx.createGain();
    this.surfGain.gain.value = 0.065;
    noise.connect(surfFilter).connect(this.surfGain).connect(this.master);
    noise.start();
    this.noise = noise;
    this.surfFilter = surfFilter;
  }

  setMuted(muted) {
    this.muted = muted;
    if (!this.ctx) {
      if (!muted) this.unlock();
      return;
    }
    const now = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.linearRampToValueAtTime(muted ? 0 : 0.52, now + 0.18);
  }

  toggleMuted() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  setScene(scene) {
    this.scene = scene;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const target = scene === 'lamp' ? 760 : scene === 'stair' ? 480 : 420;
    this.filter.frequency.cancelScheduledValues(now);
    this.filter.frequency.linearRampToValueAtTime(target, now + 0.8);
    this.surfGain.gain.cancelScheduledValues(now);
    this.surfGain.gain.linearRampToValueAtTime(scene === 'stair' ? 0.035 : 0.065, now + 0.8);
    const roots = scene === 'lamp' ? [55, 82.41, 110, 146.83] : scene === 'stair' ? [49, 73.42, 98, 130.81] : [55, 82.41, 110];
    this.oscillators.forEach((osc, index) => {
      const freq = roots[index % roots.length];
      osc.frequency.cancelScheduledValues(now);
      osc.frequency.linearRampToValueAtTime(freq, now + 0.9);
    });
  }

  play(name) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    if (name === 'click') this.blip(now, 620, 0.055, 'triangle', 0.10);
    else if (name === 'tick') this.blip(now, 960, 0.035, 'square', 0.05);
    else if (name === 'step') this.footstep(now);
    else if (name === 'paper') this.paper(now);
    else if (name === 'door') this.door(now);
    else if (name === 'chime') this.chime(now);
    else if (name === 'splash') this.splash(now);
    else this.blip(now, 440, 0.06, 'sine', 0.08);
  }

  blip(when, freq, length, type, gainValue) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    osc.frequency.exponentialRampToValueAtTime(Math.max(60, freq * 0.72), when + length);
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(gainValue, when + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + length);
    osc.connect(gain).connect(this.master);
    osc.start(when);
    osc.stop(when + length + 0.02);
  }

  footstep(when) {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.07), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.18));
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(320, when);
    filter.frequency.exponentialRampToValueAtTime(120, when + 0.08);
    const gain = ctx.createGain();
    gain.gain.value = 0.09;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(when);
  }

  paper(when) {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.18), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.value = 0.045;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(when);
  }

  door(when) {
    const ctx = this.ctx;
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(92, when);
    osc.frequency.exponentialRampToValueAtTime(54, when + 0.45);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 280;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, when);
    gain.gain.exponentialRampToValueAtTime(0.10, when + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.5);
    osc.connect(filter).connect(gain).connect(this.master);
    osc.start(when);
    osc.stop(when + 0.52);
  }

  chime(when) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const at = when + i * 0.09;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.075, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 1.15);
      osc.connect(gain).connect(this.master);
      osc.start(at);
      osc.stop(at + 1.2);
    });
  }

  splash(when) {
    const ctx = this.ctx;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.35), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (data.length * 0.28));
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(880, when);
    filter.frequency.exponentialRampToValueAtTime(320, when + 0.34);
    const gain = ctx.createGain();
    gain.gain.value = 0.08;
    source.connect(filter).connect(gain).connect(this.master);
    source.start(when);
  }

  footstepTick(distanceWalked) {
    this.stepTimer += distanceWalked;
    if (this.stepTimer > 58) {
      this.stepTimer = 0;
      if (this.ctx && !this.muted) this.play('step');
    }
  }
}
