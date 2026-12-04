// audio.js — tiny synthesized sounds (WebAudio, no audio files). The
// context only starts after the player's first gesture, so nothing plays
// uninvited; M mutes.
export function createAudio() {
  const audio = {
    ctx: null,
    muted: false,
    ensure() {
      if (!this.ctx) {
        try {
          this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        } catch {
          this.ctx = null;
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone(freq, dur, type, vol, slideTo) {
      if (this.muted) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
      gain.gain.setValueAtTime(vol || 0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    },
    scan() { this.tone(880, 0.25, 'sine', 0.07, 1320); },
    salvage() { this.tone(180, 0.18, 'square', 0.06, 90); this.tone(520, 0.3, 'sine', 0.06, 780); },
    dock() { this.tone(523, 0.15, 'sine', 0.07); setTimeout(() => this.tone(659, 0.15, 'sine', 0.07), 120); setTimeout(() => this.tone(784, 0.25, 'sine', 0.07), 240); },
    slingshot() { this.tone(300, 0.4, 'sine', 0.06, 900); },
    hit() { this.tone(120, 0.2, 'sawtooth', 0.09, 60); },
    end() { this.tone(392, 0.3, 'sine', 0.08); setTimeout(() => this.tone(523, 0.4, 'sine', 0.08), 200); },
  };
  return audio;
}
