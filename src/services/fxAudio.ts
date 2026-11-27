/**
 * Lightweight procedural Web Audio sound synthesis for sensory stress relief
 * (bubble pop, singing bowl strikes, water ripples, sand raking)
 */

class FxAudioService {
  private ctx: AudioContext | null = null;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    // Safari reports 'interrupted' after calls or the screen lock, not only 'suspended'
    if (this.ctx && this.ctx.state !== 'running' && this.ctx.state !== 'closed') {
      this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  /** Satisfying soft bubble pop */
  public playPop(pitchMultiplier = 1) {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      // Quick pitch drop creates that iconic silicone bubble pop / plop sensation
      const startFreq = (450 + Math.random() * 80) * pitchMultiplier;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(140 * pitchMultiplier, now + 0.07);

      gain.gain.setValueAtTime(0.28, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.09);
    } catch {
      /* ignore audio errors */
    }
  }

  /** Singing bowl harmonic strike */
  public playBowl(fundamental: number, duration = 3.5) {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.25, now);
      masterGain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      masterGain.connect(ctx.destination);

      // Overtones typical of bronze singing bowls: 1x, 2.76x, 5.4x
      const partials = [
        { mult: 1.0, gain: 0.5 },
        { mult: 2.76, gain: 0.25 },
        { mult: 5.4, gain: 0.12 },
      ];

      partials.forEach(p => {
        const osc = ctx.createOscillator();
        const pGain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(fundamental * p.mult, now);

        // Gentle subtle vibrato
        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(4.5, now);
        lfoGain.gain.setValueAtTime(2.0, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        pGain.gain.setValueAtTime(p.gain, now);

        osc.connect(pGain);
        pGain.connect(masterGain);

        osc.start(now);
        lfo.start(now);
        osc.stop(now + duration);
        lfo.stop(now + duration);
      });
    } catch {
      /* ignore audio errors */
    }
  }

  /** Melodic crystal water droplet */
  public playWaterDrop() {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      const freq = 600 + Math.random() * 400;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.5, now + 0.05);

      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.16);
    } catch {
      /* ignore audio errors */
    }
  }

  /** Soft sand rake grain sound */
  public playRakeGrain() {
    const ctx = this.getContext();
    if (!ctx) return;

    try {
      const now = ctx.currentTime;
      const bufferSize = ctx.sampleRate * 0.05;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1800;
      filter.Q.value = 3.0;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.04, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
    } catch {
      /* ignore audio errors */
    }
  }

  /**
   * Soft cue at the start of each breathing phase: a gentle rising tone for the
   * in-breath, falling for the out-breath, and a quiet tick for holds and rests.
   */
  public breathTone(kind: 'inhale' | 'hold' | 'exhale' | 'rest') {
    const ctx = this.getContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      if (kind === 'inhale' || kind === 'exhale') {
        const [from, to] = kind === 'inhale' ? [261.6, 392] : [392, 261.6];
        osc.frequency.setValueAtTime(from, now);
        osc.frequency.exponentialRampToValueAtTime(to, now + 0.9);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(0.12, now + 0.15);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.1);
        osc.start(now);
        osc.stop(now + 1.15);
      } else {
        osc.frequency.setValueAtTime(kind === 'hold' ? 523.3 : 440, now);
        gain.gain.setValueAtTime(0.08, now);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);
        osc.start(now);
        osc.stop(now + 0.4);
      }
      osc.connect(gain);
      gain.connect(ctx.destination);
    } catch {
      /* ignore audio errors */
    }
  }

  /**
   * A low, bee-like hum to hum along with during Bhramari. Fades in and out over
   * `seconds`; returns a function that stops it early (e.g. on pause).
   */
  public startHum(seconds: number): () => void {
    const ctx = this.getContext();
    if (!ctx) return () => undefined;
    try {
      const now = ctx.currentTime;
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, now);
      out.gain.exponentialRampToValueAtTime(0.09, now + 0.6);
      out.gain.setValueAtTime(0.09, now + Math.max(0.7, seconds - 0.8));
      out.gain.exponentialRampToValueAtTime(0.0001, now + seconds);

      // Soften the buzz so it sounds like a gentle hum, not a buzzer
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      filter.connect(out);
      out.connect(ctx.destination);

      const nodes: OscillatorNode[] = [];
      for (const [freq, type, level] of [
        [130.8, 'triangle', 1],
        [261.6, 'sine', 0.35],
        [131.6, 'sine', 0.5], // slight detune gives the "bee" shimmer
      ] as Array<[number, OscillatorType, number]>) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        g.gain.value = level;
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + seconds + 0.05);
        nodes.push(osc);
      }
      // Gentle vibrato
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      lfo.frequency.value = 5;
      lfoGain.gain.value = 1.5;
      lfo.connect(lfoGain);
      nodes.forEach(o => lfoGain.connect(o.frequency));
      lfo.start(now);
      lfo.stop(now + seconds + 0.05);
      nodes.push(lfo);

      return () => {
        const t = ctx.currentTime;
        try {
          out.gain.cancelScheduledValues(t);
          out.gain.setValueAtTime(Math.max(0.0001, out.gain.value), t);
          out.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
          nodes.forEach(n => n.stop(t + 0.3));
        } catch {
          /* already stopped */
        }
      };
    } catch {
      return () => undefined;
    }
  }
}

export const fxAudio = new FxAudioService();
